import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

// Public, read-only health check. Reports only whether the database is set up
// (row counts of public content), never user data or configuration values.
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ ok: false, database: "not configured" }, { status: 503 });
  const { url, key } = getSupabaseEnv();
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const count = async (table: string) => {
    const { count, error, status } = await supabase.from(table).select("id", { count: "exact" }).limit(1);
    if (error) return `error ${error.code ?? status}: ${(error.message ?? "").slice(0, 120)}`;
    return count ?? `no count (HTTP ${status})`;
  };
  const [quotes, careerPaths] = await Promise.all([count("quotes"), count("career_paths")]);
  const ok = typeof quotes === "number" && quotes >= 200 && typeof careerPaths === "number" && careerPaths >= 16;
  return NextResponse.json(
    {
      ok,
      database: ok ? "ready" : "setup incomplete",
      quotes,
      careerPaths,
      instantSignup: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
