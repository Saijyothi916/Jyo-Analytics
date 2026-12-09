import "server-only";
import { createClient } from "@/lib/supabase/server";
import { shiftDays } from "@/lib/dates";
import type { Task } from "@/lib/types";

export const TASK_COLUMNS =
  "id, user_id, title, notes, category, priority, task_date, planned_minutes, actual_minutes, completed, completed_at, skill, resource_url, topic_id, step_id, created_at";

export async function getTasksInRange(userId: string, start: string, end: string): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_COLUMNS)
    .eq("user_id", userId)
    .gte("task_date", start)
    .lte("task_date", end)
    .order("task_date")
    .order("completed")
    .order("created_at");
  if (error) throw new Error("Could not load tasks");
  return (data ?? []) as Task[];
}

/** Distinct dates with at least one completed task in the last ~13 months (for streaks/calendar). */
export async function getCompletedDates(userId: string, today: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("task_date")
    .eq("user_id", userId)
    .eq("completed", true)
    .gte("task_date", shiftDays(today, -400))
    .lte("task_date", today);
  if (error) throw new Error("Could not load activity");
  return [...new Set((data ?? []).map((r) => r.task_date as string))];
}
