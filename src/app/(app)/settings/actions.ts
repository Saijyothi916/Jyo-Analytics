"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import { careerStatusEnum, experienceEnum, fieldErrors, firstError, passwordSchema, preferencesSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1, "Tell us your name").max(100),
  careerStatus: careerStatusEnum,
  experienceLevel: experienceEnum,
  targetRole: z.string().trim().min(2, "Add your target role").max(100),
  skills: z.array(z.string().trim().min(1).max(60)).max(30),
  careerGoals: z.string().trim().max(1000),
});

export async function updateProfile(input: z.input<typeof profileUpdateSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: v.fullName, career_status: v.careerStatus, experience_level: v.experienceLevel, target_role: v.targetRole, skills: v.skills, career_goals: v.careerGoals })
    .eq("id", user.id);
  if (error) return dbFail(error, "Could not save your profile.");
  revalidateApp("/settings", "/dashboard");
  return { ok: true, message: "Profile saved" };
}

export async function updatePreferences(input: z.input<typeof preferencesSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ daily_task_target: v.dailyTaskTarget, daily_hours: v.dailyHours, reminder_time: v.reminderTime || null, notifications_enabled: v.notificationsEnabled })
    .eq("id", user.id);
  if (error) return dbFail(error, "Could not save your preferences.");
  revalidateApp("/settings", "/dashboard", "/motivation");
  return { ok: true, message: "Preferences saved" };
}

export async function setNotifications(enabled: boolean): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ notifications_enabled: Boolean(enabled) }).eq("id", user.id);
  if (error) return dbFail(error, "Could not update reminders.");
  revalidateApp("/settings", "/motivation");
  return { ok: true };
}

export async function changePassword(input: { password: string; confirm: string }): Promise<ActionResult> {
  await requireUser();
  const parsed = z
    .object({ password: passwordSchema, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] })
    .safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error), fieldErrors(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(/same/i.test(error.message) ? "Your new password must be different from the old one." : "Could not change your password. Please try again.");
  return { ok: true, message: "Password changed" };
}
