"use server";

import { createClient } from "@/lib/supabase/server";
import { getToday, requireUser } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import { fieldErrors, firstError, taskSchema } from "@/lib/validation";
import { isIsoDate } from "@/lib/dates";
import { setStepDone } from "@/lib/data/steps";
import type { ActionResult } from "@/lib/types";
import { z } from "zod";

const id = z.string().uuid();
const refresh = () => revalidateApp("/tracker", "/dashboard", "/roadmaps", "/career");

export type TaskInput = z.input<typeof taskSchema>;

export async function createTask(input: TaskInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    user_id: user.id,
    title: v.title,
    notes: v.notes,
    category: v.category,
    priority: v.priority,
    task_date: v.taskDate,
    planned_minutes: v.plannedMinutes,
    actual_minutes: v.actualMinutes,
    skill: v.skill,
    resource_url: v.resourceUrl,
    completed: v.completed,
    completed_at: v.completed ? new Date().toISOString() : null,
    topic_id: v.topicId ?? null,
  });
  if (error) return dbFail(error, "Could not add the task. Please try again.");
  refresh();
  return { ok: true, message: "Task added" };
}

export async function updateTask(taskId: string, input: TaskInput): Promise<ActionResult> {
  const user = await requireUser();
  if (!id.safeParse(taskId).success) return fail("Task not found");
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const supabase = await createClient();
  const { data: existing } = await supabase.from("tasks").select("completed, completed_at").eq("id", taskId).eq("user_id", user.id).maybeSingle();
  if (!existing) return fail("Task not found");
  const { error } = await supabase
    .from("tasks")
    .update({
      title: v.title,
      notes: v.notes,
      category: v.category,
      priority: v.priority,
      task_date: v.taskDate,
      planned_minutes: v.plannedMinutes,
      actual_minutes: v.actualMinutes,
      skill: v.skill,
      resource_url: v.resourceUrl,
      completed: v.completed,
      completed_at: v.completed ? (existing.completed_at ?? new Date().toISOString()) : null,
    })
    .eq("id", taskId)
    .eq("user_id", user.id);
  if (error) return dbFail(error, "Could not save the task.");
  refresh();
  return { ok: true, message: "Task updated" };
}

export async function toggleTask(taskId: string, completed: boolean): Promise<ActionResult> {
  const user = await requireUser();
  if (!id.safeParse(taskId).success) return fail("Task not found");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ completed, completed_at: completed ? new Date().toISOString() : null })
    .eq("id", taskId)
    .eq("user_id", user.id)
    .select("topic_id, step_id")
    .maybeSingle();
  if (error) return dbFail(error, "Could not update the task.");
  if (!data) return fail("Task not found");
  if (data.step_id) {
    // A day from a roadmap plan: tick/untick that day; the topic status follows.
    await setStepDone(supabase, user.id, data.step_id, completed);
  } else if (completed && data.topic_id) {
    // Completing a roadmap task moves that topic to "in progress" if it had not started.
    await supabase
      .from("user_topic_progress")
      .upsert({ user_id: user.id, topic_id: data.topic_id, status: "in_progress" }, { onConflict: "user_id,topic_id", ignoreDuplicates: true });
  }
  refresh();
  return { ok: true };
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!id.safeParse(taskId).success) return fail("Task not found");
  const supabase = await createClient();
  const { error, count } = await supabase.from("tasks").delete({ count: "exact" }).eq("id", taskId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not delete the task.");
  if (!count) return fail("Task not found");
  refresh();
  return { ok: true, message: "Task deleted" };
}

/** Moves an unfinished task to today (or a chosen date) — no guilt, just a fresh start. */
export async function moveTask(taskId: string, date?: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!id.safeParse(taskId).success) return fail("Task not found");
  const target = date && isIsoDate(date) ? date : await getToday();
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ task_date: target }).eq("id", taskId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not move the task.");
  refresh();
  return { ok: true, message: "Moved to today" };
}
