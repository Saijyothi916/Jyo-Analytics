"use client";

import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser Supabase client, used only for logging in. Signing in from the
 * person's own browser means Supabase's per-IP login limit applies to each
 * person's own connection rather than to our shared server addresses.
 * The URL and publishable key are public by design; data is protected by RLS.
 */
export function createBrowserSupabase(url: string, key: string) {
  return createBrowserClient(url, key);
}
