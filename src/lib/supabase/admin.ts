import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";

/**
 * Server-only admin client (service-role key). Used ONLY to create accounts
 * that are confirmed immediately, so no confirmation email is needed.
 * The key never reaches the browser: it is read from a non-public variable
 * (Vercel's Supabase integration sets SUPABASE_SERVICE_ROLE_KEY).
 * Returns null when no key is configured; sign-up then falls back to the
 * normal email-confirmation flow.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  const { url } = getSupabaseEnv();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Finds an auth user id by email (admin only). Small user bases: scans pages of 1,000. */
export async function findUserIdByEmail(email: string) {
  const admin = createAdminClient();
  if (!admin) return null;
  const target = email.toLowerCase();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === target);
    if (hit) return { id: hit.id, confirmed: Boolean(hit.email_confirmed_at) };
    if (data.users.length < 1000) return null;
  }
  return null;
}
