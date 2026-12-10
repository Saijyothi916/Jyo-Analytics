"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, ChevronDown, PlayCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { TOPIC_STATUS_LABELS } from "@/lib/constants";
import type { TopicStatus } from "@/lib/types";
import { deleteCustomTopic, setTopicStatus, toggleTopicStep } from "@/app/(app)/roadmaps/actions";
import { AddTopicButton } from "./add-topic-button";
import { youtubeSearchUrl } from "@/content/youtube";

const STATUSES: TopicStatus[] = ["not_started", "in_progress", "completed"];
type Step = { id: string; day: number; title: string };

const deriveStatus = (done: number, total: number): TopicStatus =>
  total > 0 && done >= total ? "completed" : done > 0 ? "in_progress" : "not_started";

export function TopicRow({
  topic, status, editable, steps = [], doneStepIds = [], defaultOpen = false, videoContext,
}: {
  topic: { id: string; title: string; description: string; estimated_hours: number };
  status: TopicStatus;
  editable: boolean;
  steps?: Step[];
  doneStepIds?: string[];
  defaultOpen?: boolean;
  videoContext?: string;
}) {
  const [, start] = useTransition();
  const [open, setOpen] = useState(defaultOpen);
  // Optimistic state: the set of done days and the topic status move together.
  const [state, update] = useOptimistic(
    { done: new Set(doneStepIds), status },
    (cur, action: { type: "step"; id: string; done: boolean } | { type: "status"; status: TopicStatus }) => {
      if (action.type === "status") {
        const done = action.status === "completed" ? new Set(steps.map((s) => s.id)) : action.status === "not_started" ? new Set<string>() : cur.done;
        return { done, status: action.status };
      }
      const done = new Set(cur.done);
      if (action.done) done.add(action.id); else done.delete(action.id);
      return { done, status: steps.length ? deriveStatus(done.size, steps.length) : cur.status };
    },
  );
  const current = state.status;
  const doneCount = steps.filter((s) => state.done.has(s.id)).length;
  const nextDay = steps.find((s) => !state.done.has(s.id));

  function tickDay(step: Step, done: boolean) {
    start(async () => {
      update({ type: "step", id: step.id, done });
      const r = await toggleTopicStep(step.id, done);
      if (!r.ok) toast.error(r.error);
      else if (r.data?.status === "completed" && done) toast.success(`“${topic.title}” completed. Progress matters more than perfection.`);
      else if (done) toast.success(`Day ${step.day} done. One more step forward.`, { duration: 1800 });
    });
  }

  return (
    <li className={cn("rounded-2xl border bg-surface p-4 transition-colors", current === "completed" && "bg-success-soft/40")} data-testid="topic-row">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <p className={cn("break-words font-medium", current === "completed" && "text-muted-foreground")}>{topic.title}</p>
          {topic.description && <p className="mt-1 text-sm text-muted-foreground">{topic.description}</p>}
          <p className="mt-1.5 text-xs text-muted-foreground">
            About {Number(topic.estimated_hours)} hours{steps.length ? ` · ${steps.length}-day plan` : ""}
            {" · "}
            <a
              href={youtubeSearchUrl(topic.title, videoContext)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline"
              data-testid="topic-videos"
            >
              <PlayCircle className="size-3.5" aria-hidden /> Find videos<span className="sr-only"> for {topic.title} on YouTube (opens in a new tab)</span>
            </a>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label={`Status of ${topic.title}`} className="inline-flex rounded-xl bg-surface-2 p-0.5">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={current === s}
                onClick={() =>
                  start(async () => {
                    update({ type: "status", status: s });
                    const r = await setTopicStatus(topic.id, s);
                    if (!r.ok) toast.error(r.error);
                    else if (s === "completed") toast.success("Topic completed. Progress matters more than perfection.");
                  })
                }
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                  current === s
                    ? s === "completed" ? "bg-success text-white dark:text-[#0f2a1f]" : s === "in_progress" ? "bg-primary text-primary-foreground" : "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {TOPIC_STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          {(!steps.length || nextDay) && (
            <AddTopicButton topicId={topic.id} variant="outline" size="sm" label={nextDay ? `Add Day ${nextDay.day} to today` : "Add to today"} />
          )}
          {editable && (
            <ConfirmButton
              title="Remove this topic?"
              description="It will be removed from your custom roadmap."
              confirmLabel="Remove"
              onConfirm={async () => { const r = await deleteCustomTopic(topic.id); if (r.ok) toast.success("Topic removed"); else toast.error(r.error); }}
              trigger={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${topic.title}`}><Trash2 /></Button>}
            />
          )}
        </div>
      </div>

      {steps.length > 0 && (
        <div className="mt-3 border-t pt-3">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex w-full items-center gap-3 text-left text-sm"
          >
            <span className="font-medium">Day-by-day plan</span>
            <span className="text-xs tabular-nums text-muted-foreground" data-testid="days-done">{doneCount} of {steps.length} days done</span>
            <Progress value={(doneCount / steps.length) * 100} label={`${topic.title} daily plan progress`} tone={doneCount === steps.length ? "success" : "primary"} className="h-1.5 max-w-40 flex-1" />
            <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
          </button>
          {open && (
            <ol className="mt-3 space-y-1.5">
              {steps.map((step) => {
                const checked = state.done.has(step.id);
                return (
                  <li key={step.id}>
                    <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 text-sm transition-colors hover:bg-surface-2", step.id === nextDay?.id && "bg-lavender/50")}>
                      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => tickDay(step, e.target.checked)} aria-label={`Day ${step.day}: ${step.title}`} />
                      <span aria-hidden className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-ring", checked ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                        {checked && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="w-12 shrink-0 text-xs font-semibold text-primary">Day {step.day}</span>
                      <span className={cn("min-w-0 flex-1", checked && "text-muted-foreground line-through")}>{step.title}</span>
                      {step.id === nextDay?.id && <span className="shrink-0 text-xs font-medium text-primary">Up next</span>}
                    </label>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </li>
  );
}
