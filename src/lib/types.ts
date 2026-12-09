// Row types mirroring supabase/migrations. Keep in sync with DATABASE_SCHEMA.md.
import type { QuoteCategory } from "@/content/quotes";

export type CareerStatus = "career_break" | "fresher" | "job_seeker" | "working_professional" | "career_switcher";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type AppRole = "user" | "admin";
export type Priority = "low" | "medium" | "high";
export type TaskCategory = "learning" | "practice" | "project" | "interview" | "resource" | "other";
export type TopicStatus = "not_started" | "in_progress" | "completed";
export type GoalType = "daily" | "weekly" | "monthly" | "challenge_30" | "challenge_60" | "plan_90";
export type GoalStatus = "not_started" | "in_progress" | "completed" | "paused";
export type ApplicationStatus = "applied" | "assessment" | "interview" | "selected" | "rejected" | "on_hold";
export type ProjectStatus = "idea" | "in_progress" | "completed";
export type Availability = "free" | "freemium" | "paid" | "unverified";
export type { QuoteCategory };

export interface Profile {
  id: string;
  full_name: string;
  career_status: CareerStatus | null;
  career_domain: string | null;
  career_path_id: string | null;
  experience_level: ExperienceLevel | null;
  target_role: string | null;
  daily_hours: number;
  daily_task_target: number;
  skills: string[];
  career_goals: string;
  reminder_time: string | null;
  notifications_enabled: boolean;
  onboarded: boolean;
  role: AppRole;
  created_at: string;
}

export interface CareerPath {
  id: string;
  slug: string;
  name: string;
  summary: string;
  intro: string;
  foundations: string[];
  tools: string[];
  projects: string[];
  icon: string;
  is_template: boolean;
  owner_id: string | null;
  published: boolean;
  sort_order: number;
}

export interface RoadmapTopic {
  id: string;
  career_path_id: string;
  phase: number;
  title: string;
  description: string;
  estimated_hours: number;
  sort_order: number;
}

export interface RoadmapTopicStep {
  id: string;
  topic_id: string;
  day: number;
  title: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  notes: string;
  category: TaskCategory;
  priority: Priority;
  task_date: string;
  planned_minutes: number;
  actual_minutes: number;
  completed: boolean;
  completed_at: string | null;
  skill: string;
  resource_url: string;
  topic_id: string | null;
  step_id?: string | null;
  created_at: string;
}

export interface Quote {
  id: number;
  text: string;
  category: QuoteCategory;
  active: boolean;
}

export interface AiTool {
  id: string;
  slug: string;
  name: string;
  provider: string;
  website: string;
  pricing_url: string | null;
  description: string;
  category: string;
  features: string[];
  use_cases: string[];
  roles: string[];
  availability: Availability;
  pricing_note: string;
  last_verified: string | null;
  published: boolean;
  sort_order: number;
}

export interface AiPrompt {
  id: string;
  tool_id: string | null;
  role: string;
  category: string;
  title: string;
  prompt: string;
  published: boolean;
  sort_order: number;
}

export interface LearningResource {
  id: string;
  career_path_id: string | null;
  title: string;
  url: string;
  resource_type: string;
  is_free: boolean;
  description: string;
  published: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  goal_type: GoalType;
  start_date: string;
  target_date: string;
  priority: Priority;
  progress: number;
  status: GoalStatus;
  skills: string[];
  career_path_id: string | null;
}

export interface JobApplication {
  id: string;
  company: string;
  job_title: string;
  job_url: string;
  applied_on: string;
  status: ApplicationStatus;
  follow_up_on: string | null;
  notes: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  skills: string[];
  repo_url: string;
  live_url: string;
  status: ProjectStatus;
}

export interface SkillAssessment {
  id: string;
  skill: string;
  current_level: number;
  target_level: number;
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
