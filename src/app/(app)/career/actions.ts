"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import { applicationSchema, fieldErrors, firstError, projectSchema, skillAssessmentSchema } from "@/lib/validation";
import { ALL_ITEM_KEYS } from "@/lib/readiness";
import type { ActionResult } from "@/lib/types";

const uuid = z.string().uuid();
const refresh = () => revalidateApp("/career", "/dashboard");

export async function setChecklistItem(itemKey: string, done: boolean): Promise<ActionResult> {
  const user = await requireUser();
  if (!ALL_ITEM_KEYS.has(itemKey)) return fail("Unknown checklist item");
  const supabase = await createClient();
  const { error } = await supabase
    .from("readiness_checks")
    .upsert({ user_id: user.id, item_key: itemKey, done: Boolean(done) }, { onConflict: "user_id,item_key" });
  if (error) return dbFail(error, "Could not save the checklist.");
  refresh();
  return { ok: true };
}

// ---- Projects -------------------------------------------------------------
export type ProjectInput = z.input<typeof projectSchema>;
const projectRow = (v: z.output<typeof projectSchema>) => ({
  title: v.title, description: v.description, skills: v.skills, repo_url: v.repoUrl, live_url: v.liveUrl, status: v.status,
});

export async function saveProject(projectId: string | null, input: ProjectInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  if (projectId) {
    if (!uuid.safeParse(projectId).success) return fail("Project not found");
    const { error, count } = await supabase.from("portfolio_projects").update(projectRow(parsed.data), { count: "exact" }).eq("id", projectId).eq("user_id", user.id);
    if (error) return dbFail(error, "Could not save the project.");
    if (!count) return fail("Project not found");
  } else {
    const { error } = await supabase.from("portfolio_projects").insert({ user_id: user.id, ...projectRow(parsed.data) });
    if (error) return dbFail(error, "Could not add the project.");
  }
  refresh();
  return { ok: true, message: projectId ? "Project updated" : "Project added" };
}

export async function deleteProject(projectId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(projectId).success) return fail("Project not found");
  const supabase = await createClient();
  const { error } = await supabase.from("portfolio_projects").delete().eq("id", projectId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not delete the project.");
  refresh();
  return { ok: true, message: "Project deleted" };
}

// ---- Skills gap -------------------------------------------------------------
export async function saveSkill(skillId: string | null, input: z.input<typeof skillAssessmentSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = skillAssessmentSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const row = { skill: parsed.data.skill, current_level: parsed.data.currentLevel, target_level: parsed.data.targetLevel };
  const supabase = await createClient();
  const { error } = skillId
    ? await supabase.from("skill_assessments").update(row).eq("id", skillId).eq("user_id", user.id)
    : await supabase.from("skill_assessments").insert({ user_id: user.id, ...row });
  if (error) return error.code === "23505" ? fail("You have already assessed that skill.") : dbFail(error, "Could not save the skill.");
  refresh();
  return { ok: true, message: "Skill saved" };
}

export async function deleteSkill(skillId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(skillId).success) return fail("Skill not found");
  const supabase = await createClient();
  const { error } = await supabase.from("skill_assessments").delete().eq("id", skillId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not delete the skill.");
  refresh();
  return { ok: true, message: "Skill removed" };
}

// ---- Job applications -------------------------------------------------------
export type ApplicationInput = z.input<typeof applicationSchema>;
const appRow = (v: z.output<typeof applicationSchema>) => ({
  company: v.company, job_title: v.jobTitle, job_url: v.jobUrl, applied_on: v.appliedOn, status: v.status,
  follow_up_on: v.followUpOn || null, notes: v.notes,
});

export async function saveApplication(appId: string | null, input: ApplicationInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  if (appId) {
    if (!uuid.safeParse(appId).success) return fail("Application not found");
    const { error, count } = await supabase.from("job_applications").update(appRow(parsed.data), { count: "exact" }).eq("id", appId).eq("user_id", user.id);
    if (error) return dbFail(error, "Could not save the application.");
    if (!count) return fail("Application not found");
  } else {
    const { error } = await supabase.from("job_applications").insert({ user_id: user.id, ...appRow(parsed.data) });
    if (error) return dbFail(error, "Could not add the application.");
  }
  refresh();
  return { ok: true, message: appId ? "Application updated" : "Application added" };
}

export async function setApplicationStatus(appId: string, status: string): Promise<ActionResult> {
  const user = await requireUser();
  const s = applicationSchema.shape.status.safeParse(status);
  if (!uuid.safeParse(appId).success || !s.success) return fail("Invalid status");
  const supabase = await createClient();
  const { error } = await supabase.from("job_applications").update({ status: s.data }).eq("id", appId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not update the status.");
  refresh();
  return { ok: true };
}

export async function deleteApplication(appId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(appId).success) return fail("Application not found");
  const supabase = await createClient();
  const { error } = await supabase.from("job_applications").delete().eq("id", appId).eq("user_id", user.id);
  if (error) return dbFail(error, "Could not delete the application.");
  refresh();
  return { ok: true, message: "Application deleted" };
}
