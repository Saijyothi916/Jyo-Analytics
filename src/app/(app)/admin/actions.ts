"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import {
  aiPromptSchema, aiToolSchema, fieldErrors, firstError, quoteSchema, resourceSchema, templatePathSchema, topicSchema,
} from "@/lib/validation";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "@/lib/types";

const uuid = z.string().uuid();
const refreshContent = () => revalidateApp("/admin", "/admin/content", "/motivation", "/ai-hub", "/roadmaps", "/dashboard");

// ---- Users ------------------------------------------------------------------
export async function setUserRole(userId: string, role: "user" | "admin"): Promise<ActionResult> {
  const { user } = await requireAdmin();
  if (!uuid.safeParse(userId).success || !["user", "admin"].includes(role)) return fail("Invalid request");
  if (userId === user.id) return fail("You cannot change your own role.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", { target: userId, new_role: role });
  if (error) return dbFail(error, "Could not change the role.");
  revalidateApp("/admin/users");
  return { ok: true, message: role === "admin" ? "User promoted to admin" : "Admin access removed" };
}

// ---- Quotes -----------------------------------------------------------------
export async function saveQuote(id: number | null, input: z.input<typeof quoteSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("quotes").update(parsed.data).eq("id", id)
    : await supabase.from("quotes").insert(parsed.data);
  if (error) return error.code === "23505" ? fail("That quote already exists.") : dbFail(error, "Could not save the quote.");
  refreshContent();
  return { ok: true, message: "Quote saved" };
}

export async function deleteQuote(id: number): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("quotes").delete().eq("id", id);
  if (error) return dbFail(error, "Could not delete the quote.");
  refreshContent();
  return { ok: true, message: "Quote deleted" };
}

// ---- AI tools ---------------------------------------------------------------
export async function saveAiTool(id: string | null, input: z.input<typeof aiToolSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = aiToolSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const row = {
    name: v.name, provider: v.provider, website: v.website, pricing_url: v.pricingUrl || null, category: v.category,
    description: v.description, features: v.features, use_cases: v.useCases, roles: v.roles, availability: v.availability,
    pricing_note: v.pricingNote, last_verified: v.lastVerified || null, published: v.published,
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("ai_tools").update(row).eq("id", id)
    : await supabase.from("ai_tools").insert({ ...row, slug: `${slugify(v.name)}-${Date.now().toString(36)}` });
  if (error) return dbFail(error, "Could not save the tool.");
  refreshContent();
  return { ok: true, message: "AI tool saved" };
}

export async function deleteAiTool(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid tool");
  const supabase = await createClient();
  const { error } = await supabase.from("ai_tools").delete().eq("id", id);
  if (error) return dbFail(error, "Could not delete the tool.");
  refreshContent();
  return { ok: true, message: "AI tool deleted" };
}

// ---- AI prompts -------------------------------------------------------------
export async function saveAiPrompt(id: string | null, input: z.input<typeof aiPromptSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = aiPromptSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { role: v.role, category: v.category, title: v.title, prompt: v.prompt, tool_id: v.toolId || null, published: v.published };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("ai_prompts").update(row).eq("id", id) : await supabase.from("ai_prompts").insert(row);
  if (error) return dbFail(error, "Could not save the prompt.");
  refreshContent();
  return { ok: true, message: "Prompt saved" };
}

export async function deleteAiPrompt(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid prompt");
  const supabase = await createClient();
  const { error } = await supabase.from("ai_prompts").delete().eq("id", id);
  if (error) return dbFail(error, "Could not delete the prompt.");
  refreshContent();
  return { ok: true, message: "Prompt deleted" };
}

// ---- Learning resources -----------------------------------------------------
export async function saveResource(id: string | null, input: z.input<typeof resourceSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = resourceSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { title: v.title, url: v.url, resource_type: v.resourceType, is_free: v.isFree, description: v.description, career_path_id: v.careerPathId || null, published: v.published };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("learning_resources").update(row).eq("id", id) : await supabase.from("learning_resources").insert(row);
  if (error) return dbFail(error, "Could not save the resource.");
  refreshContent();
  return { ok: true, message: "Resource saved" };
}

export async function deleteResource(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid resource");
  const supabase = await createClient();
  const { error } = await supabase.from("learning_resources").delete().eq("id", id);
  if (error) return dbFail(error, "Could not delete the resource.");
  refreshContent();
  return { ok: true, message: "Resource deleted" };
}

// ---- Career categories / roadmap templates ---------------------------------
export async function saveTemplatePath(id: string | null, input: z.input<typeof templatePathSchema>): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = templatePathSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { name: v.name, slug: v.slug, summary: v.summary, intro: v.intro, foundations: v.foundations, tools: v.tools, projects: v.projects, icon: v.icon, published: v.published };
  const supabase = await createClient();
  const res = id
    ? await supabase.from("career_paths").update(row).eq("id", id).eq("is_template", true).select("id").single()
    : await supabase.from("career_paths").insert({ ...row, is_template: true, owner_id: null, sort_order: 500 }).select("id").single();
  if (res.error || !res.data) return res.error?.code === "23505" ? fail("That slug is already used.") : dbFail(res.error, "Could not save the career path.");
  refreshContent();
  return { ok: true, data: { id: res.data.id }, message: "Career path saved" };
}

