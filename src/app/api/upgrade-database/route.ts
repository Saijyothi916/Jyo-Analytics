import { NextResponse } from "next/server";
import { Client } from "pg";
import { UPGRADE_SQL } from "@/lib/upgrade-sql";

// ONE-TIME production upgrade (launch hardening: sign-up throttling, roadmap
// progress summary, index). POST only; idempotent; one transaction.
// Removed right after use.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST() {
  const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!raw) return NextResponse.json({ ok: false, error: "No database connection configured" }, { status: 503 });
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("supa");
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  const client = new Client({ connectionString: url.toString(), ssl: local ? false : { rejectUnauthorized: false } });
  try {
    await client.connect();
    await client.query("begin");
    await client.query(UPGRADE_SQL);
    await client.query("commit");
    const c = await client.query(
      "select to_regprocedure('public.roadmap_progress_summary(uuid)') is not null as summary, to_regprocedure('public.register_signup_attempt(text,integer,interval)') is not null as throttle, to_regclass('public.profiles_career_path_idx') is not null as idx",
    );
    return NextResponse.json({ ok: true, ...c.rows[0] });
  } catch (e) {
    try { await client.query("rollback"); } catch { /* ignore */ }
    const err = e as { code?: string; message?: string };
    return NextResponse.json({ ok: false, code: err.code, error: (err.message ?? "").slice(0, 300) }, { status: 500 });
  } finally {
    await client.end().catch(() => {});
  }
}
