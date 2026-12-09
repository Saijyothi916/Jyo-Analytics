"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import { fieldErrors, firstError, goalSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

const uuid = z.string().uuid();
const refresh = () => revalidateApp("/goals", "/dashboard");
export type GoalInput = z.input<typeof goalSchema>;

function toRow(v: z.output<typeof goalSchema>) {
  const status = v.progress >= 100 ? "completed" : v.status === "completed" && v.progress < 100 ? "in_progress" : v.status === "not_started" && v.progress > 0 ? "in_progress" : v.status;
  return {
    title: v.title,
    description: v.description,
    goal_type: v.goalType,
    start_date: v.startDate,
    target_date: v.targetDate,
    priority: v.priority,
    progress: v.status === "completed" ? 100 : v.progress,
    status: v.status === "completed" ? "completed" : status,
    skills: v.skills,
    career_path_id: v.careerPathId,
  };
}

export async function createGoal(input: GoalInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.from("goals").insert({ user_id: user.id, ...toRow(parsed.data) });
  if (error) return dbFail(error, "Could not create the goal.");
  refresh();
  return { ok: true, message: "Goal created" };
}

export async function updateGoal(goalId: string, input: GoalInput): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(goalId).success) return fail("Goal not found");
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  const { error, count } = await supabase.from("goals").update(toRow(parsed.data), { count: "exact" }).eq("id", goalId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not save the goal.");
  if (!count) return fail("Goal not found");
  refresh();
  return { ok: true, message: "Goal updated" };
}

export async function setGoalProgress(goalId: string, progress: number): Promise<ActionResult> {
  const user = await requireUser();
  const p = z.number().int().min(0).max(100).safeParse(progress);
  if (!uuid.safeParse(goalId).success || !p.success) return fail("Invalid progress");
  const supabase = await createClient();
  const status = p.data >= 100 ? "completed" : p.data > 0 ? "in_progress" : "not_started";
  const { error } = await supabase.from("goals").update({ progress: p.data, status }).eq("id", goalId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not update progress.");
  refresh();
  return { ok: true };
}

export async function deleteGoal(goalId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(goalId).success) return fail("Goal not found");
  const supabase = await createClient();
  const { error, count } = await supabase.from("goals").delete({ count: "exact" }).eq("id", goalId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not delete the goal.");
  if (!count) return fail("Goal not found");
  refresh();
  return { ok: true, message: "Goal deleted" };
}