export async function deleteTemplatePath(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid path");
  const supabase = await createClient();
  const { error } = await supabase.from("career_paths").delete().eq("id", id).eq("is_template", true);
  if (error) return dbFail(error, "Could not delete the career path.");
  refreshContent();
  return { ok: true, message: "Career path deleted" };
}

export async function saveTopic(pathId: string, topicId: string | null, input: z.input<typeof topicSchema>, dailyPlan?: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(pathId).success) return fail("Invalid path");
  const parsed = topicSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { phase: v.phase, title: v.title, description: v.description, estimated_hours: v.estimatedHours };
  const supabase = await createClient();
  const res = topicId
    ? await supabase.from("roadmap_topics").update(row).eq("id", topicId).eq("career_path_id", pathId).select("id").single()
    : await supabase.from("roadmap_topics").insert({ ...row, career_path_id: pathId, sort_order: 999 }).select("id").single();
  if (res.error || !res.data) return dbFail(res.error, "Could not save the topic.");
  if (dailyPlan !== undefined) {
    // Replace the day-by-day plan only if it actually changed (keeps users' ticks otherwise).
    const days = dailyPlan.split("\n").map((d) => d.trim()).filter((d) => d.length >= 2).slice(0, 60).map((d) => d.slice(0, 200));
    const { data: existing } = await supabase.from("roadmap_topic_steps").select("day, title").eq("topic_id", res.data.id).order("day");
    const same = (existing ?? []).length === days.length && (existing ?? []).every((e, i) => e.title === days[i]);
    if (!same) {
      const del = await supabase.from("roadmap_topic_steps").delete().eq("topic_id", res.data.id);
      if (del.error) return dbFail(del.error, "Could not update the daily plan.");
      if (days.length) {
        const ins = await supabase.from("roadmap_topic_steps").insert(days.map((title, i) => ({ topic_id: res.data.id, day: i + 1, title })));
        if (ins.error) return dbFail(ins.error, "Could not save the daily plan.");
      }
    }
  }
  refreshContent();
  revalidateApp(`/admin/roadmaps/${pathId}`);
  return { ok: true, message: "Topic saved" };
}

export async function deleteTopic(pathId: string, topicId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(topicId).success) return fail("Invalid topic");
  const supabase = await createClient();
  const { error } = await supabase.from("roadmap_topics").delete().eq("id", topicId).eq("career_path_id", pathId);
  if (error) return dbFail(error, "Could not delete the topic.");
  refreshContent();
  revalidateApp(`/admin/roadmaps/${pathId}`);
  return { ok: true, message: "Topic deleted" };
}
