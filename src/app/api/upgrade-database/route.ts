import { NextResponse } from "next/server";
import { Client } from "pg";
import { UPGRADE_SQL } from "@/lib/upgrade-sql";

// ONE-TIME production upgrade (day-by-day plans). POST only; does nothing if
// already applied; single transaction. Removed right after use.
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
    const { rows } = await client.query("select to_regclass('public.roadmap_topic_steps') is not null as done");
    if (rows[0]?.done) return NextResponse.json({ ok: true, alreadyApplied: true }, { status: 409 });
    await client.query(UPGRADE_SQL);
    await client.query("notify pgrst, 'reload schema'");
    const c = await client.query("select count(*)::int as steps, count(distinct topic_id)::int as topics from public.roadmap_topic_steps");
    return NextResponse.json({ ok: true, ...c.rows[0] });
  } catch (e) {
    try { await client.query("rollback"); } catch { /* ignore */ }
    const err = e as { code?: string; message?: string };
    return NextResponse.json({ ok: false, code: err.code, error: (err.message ?? "").slice(0, 300) }, { status: 500 });
  } finally {
    await client.end().catch(() => {});
  }
}
