import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, Flag, Plus, Rocket, Target, Trophy } from "lucide-react";
import { getToday, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressRing } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Goal } from "@/lib/types";
import { GoalCard } from "./goal-card";
import { GoalDialog } from "./goal-dialog";

export const metadata: Metadata = { title: "Goal Planner" };

const FILTERS = [
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
] as const;

export default async function GoalsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { user } = await requireProfile();
  const sp = await searchParams;
  const filter = FILTERS.some((f) => f.key === sp.filter) ? sp.filter! : "active";
  const today = await getToday();
  const supabase = await createClient();
  const [{ data }, { data: pathRows }] = await Promise.all([
    supabase.from("goals").select("*").eq("user_id", user.id).order("target_date"),
    supabase.from("career_paths").select("id, name").order("sort_order"),
  ]);
  const goals = (data ?? []) as Goal[];
  const paths = (pathRows ?? []) as { id: string; name: string }[];
  const shown = goals.filter((g) => filter === "all" || (filter === "completed" ? g.status === "completed" : g.status !== "completed"));
  const active = goals.filter((g) => g.status !== "completed");
  const avg = active.length ? Math.round(active.reduce((s, g) => s + g.progress, 0) / active.length) : 0;

  return (
    <>
      <PageHeader
        title="Goal Planner"
        description="Set daily, weekly and monthly goals, or commit to a 30, 60 or 90-day comeback challenge."
        actions={<GoalDialog today={today} paths={paths} trigger={<Button><Plus /> New goal</Button>} />}
      />

      <div className="mb-8 grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-4 rounded-2xl border bg-surface p-5">
          <ProgressRing value={avg} size={96} stroke={9} label="Average progress on active goals" sublabel="average" />
          <div className="text-sm">
            <p className="font-semibold">{active.length} active goal{active.length === 1 ? "" : "s"}</p>
            <p className="text-muted-foreground">{goals.length - active.length} completed</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { type: "challenge_30" as const, icon: Flag, title: "30-day challenge", text: "Build a daily learning habit." },
            { type: "challenge_60" as const, icon: Rocket, title: "60-day challenge", text: "Go deeper on a core skill." },
            { type: "plan_90" as const, icon: Trophy, title: "90-day comeback plan", text: "From foundation to job-ready." },
          ].map(({ type, icon: Icon, title, text }) => (
            <GoalDialog
              key={type}
              today={today}
              paths={paths}
              presetType={type}
              trigger={
                <button className="group flex flex-col items-start rounded-2xl border border-dashed bg-surface p-4 text-left transition-colors hover:border-primary hover:bg-lavender/40">
                  <Icon className="size-5 text-primary" aria-hidden />
                  <span className="mt-2 font-semibold">{title}</span>
                  <span className="text-sm text-muted-foreground">{text}</span>
                </button>
              }
            />
          ))}
        </div>
      </div>

      <nav aria-label="Filter goals" className="mb-5 inline-flex rounded-xl bg-surface-2 p-1">
        {FILTERS.map((f) => (
          <Link prefetch={false} key={f.key} href={`/goals?filter=${f.key}`} aria-current={filter === f.key ? "page" : undefined}
            className={cn("rounded-lg px-4 py-1.5 text-sm font-medium", filter === f.key ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {f.label}
          </Link>
        ))}
      </nav>

      {shown.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map((g) => <GoalCard key={g.id} goal={g} today={today} paths={paths} />)}</div>
      ) : (
        <EmptyState
          icon={filter === "completed" ? CalendarCheck : Target}
          title={filter === "completed" ? "No completed goals yet" : "No active goals"}
          description={filter === "completed" ? "Completed goals will be celebrated here." : "Start with something small and specific. A 30-day challenge is a great first goal."}
          action={filter !== "completed" ? <GoalDialog today={today} paths={paths} trigger={<Button><Plus /> Create your first goal</Button>} /> : undefined}
        />
      )}
    </>
  );
}
