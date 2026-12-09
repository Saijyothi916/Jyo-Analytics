import { z } from "zod";

const trimmed = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer`);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v), "Enter a full link starting with http:// or https://");
const skillList = (max: number) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v : v.split(",")))
    .transform((v) => [...new Set(v.map((s) => s.trim()).filter(Boolean).map((s) => s.slice(0, 60)))])
    .pipe(z.array(z.string()).max(max, `Add at most ${max} skills`));

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number");

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(1, "Tell us your name").max(100),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password").max(72) });
export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const careerStatusEnum = z.enum(["career_break", "fresher", "job_seeker", "working_professional", "career_switcher"]);
export const experienceEnum = z.enum(["beginner", "intermediate", "advanced"]);
export const priorityEnum = z.enum(["low", "medium", "high"]);
export const taskCategoryEnum = z.enum(["learning", "practice", "project", "interview", "resource", "other"]);
export const topicStatusEnum = z.enum(["not_started", "in_progress", "completed"]);
export const goalTypeEnum = z.enum(["daily", "weekly", "monthly", "challenge_30", "challenge_60", "plan_90"]);
export const goalStatusEnum = z.enum(["not_started", "in_progress", "completed", "paused"]);
export const applicationStatusEnum = z.enum(["applied", "assessment", "interview", "selected", "rejected", "on_hold"]);
export const projectStatusEnum = z.enum(["idea", "in_progress", "completed"]);

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Tell us your name").max(100),
  careerStatus: careerStatusEnum,
  careerPathId: z.string().uuid().or(z.literal("custom")),
  customDomain: trimmed(80).optional().default(""),
  experienceLevel: experienceEnum,
  targetRole: z.string().trim().min(2, "Add the role you are aiming for").max(100),
  dailyHours: z.coerce.number().min(0.5, "At least 30 minutes").max(16, "16 hours at most"),
  skills: skillList(30),
  careerGoals: trimmed(1000).optional().default(""),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time")
    .or(z.literal(""))
    .optional()
    .default(""),
}).refine((v) => v.careerPathId !== "custom" || v.customDomain.length >= 2, {
  message: "Name your custom career domain",
  path: ["customDomain"],
});

export const preferencesSchema = z.object({
  dailyTaskTarget: z.coerce.number().int().min(1).max(30),
  dailyHours: z.coerce.number().min(0.5).max(16),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  notificationsEnabled: z.coerce.boolean(),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Give the task a title").max(200),
  notes: trimmed(2000).default(""),
  category: taskCategoryEnum.default("learning"),
  priority: priorityEnum.default("medium"),
  taskDate: isoDate,
  plannedMinutes: z.coerce.number().int().min(0).max(1440).default(30),
  actualMinutes: z.coerce.number().int().min(0).max(1440).default(0),
  skill: trimmed(80).default(""),
  resourceUrl: optionalUrl.default(""),
  completed: z.coerce.boolean().default(false),
  topicId: z.string().uuid().nullable().optional(),
});

export const goalSchema = z
  .object({
    title: z.string().trim().min(1, "Give the goal a title").max(160),
    description: trimmed(2000).default(""),
    goalType: goalTypeEnum,
    startDate: isoDate,
    targetDate: isoDate,
    priority: priorityEnum.default("medium"),
    progress: z.coerce.number().int().min(0).max(100).default(0),
    status: goalStatusEnum.default("not_started"),
    skills: skillList(20).default([]),
    careerPathId: z.string().uuid().nullable().or(z.literal("").transform(() => null)).default(null),
  })
  .refine((v) => v.targetDate >= v.startDate, { message: "Target date must be on or after the start date", path: ["targetDate"] });

export const applicationSchema = z.object({
  company: z.string().trim().min(1, "Company is required").max(120),
  jobTitle: z.string().trim().min(1, "Job title is required").max(120),
  jobUrl: optionalUrl.default(""),
  appliedOn: isoDate,
  status: applicationStatusEnum.default("applied"),
  followUpOn: isoDate.or(z.literal("")).default(""),
  notes: trimmed(4000).default(""),
});

export const projectSchema = z.object({
  title: z.string().trim().min(1, "Project title is required").max(120),
  description: trimmed(2000).default(""),
  skills: skillList(20).default([]),
  repoUrl: optionalUrl.default(""),
  liveUrl: optionalUrl.default(""),
  status: projectStatusEnum.default("idea"),
});

export const skillAssessmentSchema = z.object({
  skill: z.string().trim().min(1, "Name the skill").max(80),
  currentLevel: z.coerce.number().int().min(1).max(5),
  targetLevel: z.coerce.number().int().min(1).max(5),
});

export const customPathSchema = z.object({
  name: z.string().trim().min(2, "Name your career path").max(80),
  summary: trimmed(400).default(""),
  topics: z
    .array(z.object({ phase: z.coerce.number().int().min(1).max(7), title: z.string().trim().min(2).max(160) }))
    .min(1, "Add at least one topic")
    .max(100),
});

export const topicSchema = z.object({
  phase: z.coerce.number().int().min(1).max(7),
  title: z.string().trim().min(2, "Topic title is required").max(160),
  description: trimmed(1000).default(""),
  estimatedHours: z.coerce.number().min(0).max(500).default(4),
});

export const quoteSchema = z.object({
  text: z.string().trim().min(10, "Quotes need at least 10 characters").max(400),
  category: z.enum([
    "career_comeback", "women_empowerment", "confidence", "career_break", "learning_growth",
    "consistency", "job_search", "resilience", "financial_independence", "new_beginnings",
  ]),
  active: z.coerce.boolean().default(true),
});

const httpsUrl = z.string().trim().max(500).regex(/^https:\/\/[^\s]+$/, "Use an https:// link");
const lines = z.string().default("").transform((v) => v.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30));

export const aiToolSchema = z.object({
  name: z.string().trim().min(2).max(80),
  provider: z.string().trim().min(2).max(80),
  website: httpsUrl,
  pricingUrl: httpsUrl.or(z.literal("")).default(""),
  category: z.string().trim().min(2).max(40),
  description: trimmed(1000).default(""),
  features: lines,
  useCases: lines,
  roles: lines,
  availability: z.enum(["free", "freemium", "paid", "unverified"]),
  pricingNote: trimmed(400).default(""),
  lastVerified: isoDate.or(z.literal("")).default(""),
  published: z.coerce.boolean().default(true),
});

export const aiPromptSchema = z.object({
  role: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(120),
  prompt: z.string().trim().min(10).max(3000),
  toolId: z.string().uuid().or(z.literal("")).default(""),
  published: z.coerce.boolean().default(true),
});

export const resourceSchema = z.object({
  title: z.string().trim().min(2).max(160),
  url: httpsUrl,
  resourceType: z.enum(["course", "docs", "video", "article", "practice", "community"]),
  isFree: z.coerce.boolean().default(true),
  description: trimmed(500).default(""),
  careerPathId: z.string().uuid().or(z.literal("")).default(""),
  published: z.coerce.boolean().default(true),
});

export const templatePathSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(80),
  summary: trimmed(400).default(""),
  intro: trimmed(4000).default(""),
  foundations: lines,
  tools: lines,
  projects: lines,
  icon: z.string().trim().max(40).default("compass"),
  published: z.coerce.boolean().default(true),
});

export function firstError(err: z.ZodError) {
  return err.issues[0]?.message ?? "Please check the form";
}

export function fieldErrors(err: z.ZodError) {
  return z.flattenError(err).fieldErrors as Record<string, string[] | undefined>;
}

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
