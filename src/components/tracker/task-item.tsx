"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Clock, ExternalLink, MoreHorizontal, Pencil, StickyNote, Sunrise, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { PRIORITY_LABELS, TASK_CATEGORY_LABELS } from "@/lib/constants";
import { cn, formatMinutes } from "@/lib/utils";
import type { Task } from "@/lib/types";
import { deleteTask, moveTask, toggleTask } from "@/app/(app)/tracker/actions";
import { TaskDialog } from "./task-dialog";

const PRIORITY_TONE = { high: "pink", medium: "lavender", low: "neutral" } as const;

export function TaskItem({ task, today, compact }: { task: Task; today: string; compact?: boolean }) {
  const [optimisticDone, setOptimisticDone] = useOptimistic(task.completed);
  const [, start] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const overdue = !optimisticDone && task.task_date < today;

  function toggle() {
    const next = !optimisticDone;
    start(async () => {
      setOptimisticDone(next);
      const res = await toggleTask(task.id, next);
      if (!res.ok) toast.error(res.error);
      else if (next) toast.success("Nice work. One more step forward.", { duration: 2000 });
    });
  }

  return (
    <li
      className={cn(
        "group flex items-start gap-3 rounded-2xl border bg-surface p-3.5 transition-all duration-200 hover:shadow-card",
        optimisticDone && "bg-surface-2/60",
      )}
      data-testid="task-item"
    >
      <button
        type="button"
        onClick={toggle}
        role="checkbox"
        aria-checked={optimisticDone}
        aria-label={`Mark "${task.title}" as ${optimisticDone ? "not completed" : "completed"}`}
        className={cn(
          "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-all duration-200",
          optimisticDone ? "scale-100 border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary",
        )}
      >
        {optimisticDone && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn("break-words text-[15px] font-medium leading-snug", optimisticDone && "text-muted-foreground line-through decoration-1")}>
          {task.title}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Badge tone={PRIORITY_TONE[task.priority]}>{PRIORITY_LABELS[task.priority]}</Badge>
          {!compact && <Badge tone="outline">{TASK_CATEGORY_LABELS[task.category]}</Badge>}
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" aria-hidden />
            {task.actual_minutes > 0 ? `${formatMinutes(task.actual_minutes)} of ${formatMinutes(task.planned_minutes)}` : formatMinutes(task.planned_minutes)}
          </span>
          {task.skill && <Badge tone="peach">{task.skill}</Badge>}
          {overdue && <Badge tone="warning">From {task.task_date}</Badge>}
        </div>
        {!compact && task.notes && (
          <p className="mt-2 flex gap-1.5 text-sm text-muted-foreground"><StickyNote className="mt-0.5 size-3.5 shrink-0" aria-hidden /><span className="line-clamp-2">{task.notes}</span></p>
        )}
        {!compact && task.resource_url && (
          <a href={task.resource_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1.5 inline-flex items-center gap-1 text-sm text-primary hover:underline">
            <ExternalLink className="size-3.5" aria-hidden /> Open resource
          </a>
        )}
      </div>
      <div className="flex shrink-0 items-center">
        {overdue && (
          <Button variant="ghost" size="icon-sm" aria-label="Move to today" title="Move to today"
            onClick={() => start(async () => { const r = await moveTask(task.id); if (r.ok) toast.success("Moved to today"); else toast.error(r.error); })}>
            <Sunrise />
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${task.title}`}><MoreHorizontal /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => setEditOpen(true)}><Pencil /> Edit</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setDeleteOpen(true)} className="text-danger [&_svg]:!text-danger"><Trash2 /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <TaskDialog task={task} defaultDate={task.task_date} open={editOpen} onOpenChange={setEditOpen} />
        <ConfirmButton
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete this task?"
          description="This permanently removes the task and its notes."
          onConfirm={async () => { const r = await deleteTask(task.id); if (r.ok) toast.success("Task deleted"); else toast.error(r.error); }}
        />
      </div>
    </li>
  );
}
