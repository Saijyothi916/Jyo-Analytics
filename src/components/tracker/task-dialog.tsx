"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { PRIORITY_LABELS, TASK_CATEGORY_LABELS } from "@/lib/constants";
import type { Task } from "@/lib/types";
import { createTask, updateTask, type TaskInput } from "@/app/(app)/tracker/actions";

export function TaskDialog({
  task, defaultDate, trigger, defaults, open: controlledOpen, onOpenChange,
}: {
  task?: Task;
  defaultDate: string;
  trigger?: React.ReactNode;
  defaults?: Partial<TaskInput>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (o: boolean) => { setUncontrolledOpen(o); onOpenChange?.(o); };
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const err = (k: string) => errors[k]?.[0];

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input: TaskInput = {
      title: String(f.get("title") ?? ""),
      notes: String(f.get("notes") ?? ""),
      category: String(f.get("category")) as TaskInput["category"],
      priority: String(f.get("priority")) as TaskInput["priority"],
      taskDate: String(f.get("taskDate") ?? ""),
      plannedMinutes: Number(f.get("plannedMinutes") || 0),
      actualMinutes: Number(f.get("actualMinutes") || 0),
      skill: String(f.get("skill") ?? ""),
      resourceUrl: String(f.get("resourceUrl") ?? ""),
      completed: f.get("completed") === "on",
      topicId: task?.topic_id ?? defaults?.topicId ?? null,
    };
    start(async () => {
      const res = task ? await updateTask(task.id, input) : await createTask(input);
      if (res.ok) {
        toast.success(res.message ?? "Saved");
        setErrors({});
        setOpen(false);
      } else {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setErrors({}); }}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent title={task ? "Edit task" : "Add a task"} description="Small, specific tasks are easier to finish.">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Task" htmlFor="title" error={err("title")}>
            <Input id="title" name="title" required maxLength={200} defaultValue={task?.title ?? defaults?.title ?? ""} placeholder="e.g. Practise 10 SQL join exercises" autoFocus aria-invalid={!!err("title")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" htmlFor="category">
              <Select id="category" name="category" defaultValue={task?.category ?? defaults?.category ?? "learning"}>
                {Object.entries(TASK_CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="priority">
              <Select id="priority" name="priority" defaultValue={task?.priority ?? defaults?.priority ?? "medium"}>
                {Object.entries(PRIORITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date" htmlFor="taskDate" error={err("taskDate")} className="col-span-3 sm:col-span-1">
              <Input id="taskDate" name="taskDate" type="date" required defaultValue={task?.task_date ?? defaultDate} />
            </Field>
            <Field label="Planned (min)" htmlFor="plannedMinutes" error={err("plannedMinutes")} className="col-span-3 sm:col-span-1">
              <Input id="plannedMinutes" name="plannedMinutes" type="number" min={0} max={1440} step={5} defaultValue={task?.planned_minutes ?? Number(defaults?.plannedMinutes ?? 30)} />
            </Field>
            <Field label="Actual (min)" htmlFor="actualMinutes" error={err("actualMinutes")} className="col-span-3 sm:col-span-1">
              <Input id="actualMinutes" name="actualMinutes" type="number" min={0} max={1440} step={5} defaultValue={task?.actual_minutes ?? 0} />
            </Field>
          </div>
          <Field label="Skill practised" htmlFor="skill" hint="Optional. Feeds your 'skills practised' stats.">
            <Input id="skill" name="skill" maxLength={80} defaultValue={task?.skill ?? defaults?.skill ?? ""} placeholder="e.g. SQL" />
          </Field>
          <Field label="Learning resource link" htmlFor="resourceUrl" error={err("resourceUrl")}>
            <Input id="resourceUrl" name="resourceUrl" type="url" inputMode="url" maxLength={500} defaultValue={task?.resource_url ?? ""} placeholder="https://" aria-invalid={!!err("resourceUrl")} />
          </Field>
          <Field label="Notes" htmlFor="notes" error={err("notes")}>
            <Textarea id="notes" name="notes" maxLength={2000} rows={3} defaultValue={task?.notes ?? ""} placeholder="What did you learn? What is confusing?" />
          </Field>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="completed" defaultChecked={task?.completed ?? false} className="size-4 accent-[var(--primary)]" />
            Mark as completed
          </label>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pending}>{task ? "Save changes" : "Add task"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
