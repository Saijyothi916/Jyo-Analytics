import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TopicStatus } from "@/lib/types";

/** Status derived from ticked days: none → not started, some → in progress, all → completed. */
export function statusFromSteps(done: number, total: number): TopicStatus {
  if (total > 0 && done >= total) return "completed";
  if (done > 0) return "in_progress";
  return "not_started";
}

/**
 * Recalculates a topic's status for the user from their ticked days and saves it.
 * Topics without a day plan keep their manually chosen status.
 */
export async function syncTopicStatus(supabase: SupabaseClient, userId: string, topicId: string) {
  const { data: steps } = await supabase.from("roadmap_topic_steps").select("id").eq("topic_id", topicId);
  const ids = (steps ?? []).map((s) => s.id as string);
  if (!ids.length) return null;
  const { count } = await supabase
    .from("user_step_progress")
    .select("step_id", { count: "exact", head: true })
    .eq("user_id", userId)
    .in("step_id", ids);
  const status = statusFromSteps(count ?? 0, ids.length);
  await supabase
    .from("user_topic_progress")
    .upsert({ user_id: userId, topic_id: topicId, status }, { onConflict: "user_id,topic_id" });
  return { status, done: count ?? 0, total: ids.length };
}

/** Marks a day done/undone and keeps linked tracker tasks and the topic status in sync. */
export async function setStepDone(supabase: SupabaseClient, userId: string, stepId: string, done: boolean) {
  const { data: step } = await supabase.from("roadmap_topic_steps").select("id, topic_id").eq("id", stepId).maybeSingle();
  if (!step) return null;
  if (done) {
    await supabase.from("user_step_progress").upsert({ user_id: userId, step_id: stepId }, { onConflict: "user_id,step_id", ignoreDuplicates: true });
  } else {
    await supabase.from("user_step_progress").delete().eq("user_id", userId).eq("step_id", stepId);
  }
  await supabase
    .from("tasks")
    .update({ completed: done, completed_at: done ? new Date().toISOString() : null })
    .eq("user_id", userId)
    .eq("step_id", stepId)
    .eq("completed", !done);
  return syncTopicStatus(supabase, userId, step.topic_id as string);
}
