"use client";

import { useOptimistic, useState, useTransition } from "react";
import { CalendarClock, MoreHorizontal, Pencil, Route, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { Progress } from "@/components/ui/progress";
import { GOAL_STATUS_LABELS, GOAL_TYPE_LABELS, PRIORITY_LABELS } from "@/lib/constants";
import { daysBetween, formatMedium } from "@/lib/dates";
import type { Goal } from "@/lib/types";
import { deleteGoal, setGoalProgress } from "./actions";
import { GoalDialog } from "./goal-dialog";

const STATUS_TONE = { not_started: "neutral", in_progress: "lavender", completed: "success", paused: "warning" } as const;

export function GoalCard({ goal, today, paths }: { goal: Goal; today: string; paths: { id: string; name: string }[] }) {
  const [progress, setProgress] = useOptimistic(goal.progress);
  const [, start] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const left = daysBetween(today, goal.target_date);
  const totalDays = Math.max(1, daysBetween(goal.start_date, goal.target_date));
  const elapsedPct = Math.min(100, Math.max(0, Math.round((daysBetween(goal.start_date, today) / totalDays) * 100)));
  const path = paths.find((p) => p.id === goal.career_path_id);
  const update = (v: number) => start(async () => {
    setProgress(v);
    const r = await setGoalProgress(goal.id, v);
    if (!r.ok) toast.error(r.error);
    else if (v === 100) toast.success("Goal completed! One more step on your path to a stronger career.");
  });

  return (
    <article className="flex flex-col rounded-2xl border bg-surface p-5 shadow-card" data-testid="goal-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="lavender">{GOAL_TYPE_LABELS[goal.goal_type]}</Badge>
          <Badge tone={STATUS_TONE[goal.status]}>{GOAL_STATUS_LABELS[goal.status]}</Badge>
          {goal.priority === "high" && <Badge tone="pink">{PRIORITY_LABELS.high} priority</Badge>}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Actions for ${goal.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => setEditOpen(true)}><Pencil /> Edit</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setDeleteOpen(true)} className="text-danger [&_svg]:!text-danger"><Trash2 /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h3 className="mt-3 break-words font-display text-lg font-semibold">{goal.title}</h3>
      {goal.description && <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{goal.description}</p>}
      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-sm"><span className="text-muted-foreground">Progress</span><span className="font-semibold tabular-nums">{progress}%</span></div>
        <Progress value={progress} label={`${goal.title} progress`} tone={progress === 100 ? "success" : "primary"} />
        <label className="sr-only" htmlFor={`range-${goal.id}`}>Update progress for {goal.title}</label>
        <input
          id={`range-${goal.id}`}
          type="range" min={0} max={100} step={5} defaultValue={goal.progress}
          onPointerUp={(e) => update(Number((e.target as HTMLInputElement).value))}
          onKeyUp={(e) => { if (["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(e.key)) update(Number((e.target as HTMLInputElement).value)); }}
          className="mt-3 h-1.5 w-full cursor-pointer accent-[var(--primary)]"
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden /> {formatMedium(goal.start_date)} → {formatMedium(goal.target_date)}</span>
        {goal.status !== "completed" && <span>{left >= 0 ? `${left} day${left === 1 ? "" : "s"} left` : "Past target date — adjust it any time"}</span>}
        {goal.status !== "completed" && <span>{elapsedPct}% of time used</span>}
      </div>
      {(goal.skills.length > 0 || path) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {path && <Badge tone="outline"><Route /> {path.name}</Badge>}
          {goal.skills.map((s) => <Badge key={s} tone="peach">{s}</Badge>)}
        </div>
      )}
      <GoalDialog goal={goal} today={today} paths={paths} open={editOpen} onOpenChange={setEditOpen} />
      <ConfirmButton open={deleteOpen} onOpenChange={setDeleteOpen} title="Delete this goal?" description="This cannot be undone."
        onConfirm={async () => { const r = await deleteGoal(goal.id); if (r.ok) toast.success("Goal deleted"); else toast.error(r.error); }} />
    </article>
  );
}
