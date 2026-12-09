"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getToday, requireUser } from "@/lib/auth";
import { fieldErrors, profileSchema } from "@/lib/validation";
import { uniqueSlug } from "@/lib/slug";

export type OnboardingInput = {
  fullName: string;
  careerStatus: string;
  careerPathId: string;
  customDomain: string;
  experienceLevel: string;
  targetRole: string;
  dailyHours: number;
  skills: string[];
  careerGoals: string;
  reminderTime: string;
};

export async function completeOnboarding(input: OnboardingInput) {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Please check the highlighted answers.", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const supabase = await createClient();
  const today = await getToday();

  let pathId: string;
  let domainName: string;
  if (v.careerPathId === "custom") {
    const { data, error } = await supabase
      .from("career_paths")
      .insert({
        slug: uniqueSlug(v.customDomain),
        name: v.customDomain,
        summary: `Custom career path for ${v.targetRole}`,
        is_template: false,
        owner_id: user.id,
        icon: "compass",
      })
      .select("id, name")
      .single();
    if (error || !data) return { ok: false as const, error: "We could not create your custom career path. Please try again." };
    pathId = data.id;
    domainName = data.name;
  } else {
    const { data } = await supabase.from("career_paths").select("id, name").eq("id", v.careerPathId).maybeSingle();
    if (!data) return { ok: false as const, error: "Please choose a career domain." };
    pathId = data.id;
    domainName = data.name;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: v.fullName,
      career_status: v.careerStatus,
      career_domain: domainName,
      career_path_id: pathId,
      experience_level: v.experienceLevel,
      target_role: v.targetRole,
      daily_hours: v.dailyHours,
      daily_task_target: Math.max(1, Math.min(6, Math.round(v.dailyHours * 2))),
      skills: v.skills,
      career_goals: v.careerGoals,
      reminder_time: v.reminderTime || null,
      onboarded: true,
    })
    .eq("id", user.id);
  if (profileError) return { ok: false as const, error: "We could not save your profile. Please try again." };

  await supabase.from("user_roadmaps").update({ is_active: false }).eq("user_id", user.id);
  await supabase
    .from("user_roadmaps")
    .upsert({ user_id: user.id, career_path_id: pathId, target_days: 90, started_on: today, is_active: true });

  // Seed today's first steps so the dashboard is useful immediately.
  const { count } = await supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (!count) {
    const { data: topics } = await supabase
      .from("roadmap_topics")
      .select("id, title")
      .eq("career_path_id", pathId)
      .eq("phase", 1)
      .order("sort_order")
      .limit(2);
    const perTask = Math.max(15, Math.min(90, Math.round((v.dailyHours * 60) / 3 / 5) * 5));
    // Start with Day 1 of each first topic (falls back to the whole topic if it has no daily plan).
    const { data: firstDays } = topics?.length
      ? await supabase.from("roadmap_topic_steps").select("id, topic_id, title").in("topic_id", topics.map((t) => t.id)).eq("day", 1)
      : { data: [] as { id: string; topic_id: string; title: string }[] };
    const starter: { title: string; category: string; topic_id: string | null; step_id?: string | null; skill: string }[] = [
      ...(topics ?? []).map((t) => {
        const d = (firstDays ?? []).find((x) => x.topic_id === t.id);
        return d
          ? { title: `${t.title} · Day 1: ${d.title}`.slice(0, 200), category: "learning", topic_id: t.id, step_id: d.id, skill: "" }
          : { title: t.title, category: "learning", topic_id: t.id, skill: "" };
      }),
      v.careerPathId === "custom"
        ? { title: "Add the first topics to your custom roadmap", category: "other", topic_id: null, skill: "" }
        : { title: "Write down why this comeback matters to you", category: "other", topic_id: null, skill: "Reflection" },
    ];
    await supabase.from("tasks").insert(
      starter.map((t, i) => ({
        user_id: user.id,
        title: t.title,
        category: t.category,
        topic_id: t.topic_id,
        step_id: t.step_id ?? null,
        skill: t.skill,
        priority: i === 0 ? "high" : "medium",
        planned_minutes: t.category === "other" ? 15 : perTask,
        task_date: today,
      })),
    );
  }

  revalidatePath("/", "layout");
  redirect("/dashboard?welcome=1");
}
