import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isOwnerEmail } from "@/lib/owner";
import { todayInTimeZone, TZ_COOKIE } from "@/lib/dates";
import type { Profile } from "@/lib/types";

/** Verified user for this request (validated with the Auth server). */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (data && (data as Profile).role !== "admin" && isOwnerEmail(user.email)) {
    // First-admin bootstrap: only for the owner, and only while no admin exists.
    const admin = createAdminClient();
    if (admin) {
      const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
      if (!count) {
        await admin.from("profiles").update({ role: "admin" }).eq("id", user.id);
        return { ...(data as Profile), role: "admin" };
      }
    }
  }
  if (data) return data as Profile;
  // Self-repair: the sign-up trigger should always create a profile. If it is
  // missing (e.g. the account was created before the database was set up),
  // create it with the server-only admin client.
  const admin = createAdminClient();
  if (!admin) return null;
  const fullName = String(user.user_metadata?.full_name ?? "").slice(0, 100);
  await admin.from("profiles").upsert({ id: user.id, full_name: fullName }, { onConflict: "id", ignoreDuplicates: true });
  if (isOwnerEmail(user.email)) {
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if (!count) await admin.from("profiles").update({ role: "admin" }).eq("id", user.id);
  }
  // Read back through the admin client: an identical request on the user client
  // would be served from Next.js's per-render request memoisation (still empty).
  const { data: repaired } = await admin.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (repaired as Profile | null) ?? null;
});

/** Require a signed-in user; redirects to login otherwise. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** Require a signed-in user who has completed onboarding. */
export async function requireProfile() {
  const user = await requireUser();
  const profile = await getProfile();
  // Never redirect to /login here: a signed-in user would be bounced straight
  // back, causing an endless redirect loop. Show the error page instead.
  if (!profile) throw new Error("Your profile could not be loaded. The database may not be fully set up yet.");
  if (!profile.onboarded) redirect("/onboarding");
  return { user, profile };
}

export async function requireAdmin() {
  const ctx = await requireProfile();
  if (ctx.profile.role !== "admin") redirect("/dashboard?denied=admin");
  return ctx;
}

/** Today's date in the user's time zone (set by the TimeZoneSync client component). */
export async function getToday() {
  const store = await cookies();
  return todayInTimeZone(store.get(TZ_COOKIE)?.value);
}
