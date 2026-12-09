"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { GOAL_STATUS_LABELS, GOAL_TYPE_DAYS, GOAL_TYPE_LABELS, PRIORITY_LABELS } from "@/lib/constants";
import { shiftDays } from "@/lib/dates";
import type { Goal, GoalType } from "@/lib/types";
import { createGoal, updateGoal } from "./actions";

export function GoalDialog({
  goal, today, paths, trigger, presetType, open: controlledOpen, onOpenChange,
}: {
  goal?: Goal;
  today: string;
  paths: { id: string; name: string }[];
  trigger?: React.ReactNode;
  presetType?: GoalType;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}) {
  const [uOpen, setUOpen] = useState(false);
  const open = controlledOpen ?? uOpen;
  const initialType = goal?.goal_type ?? presetType ?? "weekly";
  const [type, setType] = useState<GoalType>(initialType);
  const [start, setStart] = useState(goal?.start_date ?? today);
  const [target, setTarget] = useState(goal?.target_date ?? shiftDays(today, GOAL_TYPE_DAYS[initialType]));
  const [skills, setSkills] = useState<string[]>(goal?.skills ?? []);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, startTransition] = useTransition();
  const setOpen = (o: boolean) => {
    if (o && !goal) {
      // Fresh form every time "create" opens.
      setType(initialType);
      setStart(today);
      setTarget(shiftDays(today, GOAL_TYPE_DAYS[initialType]));
      setSkills([]);
      setErrors({});
    }
    setUOpen(o);
    onOpenChange?.(o);
  };

  const presetTitle: Partial<Record<GoalType, string>> = {
    challenge_30: "30-day learning challenge",
    challenge_60: "60-day skill challenge",
    plan_90: "90-day career comeback plan",
  };

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input = {
      title: String(f.get("title") ?? ""),
      description: String(f.get("description") ?? ""),
      goalType: type,
      startDate: start,
      targetDate: target,
      priority: String(f.get("priority")) as Goal["priority"],
      progress: Number(f.get("progress") ?? 0),
      status: String(f.get("status")) as Goal["status"],
      skills,
      careerPathId: String(f.get("careerPathId") ?? ""),
    };
    startTransition(async () => {
      const r = goal ? await updateGoal(goal.id, input) : await createGoal(input);
      if (r.ok) { toast.success(r.message ?? "Saved"); setOpen(false); setErrors({}); }
      else { setErrors(r.fieldErrors ?? {}); toast.error(r.error); }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent title={goal ? "Edit goal" : "Create a goal"} description="Specific goals with a date are easier to reach.">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Goal" htmlFor="g-title" error={errors.title?.[0]}>
            <Input id="g-title" name="title" required maxLength={160} defaultValue={goal?.title ?? presetTitle[initialType] ?? ""} autoFocus />
          </Field>
          <Field label="Description" htmlFor="g-desc">
            <Textarea id="g-desc" name="description" maxLength={2000} rows={2} defaultValue={goal?.description ?? ""} placeholder="What does success look like?" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type" htmlFor="g-type">
              <Select id="g-type" value={type} onChange={(e) => { const t = e.target.value as GoalType; setType(t); if (!goal) setTarget(shiftDays(start, GOAL_TYPE_DAYS[t])); }}>
                {Object.entries(GOAL_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="g-priority">
              <Select id="g-priority" name="priority" defaultValue={goal?.priority ?? "medium"}>
                {Object.entries(PRIORITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Start date" htmlFor="g-start" error={errors.startDate?.[0]}>
              <Input id="g-start" type="date" value={start} onChange={(e) => { setStart(e.target.value); if (!goal && e.target.value) setTarget(shiftDays(e.target.value, GOAL_TYPE_DAYS[type])); }} required />
            </Field>
            <Field label="Target date" htmlFor="g-target" error={errors.targetDate?.[0]}>
              <Input id="g-target" type="date" value={target} min={start} onChange={(e) => setTarget(e.target.value)} required aria-invalid={!!errors.targetDate} />
            </Field>
            <Field label="Status" htmlFor="g-status">
              <Select id="g-status" name="status" defaultValue={goal?.status ?? "not_started"}>
                {Object.entries(GOAL_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Progress %" htmlFor="g-progress">
              <Input id="g-progress" name="progress" type="number" min={0} max={100} step={5} defaultValue={goal?.progress ?? 0} />
            </Field>
          </div>
          <Field label="Related skills" htmlFor="g-skills">
            <TagInput id="g-skills" value={skills} onChange={setSkills} max={20} placeholder="e.g. SQL, Power BI" />
          </Field>
          <Field label="Related roadmap" htmlFor="g-path">
            <Select id="g-path" name="careerPathId" defaultValue={goal?.career_path_id ?? ""}>
              <option value="">None</option>
              {paths.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pending}>{goal ? "Save goal" : "Create goal"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
