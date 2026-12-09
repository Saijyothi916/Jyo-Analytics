"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createAdminClient, findUserIdByEmail } from "@/lib/supabase/admin";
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

const NOT_READY: AuthState = {
  error: "Jyo Analytics is still being connected to its database. Please try again in a few minutes.",
};

// Map Supabase Auth errors to friendly, non-technical messages.
function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password do not match. Please try again.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the confirmation link.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Try logging in instead.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("weak") || m.includes("password")) return "Please choose a stronger password.";
  if (m.includes("same") && m.includes("password")) return "Your new password must be different from the old one.";
  return "Something went wrong. Please try again.";
}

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

  // Preferred: create the account already confirmed (no confirmation email),
  // then send the person to the login page.
  const admin = createAdminClient();
  if (admin) {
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
      return { error: friendly(error.message), values };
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
  if (error) return { error: friendly(error.message), values };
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
  if (error) return { error: friendly(error.message), values };
  redirect(safeNext(String(formData.get("next") ?? ""), "/dashboard"));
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
    return { error: friendly(error.message), values: raw };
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
  if (error) return { error: friendly(error.message) };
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
