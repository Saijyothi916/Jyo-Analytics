import "server-only";
import { createClient } from "@/lib/supabase/server";
import { quoteIndexForDate } from "@/lib/quotes";
import type { AiTool, CareerPath, Quote } from "@/lib/types";

export async function getQuoteOfTheDay(today: string): Promise<Quote | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("quotes").select("id, text, category, active").eq("active", true).order("id");
  const list = (data ?? []) as Quote[];
  const i = quoteIndexForDate(today, list.length);
  return i >= 0 ? list[i]! : null;
}

export async function getFavoriteQuoteIds(userId: string): Promise<Set<number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("favorite_quotes").select("quote_id").eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.quote_id as number));
}

export async function getActiveRoadmap(userId: string) {
  const supabase = await createClient();
  const { data: ur } = await supabase
    .from("user_roadmaps")
    .select("career_path_id, target_days, started_on")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  if (!ur) return null;
  const [{ data: path }, { data: topics }, { data: progress }, { data: steps }, { data: doneSteps }] = await Promise.all([
    supabase.from("career_paths").select("*").eq("id", ur.career_path_id).maybeSingle(),
    supabase.from("roadmap_topics").select("id, phase, title, sort_order").eq("career_path_id", ur.career_path_id).order("phase").order("sort_order"),
    supabase.from("user_topic_progress").select("topic_id, status").eq("user_id", userId),
    supabase.from("roadmap_topic_steps").select("id, topic_id, roadmap_topics!inner(career_path_id)").eq("roadmap_topics.career_path_id", ur.career_path_id),
    supabase.from("user_step_progress").select("step_id").eq("user_id", userId),
  ]);
  if (!path) return null;
  const status = new Map((progress ?? []).map((p) => [p.topic_id as string, p.status as string]));
  const list = topics ?? [];
  const completed = list.filter((t) => status.get(t.id) === "completed").length;
  const inProgress = list.filter((t) => status.get(t.id) === "in_progress").length;
  const nextTopic = list.find((t) => status.get(t.id) === "in_progress") ?? list.find((t) => !status.get(t.id) || status.get(t.id) === "not_started");
  return {
    path: path as CareerPath,
    targetDays: ur.target_days as number,
    startedOn: ur.started_on as string,
    total: list.length,
    completed,
    inProgress,
    percent: (() => {
      // Day-based progress (topics without a daily plan count as one unit each).
      const done = new Set((doneSteps ?? []).map((d) => d.step_id as string));
      const byTopic = new Map<string, string[]>();
      for (const st of steps ?? []) byTopic.set(st.topic_id as string, [...(byTopic.get(st.topic_id as string) ?? []), st.id as string]);
      let d = 0, t = 0;
      for (const topic of list) {
        const ids = byTopic.get(topic.id);
        if (ids?.length) { d += ids.filter((i) => done.has(i)).length; t += ids.length; }
        else { d += status.get(topic.id) === "completed" ? 1 : 0; t += 1; }
      }
      return t ? Math.round((d / t) * 100) : 0;
    })(),
    currentPhase: nextTopic?.phase ?? (list.length ? 7 : 1),
    nextTopic: nextTopic ? { id: nextTopic.id as string, title: nextTopic.title as string, phase: nextTopic.phase as number } : null,
  };
}

export async function getRecommendedTools(role: string | null, limit = 3): Promise<AiTool[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("ai_tools").select("*").eq("published", true).order("sort_order");
  const tools = (data ?? []) as AiTool[];
  const matched = role ? tools.filter((t) => t.roles.some((r) => r.toLowerCase() === role.toLowerCase())) : [];
  // Prefer role-specific tools (fewer roles = more specialised), then general assistants.
  const ranked = [...matched].sort((a, b) => a.roles.length - b.roles.length);
  return (ranked.length ? ranked : tools).slice(0, limit);
}

export async function getReadinessData(userId: string) {
  const supabase = await createClient();
  const [checks, projects, skills, apps] = await Promise.all([
    supabase.from("readiness_checks").select("item_key, done").eq("user_id", userId),
    supabase.from("portfolio_projects").select("id, status").eq("user_id", userId),
    supabase.from("skill_assessments").select("current_level, target_level").eq("user_id", userId),
    supabase.from("job_applications").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  return {
    done: new Set((checks.data ?? []).filter((c) => c.done).map((c) => c.item_key as string)),
    completedProjects: (projects.data ?? []).filter((p) => p.status === "completed").length,
    skills: (skills.data ?? []) as { current_level: number; target_level: number }[],
    applications: apps.count ?? 0,
  };
}
