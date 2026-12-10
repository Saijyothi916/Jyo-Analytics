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
  const [{ data: paths }, { data: summary }, { data: mine }] = await Promise.all([
    supabase.from("career_paths").select("id, slug, name, summary, icon, is_template, owner_id, published, sort_order, created_at").order("sort_order").order("created_at"),
    // Percentages are counted in the database (one row per path) instead of
    // downloading every lesson id.
    supabase.rpc("roadmap_progress_summary"),
    supabase.from("user_roadmaps").select("career_path_id, is_active, target_days").eq("user_id", user.id),
  ]);
  const stats = new Map<string, { total: number; done: number; units: number; unitsDone: number }>();
  for (const r of (summary ?? []) as { career_path_id: string; topics: number; topics_done: number; units: number; units_done: number }[]) {
    stats.set(r.career_path_id, { total: r.topics, done: r.topics_done, units: r.units, unitsDone: r.units_done });
  }
  const all = (paths ?? []) as Pick<CareerPath, "id" | "slug" | "name" | "summary" | "icon" | "is_template" | "owner_id">[];
  const active = (mine ?? []).find((m) => m.is_active);
  const templates = all.filter((p) => p.is_template);
  const custom = all.filter((p) => !p.is_template && p.owner_id === user.id);

  const PathCard = ({ p }: { p: (typeof all)[number] }) => {
    const s = stats.get(p.id) ?? { total: 0, done: 0, units: 0, unitsDone: 0 };
    const pctDone = s.units ? Math.round((s.unitsDone / s.units) * 100) : 0;
    const isActive = active?.career_path_id === p.id;
    return (
      <Link prefetch={false}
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
        actions={<Button asChild variant="secondary"><Link prefetch={false} href="/roadmaps/new"><Plus /> Custom path</Link></Button>}
      />
      <section aria-labelledby="custom-title" className="mb-10">
        <h2 id="custom-title" className="mb-3 text-lg font-semibold">Your custom paths</h2>
        {custom.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{custom.map((p) => <PathCard key={p.id} p={p} />)}</div>
        ) : (
          <EmptyState icon={Sprout} title="Create a path that fits you" description="Working towards a role that is not listed? Build your own roadmap with your own topics." action={<Button asChild><Link prefetch={false} href="/roadmaps/new"><Plus /> Create custom path</Link></Button>} />
        )}
      </section>
      <section aria-labelledby="templates-title">
        <h2 id="templates-title" className="mb-3 text-lg font-semibold">Career templates</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{templates.map((p) => <PathCard key={p.id} p={p} />)}</div>
      </section>
    </>
  );
}
