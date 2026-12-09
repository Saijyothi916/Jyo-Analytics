"use client";

import { useOptimistic, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm";
import { cn } from "@/lib/utils";
import { TOPIC_STATUS_LABELS } from "@/lib/constants";
import type { TopicStatus } from "@/lib/types";
import { deleteCustomTopic, setTopicStatus } from "@/app/(app)/roadmaps/actions";
import { AddTopicButton } from "./add-topic-button";

const STATUSES: TopicStatus[] = ["not_started", "in_progress", "completed"];

export function TopicRow({
  topic, status, editable,
}: {
  topic: { id: string; title: string; description: string; estimated_hours: number };
  status: TopicStatus;
  editable: boolean;
}) {
  const [current, setCurrent] = useOptimistic(status);
  const [, start] = useTransition();
  return (
    <li className={cn("rounded-2xl border bg-surface p-4 transition-colors", current === "completed" && "bg-success-soft/40")} data-testid="topic-row">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className={cn("break-words font-medium", current === "completed" && "text-muted-foreground")}>{topic.title}</p>
          {topic.description && <p className="mt-1 text-sm text-muted-foreground">{topic.description}</p>}
          <p className="mt-1.5 text-xs text-muted-foreground">About {Number(topic.estimated_hours)} hours</p>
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
                    setCurrent(s);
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
          <AddTopicButton topicId={topic.id} variant="outline" size="sm" label="Add to today" />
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
    </li>
  );
}
