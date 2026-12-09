"use client";

import { useRef, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { PHASES } from "@/content/career-paths";
import { addCustomTopic, deleteCustomPath } from "@/app/(app)/roadmaps/actions";

export function AddCustomTopicForm({ pathId }: { pathId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className="grid gap-4 sm:grid-cols-[1fr_2fr]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const r = await addCustomTopic(pathId, {
            phase: Number(f.get("phase")),
            title: String(f.get("title") ?? ""),
            description: String(f.get("description") ?? ""),
            estimatedHours: Number(f.get("hours") || 4),
          });
          if (r.ok) { toast.success("Topic added"); ref.current?.reset(); setError(undefined); }
          else setError(r.error);
        });
      }}
    >
      <Field label="Phase" htmlFor="phase">
        <Select id="phase" name="phase" defaultValue="1">{PHASES.map((p) => <option key={p.n} value={p.n}>{p.n}. {p.name}</option>)}</Select>
      </Field>
      <Field label="Topic" htmlFor="topic-title" error={error}>
        <Input id="topic-title" name="title" required maxLength={160} placeholder="e.g. Write test cases for a login form" />
      </Field>
      <Field label="Description (optional)" htmlFor="topic-desc" className="sm:col-span-2">
        <Textarea id="topic-desc" name="description" maxLength={1000} rows={2} />
      </Field>
      <Field label="Estimated hours" htmlFor="hours">
        <Input id="hours" name="hours" type="number" min={0} max={500} step={0.5} defaultValue={4} />
      </Field>
      <div className="flex items-end"><Button type="submit" loading={pending}><Plus /> Add topic</Button></div>
    </form>
  );
}

export function DeletePathButton({ pathId }: { pathId: string }) {
  return (
    <ConfirmButton
      title="Delete this custom path?"
      description="This removes the path, its topics and your progress on them. Tasks you created stay in your tracker."
      onConfirm={async () => { const r = await deleteCustomPath(pathId); if (r && !r.ok) toast.error(r.error); }}
      trigger={<Button variant="ghost" className="text-danger"><Trash2 /> Delete custom path</Button>}
    />
  );
}
