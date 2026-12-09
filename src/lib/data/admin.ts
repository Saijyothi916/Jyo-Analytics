import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Runs the admin stats RPC and measures database round-trip time. */
export async function getAdminHealth() {
  const supabase = await createClient();
  const t0 = performance.now();
  const { data, error } = await supabase.rpc("admin_stats");
  const dbMs = Math.round(performance.now() - t0);
  return { stats: (data ?? {}) as Record<string, number>, ok: !error, dbMs };
}
