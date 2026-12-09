"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getToday, requireUser } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import { customPathSchema, fieldErrors, firstError, topicSchema, topicStatusEnum } from "@/lib/validation";
import { isIsoDate } from "@/lib/dates";
import { uniqueSlug } from "@/lib/slug";
import { setStepDone } from "@/lib/data/steps";
import type { ActionResult, TopicStatus } from "@/lib/types";

const uuid = z.string().uuid();
const refresh = () => revalidateApp("/roadmaps", "/dashboard", "/tracker");

export async function setTopicStatus(topicId: string, status: TopicStatus): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(topicId).success || !topicStatusEnum.safeParse(status).success) return fail("Invalid topic");
  const supabase = await createClient();
  // Keep the day-by-day plan consistent with a manually chosen status.
  const { data: steps } = await supabase.from("roadmap_topic_steps").select("id").eq("topic_id", topicId);
  const ids = (steps ?? []).map((x) => x.id as string);
  if (ids.length && status === "completed") {
    await supabase.from("user_step_progress").upsert(ids.map((step_id) => ({ user_id: user.id, step_id })), { onConflict: "user_id,step_id", ignoreDuplicates: true });
    await supabase.from("tasks").update({ completed: true, completed_at: new Date().toISOString() }).eq("user_id", user.id).in("step_id", ids).eq("completed", false);
  } else if (ids.length && status === "not_started") {
    await supabase.from("user_step_progress").delete().eq("user_id", user.id).in("step_id", ids);
  }
  const { error } = await supabase
    .from("user_topic_progress")
    .upsert({ user_id: user.id, topic_id: topicId, status }, { onConflict: "user_id,topic_id" });
  if (error) return dbFail(error, "Could not update the topic.");
  refresh();
  return { ok: true };
}

/** Ticks or unticks one day of a topic's plan; the topic status updates automatically. */
export async function toggleTopicStep(stepId: string, done: boolean): Promise<ActionResult<{ status: TopicStatus; done: number; total: number }>> {
  const user = await requireUser();
  if (!uuid.safeParse(stepId).success) return fail("Invalid day");
  const supabase = await createClient();
  const result = await setStepDone(supabase, user.id, stepId, Boolean(done));
  if (!result) return fail("Could not update this day.");
  refresh();
  return { ok: true, data: result };
}

export async function addTopicToTracker(topicId: string, date?: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(topicId).success) return fail("Invalid topic");
  const supabase = await createClient();
  const { data: topic } = await supabase.from("roadmap_topics").select("id, title, estimated_hours").eq("id", topicId).maybeSingle();
  if (!topic) return fail("Topic not found");
  const taskDate = date && isIsoDate(date) ? date : await getToday();

  // Day-by-day plan: add the next day that is not done yet.
  const { data: steps } = await supabase.from("roadmap_topic_steps").select("id, day, title").eq("topic_id", topicId).order("day");
  let title = topic.title as string;
  let stepId: string | null = null;
  let planned = Math.max(15, Math.min(120, Math.round((Number(topic.estimated_hours) * 60) / 4 / 5) * 5));
  if (steps?.length) {
    const { data: done } = await supabase.from("user_step_progress").select("step_id").eq("user_id", user.id).in("step_id", steps.map((x) => x.id));
    const doneIds = new Set((done ?? []).map((d) => d.step_id as string));
    const next = steps.find((x) => !doneIds.has(x.id as string));
    if (!next) return { ok: true, message: "Every day of this topic is already done. Well done!" };
    const { count: already } = await supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("step_id", next.id).eq("completed", false);
    if (already) return { ok: true, message: `Day ${next.day} is already in your tracker.` };
    title = `${topic.title} · Day ${next.day}: ${next.title}`.slice(0, 200);
    stepId = next.id as string;
    planned = Math.max(15, Math.min(120, Math.round((Number(topic.estimated_hours) * 60) / steps.length / 5) * 5));
  }
  const { error } = await supabase.from("tasks").insert({
    user_id: user.id,
    title,
    category: "learning",
    priority: "medium",
    task_date: taskDate,
    planned_minutes: planned,
    topic_id: topic.id,
    step_id: stepId,
  });
  if (error) return dbFail(error, "Could not add the topic to your tracker.");
  await supabase
    .from("user_topic_progress")
    .upsert({ user_id: user.id, topic_id: topicId, status: "in_progress" }, { onConflict: "user_id,topic_id", ignoreDuplicates: true });
  refresh();
  return { ok: true, message: stepId ? "Today's lesson added to your tracker" : "Added to your tracker" };
}

