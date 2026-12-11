import { NextResponse } from "next/server";
import { Client } from "pg";
import { UPGRADE_SQL } from "@/lib/upgrade-sql";

// ONE-TIME production upgrade (SEO Specialist + Meta Ads Specialist career
// paths). POST only; idempotent; one transaction.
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
      "select (select count(*)::int from public.career_paths where is_template) as paths, (select count(*)::int from public.roadmap_topics) as topics, (select count(*)::int from public.roadmap_topic_steps) as steps, (select count(*)::int from public.learning_resources where resource_type = 'video') as videos, (select count(*)::int from public.ai_prompts) as prompts",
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
