import { NextResponse } from "next/server";
import { Client } from "pg";
import { SETUP_SQL } from "@/lib/setup-sql";

// ONE-TIME production database setup, run from Vercel's servers using the
// private POSTGRES_URL that Vercel's Supabase integration provides.
// Safe by design: POST only; refuses to run if the database is already set up;
// runs the tested setup script inside a single transaction (all or nothing).
// This route is removed once the database has been set up.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function connectionString() {
  const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!raw) return null;
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("supa");
  return url.toString();
}

export async function POST() {
  const cs = connectionString();
  if (!cs) return NextResponse.json({ ok: false, error: "No database connection configured" }, { status: 503 });
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(cs);
  const client = new Client({ connectionString: cs, ssl: local ? false : { rejectUnauthorized: false } });
  try {
    await client.connect();
    const { rows } = await client.query("select to_regclass('public.quotes') is not null as ready");
    if (rows[0]?.ready) return NextResponse.json({ ok: true, alreadySetUp: true }, { status: 409 });
    await client.query(SETUP_SQL); // contains its own BEGIN/COMMIT
    await client.query("notify pgrst, 'reload schema'");
    const counts = await client.query(
      "select (select count(*) from public.quotes)::int as quotes, (select count(*) from public.career_paths)::int as career_paths, (select count(*) from public.roadmap_topics)::int as topics",
    );
    return NextResponse.json({ ok: true, ...counts.rows[0] });
  } catch (e) {
    try { await client.query("rollback"); } catch { /* ignore */ }
    const err = e as { code?: string; message?: string };
    return NextResponse.json({ ok: false, code: err.code, error: (err.message ?? "").slice(0, 300) }, { status: 500 });
  } finally {
    await client.end().catch(() => {});
  }
}
