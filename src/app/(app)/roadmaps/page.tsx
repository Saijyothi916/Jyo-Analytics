import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus, Sprout } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { PathIcon } from "@/components/brand/path-icon";
import type { CareerPath } from "@/lib/types";

export const metadata: Metadata = { title: "Career Roadmaps" };

export default async function RoadmapsPage() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const [{ data: paths }, { data: topics }, { data: progress }, { data: mine }, { data: allSteps }, { data: doneRows }] = await Promise.all([
    supabase.from("career_paths").select("*").order("sort_order").order("created_at"),
    supabase.from("roadmap_topics").select("id, career_path_id"),
    supabase.from("user_topic_progress").select("topic_id, status").eq("user_id", user.id),
    supabase.from("user_roadmaps").select("career_path_id, is_active, target_days").eq("user_id", user.id),
    supabase.from("roadmap_topic_steps").select("id, topic_id"),
    supabase.from("user_step_progress").select("step_id").eq("user_id", user.id),
  ]);
  const doneStepIds = new Set((doneRows ?? []).map((r) => r.step_id as string));
  const stepsPerTopic = new Map<string, string[]>();
  for (const st of allSteps ?? []) stepsPerTopic.set(st.topic_id as string, [...(stepsPerTopic.get(st.topic_id as string) ?? []), st.id as string]);
  const done = new Set((progress ?? []).filter((p) => p.status === "completed").map((p) => p.topic_id));
  const stats = new Map<string, { total: number; done: number; units: number; unitsDone: number }>();
  for (const t of topics ?? []) {
    const s = stats.get(t.career_path_id) ?? { total: 0, done: 0, units: 0, unitsDone: 0 };
    s.total++;
    if (done.has(t.id)) s.done++;
    const ids = stepsPerTopic.get(t.id);
    if (ids?.length) { s.units += ids.length; s.unitsDone += ids.filter((i) => doneStepIds.has(i)).length; }
    else { s.units += 1; s.unitsDone += done.has(t.id) ? 1 : 0; }
    stats.set(t.career_path_id, s);
  }
  const all = (paths ?? []) as CareerPath[];
  const active = (mine ?? []).find((m) => m.is_active);
  const templates = all.filter((p) => p.is_template);
  const custom = all.filter((p) => !p.is_template && p.owner_id === user.id);

  const PathCard = ({ p }: { p: CareerPath }) => {
    const s = stats.get(p.id) ?? { total: 0, done: 0, units: 0, unitsDone: 0 };
    const pctDone = s.units ? Math.round((s.unitsDone / s.units) * 100) : 0;
    const isActive = active?.career_path_id === p.id;
    return (
      <Link
        href={`/roadmaps/${p.slug}`}
        className="group flex flex-col rounded-2xl border bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-lavender-strong hover:shadow-card"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-lavender text-lavender-foreground"><PathIcon name={p.icon} className="size-5" /></span>
          {isActive && <Badge tone="success">Active · {active?.target_days} days</Badge>}
        </div>
        <h2 className="mt-4 font-display font-semibold">{p.name}</h2>
        <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">{p.summary || "Your custom learning path"}</p>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground"><span>{s.done}/{s.total} topics</span><span className="tabular-nums">{pctDone}%</span></div>
          <Progress value={pctDone} label={`${p.name} progress`} />
        </div>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">Open roadmap <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
      </Link>
    );
  };

  return (
    <>
      <PageHeader
        title="Career Roadmaps"
        description="Seven phases from Foundation to Job Readiness. Track every topic and turn it into today's task."
        actions={<Button asChild variant="secondary"><Link href="/roadmaps/new"><Plus /> Custom path</Link></Button>}
      />
      <section aria-labelledby="custom-title" className="mb-10">
        <h2 id="custom-title" className="mb-3 text-lg font-semibold">Your custom paths</h2>
        {custom.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{custom.map((p) => <PathCard key={p.id} p={p} />)}</div>
        ) : (
          <EmptyState icon={Sprout} title="Create a path that fits you" description="Working towards a role that is not listed? Build your own roadmap with your own topics." action={<Button asChild><Link href="/roadmaps/new"><Plus /> Create custom path</Link></Button>} />
        )}
      </section>
      <section aria-labelledby="templates-title">
        <h2 id="templates-title" className="mb-3 text-lg font-semibold">Career templates</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{templates.map((p) => <PathCard key={p.id} p={p} />)}</div>
      </section>
    </>
  );
}
