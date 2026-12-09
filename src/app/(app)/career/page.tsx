import type { Metadata } from "next";
import { getToday, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { readinessScore } from "@/lib/readiness";
import { PageHeader } from "@/components/app/page-header";
import type { JobApplication, PortfolioProject, SkillAssessment } from "@/lib/types";
import { CareerCenter } from "./career-center";

export const metadata: Metadata = { title: "Career Readiness" };

export default async function CareerPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { user, profile } = await requireProfile();
  const { tab } = await searchParams;
  const today = await getToday();
  const supabase = await createClient();
  const [checks, projects, skills, apps, path] = await Promise.all([
    supabase.from("readiness_checks").select("item_key, done").eq("user_id", user.id),
    supabase.from("portfolio_projects").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("skill_assessments").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("job_applications").select("*").eq("user_id", user.id).order("applied_on", { ascending: false }),
    profile.career_path_id ? supabase.from("career_paths").select("tools").eq("id", profile.career_path_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const done = (checks.data ?? []).filter((c) => c.done).map((c) => c.item_key as string);
  const projectList = (projects.data ?? []) as PortfolioProject[];
  const skillList = (skills.data ?? []) as SkillAssessment[];
  const appList = (apps.data ?? []) as JobApplication[];
  const score = readinessScore({
    done: new Set(done),
    completedProjects: projectList.filter((p) => p.status === "completed").length,
    skills: skillList,
    applications: appList.length,
  });
  const toolNames = ((path.data?.tools ?? []) as string[]).map((t) => t.split(/ [(/]| or /)[0]!.trim());
  const suggestedSkills = [...new Set([...profile.skills, ...toolNames])].filter(Boolean);

  return (
    <>
      <PageHeader title="Career Readiness Centre" description="Resume, portfolio, interview preparation, skills and applications: everything that turns learning into a job offer." />
      <CareerCenter
        tab={tab ?? "overview"}
        today={today}
        done={done}
        projects={projectList}
        skills={skillList}
        applications={appList}
        score={score}
        suggestedSkills={suggestedSkills}
      />
    </>
  );
}
