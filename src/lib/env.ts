// Supabase configuration. All Supabase access in Jyo Analytics happens on the
// server, so we also accept the variable names that Vercel's Supabase
// integration creates (SUPABASE_URL, SUPABASE_ANON_KEY, …).
// The publishable/anon key is safe to expose; data is protected by Row Level
// Security. Never use a service-role / secret key here.
function readUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
}

function readKey() {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ""
  );
}

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see .env.example).",
    );
    this.name = "SupabaseNotConfiguredError";
  }
}

export function getSupabaseEnv() {
  const url = readUrl();
  const key = readKey();
  if (!url || !key) throw new SupabaseNotConfiguredError();
  return { url, key };
}

export function isSupabaseConfigured() {
  return Boolean(readUrl() && readKey());
}

export function getSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
