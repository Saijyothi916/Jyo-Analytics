import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

// Lets a signed-in user download all of their own data as JSON (RLS scopes every query).
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Service is being set up" }, { status: 503 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const uid = auth.user.id;
  const tables = ["tasks", "goals", "job_applications", "portfolio_projects", "skill_assessments", "readiness_checks", "user_topic_progress", "user_roadmaps", "favorite_quotes"] as const;
  const results = await Promise.all(tables.map((t) => supabase.from(t).select("*").eq("user_id", uid)));
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  const { data: customPaths } = await supabase.from("career_paths").select("*, roadmap_topics(*)").eq("owner_id", uid);
  const body = {
    exported_at: new Date().toISOString(),
    app: "Jyo Analytics",
    email: auth.user.email,
    profile,
    custom_career_paths: customPaths ?? [],
    ...Object.fromEntries(tables.map((t, i) => [t, results[i]!.data ?? []])),
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="jyo-analytics-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