export async function startRoadmap(pathId: string, targetDays: number): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(pathId).success || ![30, 60, 90].includes(targetDays)) return fail("Invalid roadmap");
  const supabase = await createClient();
  const { data: path } = await supabase.from("career_paths").select("id, name").eq("id", pathId).maybeSingle();
  if (!path) return fail("Roadmap not found");
  const today = await getToday();
  const { data: existing } = await supabase.from("user_roadmaps").select("started_on, is_active").eq("user_id", user.id).eq("career_path_id", pathId).maybeSingle();
  await supabase.from("user_roadmaps").update({ is_active: false }).eq("user_id", user.id).neq("career_path_id", pathId);
  const { error } = await supabase.from("user_roadmaps").upsert(
    {
      user_id: user.id,
      career_path_id: pathId,
      target_days: targetDays,
      // Keep the original start date when only the target changes on the active roadmap.
      started_on: existing?.is_active ? existing.started_on : today,
      is_active: true,
    },
    { onConflict: "user_id,career_path_id" },
  );
  if (error) return dbFail(error, "Could not start the roadmap.");
  await supabase.from("profiles").update({ career_path_id: pathId, career_domain: path.name }).eq("id", user.id);
  revalidateApp("/roadmaps", "/dashboard", "/settings");
  return { ok: true, message: existing?.is_active ? `Target set to ${targetDays} days` : `${path.name} is now your active roadmap` };
}

export async function createCustomPath(input: z.input<typeof customPathSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = customPathSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  const slug = uniqueSlug(parsed.data.name);
  const { data: path, error } = await supabase
    .from("career_paths")
    .insert({ slug, name: parsed.data.name, summary: parsed.data.summary, is_template: false, owner_id: user.id, icon: "compass" })
    .select("id")
    .single();
  if (error || !path) return dbFail(error, "Could not create the career path.");
  const { error: topicError } = await supabase.from("roadmap_topics").insert(
    parsed.data.topics.map((t, i) => ({ career_path_id: path.id, phase: t.phase, title: t.title, sort_order: i })),
  );
  if (topicError) return dbFail(topicError, "The path was created but some topics could not be saved.");
  refresh();
  redirect(`/roadmaps/${slug}`);
}

export async function addCustomTopic(pathId: string, input: z.input<typeof topicSchema>): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(pathId).success) return fail("Invalid path");
  const parsed = topicSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  // RLS only allows inserting topics on paths the user owns (or admins).
  const { error } = await supabase.from("roadmap_topics").insert({
    career_path_id: pathId,
    phase: parsed.data.phase,
    title: parsed.data.title,
    description: parsed.data.description,
    estimated_hours: parsed.data.estimatedHours,
    sort_order: 999,
  });
  if (error) return dbFail(error, "Could not add the topic.");
  refresh();
  return { ok: true, message: "Topic added" };
}

export async function deleteCustomTopic(topicId: string): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(topicId).success) return fail("Invalid topic");
  const supabase = await createClient();
  const { error, count } = await supabase.from("roadmap_topics").delete({ count: "exact" }).eq("id", topicId);
  if (error) return dbFail(error, "Could not delete the topic.");
  if (!count) return fail("You can only remove topics from your own custom paths.");
  refresh();
  return { ok: true, message: "Topic removed" };
}

export async function deleteCustomPath(pathId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(pathId).success) return fail("Invalid path");
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("career_paths")
    .delete({ count: "exact" })
    .eq("id", pathId)
    .eq("owner_id", user.id)
    .eq("is_template", false);
  if (error) return dbFail(error, "Could not delete the path.");
  if (!count) return fail("Path not found");
  refresh();
  redirect("/roadmaps");
}
