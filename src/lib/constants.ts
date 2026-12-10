import type {
  ApplicationStatus, CareerStatus, ExperienceLevel, GoalStatus, GoalType, Priority,
  ProjectStatus, TaskCategory, TopicStatus,
} from "@/lib/types";

export const BRAND = {
  name: "Jyo Analytics",
  tagline: "Your One-Path Gateway to a Stronger Career",
  creator: "Created by Saijyothi",
  creatorName: "Saijyothi",
  links: {
    linkedin: "https://www.linkedin.com/in/sai-jyothi-ambati-3568521b8",
    topmate: "https://topmate.io/sai_jyothi_a",
  },
} as const;

export const CAREER_STATUS_LABELS: Record<CareerStatus, string> = {
  career_break: "Returning after a career break",
  fresher: "Fresher",
  job_seeker: "Job seeker",
  working_professional: "Working professional",
  career_switcher: "Career switcher",
};

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const PRIORITY_LABELS: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High" };

export const TASK_CATEGORY_LABELS: Record<TaskCategory, string> = {
  learning: "Learning",
  practice: "Practice",
  project: "Project",
  interview: "Interview prep",
  resource: "Resource",
  other: "Other",
};

export const TOPIC_STATUS_LABELS: Record<TopicStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

export const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  daily: "Daily goal",
  weekly: "Weekly goal",
  monthly: "Monthly goal",
  challenge_30: "30-day challenge",
  challenge_60: "60-day challenge",
  plan_90: "90-day comeback plan",
};

export const GOAL_TYPE_DAYS: Record<GoalType, number> = {
  daily: 0,
  weekly: 6,
  monthly: 29,
  challenge_30: 29,
  challenge_60: 59,
  plan_90: 89,
};

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  paused: "Paused",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  assessment: "Assessment",
  interview: "Interview",
  selected: "Selected",
  rejected: "Rejected",
  on_hold: "On hold",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: "Idea",
  in_progress: "In progress",
  completed: "Completed",
};
