"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createAdminClient, findUserIdByEmail } from "@/lib/supabase/admin";
import { friendlyAuthError } from "@/lib/auth-messages";
import { fieldErrors, forgotSchema, loginSchema, resetSchema, safeNext, signupSchema } from "@/lib/validation";

export type AuthState = {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

async function origin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const o = h.get("origin");
  if (o) return o;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

/** SHA-256 of the visitor's IP (Vercel sets x-forwarded-for to the real client IP). */
async function networkHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "";
  return ip ? createHash("sha256").update(`jyo-signup:${ip}`).digest("hex") : null;
}

// At most this many new accounts per network per hour (a whole class on one
// Wi-Fi can still join; automated mass sign-ups are stopped).
// SIGNUP_LIMIT_PER_HOUR (server-only) can change it, e.g. for automated tests.
const SIGNUPS_PER_NETWORK_PER_HOUR = Number(process.env.SIGNUP_LIMIT_PER_HOUR) > 0 ? Number(process.env.SIGNUP_LIMIT_PER_HOUR) : 100;

const NOT_READY: AuthState = {
  error: "Jyo Analytics is still being connected to its database. Please try again in a few minutes.",
};

export async function signUpAction(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };
  const parsed = signupSchema.safeParse(raw);
  const values = { fullName: raw.fullName, email: raw.email };
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  // Honeypot: a hidden field people never see. Bots that fill it get a generic answer.
  if (String(formData.get("website") ?? "") !== "") return { error: "Something went wrong. Please try again.", values };

  // Preferred: create the account already confirmed (no confirmation email),
  // then send the person to the login page.
  const admin = createAdminClient();
  if (admin) {
    const ipHash = await networkHash();
    if (ipHash) {
      const { data: allowed, error: limitError } = await admin.rpc("register_signup_attempt", {
        p_ip_hash: ipHash,
        p_limit: SIGNUPS_PER_NETWORK_PER_HOUR,
      });
      // If the check itself fails (e.g. migration not applied yet), do not block real people.
      if (!limitError && allowed === false) {
        return { error: "Too many new accounts from this network in the last hour. Please try again later.", values };
      }
    }
    const { error } = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { full_name: parsed.data.fullName },
    });
    if (error) {
      if (/already|registered|exists/i.test(error.message)) {
        return { error: "An account with this email already exists. Please log in instead.", values };
      }
      return { error: friendlyAuthError(error.message), values };
    }
    redirect("/login?created=1");
  }

  // Fallback when no admin key is configured: standard email confirmation.
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { error: friendlyAuthError(error.message), values };
  if (data.session) redirect("/onboarding");
  return {
    message: `Your Jyo Analytics account has been created. We've sent an email to ${parsed.data.email}. Open it and click "Confirm my account" to start your comeback.`,
    values,
  };
}

export async function signInAction(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const raw = { email: String(formData.get("email") ?? ""), password: String(formData.get("password") ?? "") };
  const parsed = loginSchema.safeParse(raw);
  const values = { email: raw.email };
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  let { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Accounts created before confirmation emails were switched off may still be
  // unconfirmed: confirm them now and try once more (the password must still match).
  if (error && /email not confirmed/i.test(error.message)) {
    const admin = createAdminClient();
    const user = admin ? await findUserIdByEmail(parsed.data.email) : null;
    if (admin && user && !user.confirmed) {
      await admin.auth.admin.updateUserById(user.id, { email_confirm: true });
      ({ error } = await supabase.auth.signInWithPassword(parsed.data));
    }
  }
  if (error) return { error: friendlyAuthError(error.message), values };
  redirect(safeNext(String(formData.get("next") ?? ""), "/dashboard"));
}

/**
 * Accounts created before confirmation emails were switched off may still be
 * unconfirmed. Confirms such an account so the browser can retry the login
 * (which still needs the correct password). Returns whether it changed anything.
 */
export async function confirmLegacyAccountAction(email: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const parsed = loginSchema.shape.email.safeParse(email);
  if (!parsed.success) return false;
  const admin = createAdminClient();
  const user = admin ? await findUserIdByEmail(parsed.data) : null;
  if (!admin || !user || user.confirmed) return false;
  const { error } = await admin.auth.admin.updateUserById(user.id, { email_confirm: true });
  return !error;
}

export async function forgotPasswordAction(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const raw = { email: String(formData.get("email") ?? "") };
  const parsed = forgotSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: raw };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  if (error && /rate limit|too many/i.test(error.message)) {
    return { error: friendlyAuthError(error.message), values: raw };
  }
  // Same message whether or not the account exists.
  return { message: "If an account exists for that email, a password reset link is on its way. It expires in one hour.", values: raw };
}

export async function resetPasswordAction(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const parsed = resetSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Your reset link has expired. Please request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: friendlyAuthError(error.message) };
  redirect("/dashboard?passwordUpdated=1");
}

/** Sends the sign-up confirmation email again (same message whether or not the account exists). */
export async function resendConfirmationAction(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const raw = { email: String(formData.get("email") ?? "") };
  const parsed = forgotSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: raw };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding` },
  });
  if (error && /rate limit|too many|seconds/i.test(error.message)) {
    return { error: "Please wait a minute before asking for another email.", values: raw };
  }
  return { message: "A new confirmation email is on its way. Please use the link in the newest email.", values: raw };
}
