// Career readiness checklists. Item keys are stored in readiness_checks.item_key.
export type ReadinessSection = "resume" | "portfolio" | "linkedin" | "interview";

export const CHECKLISTS: Record<ReadinessSection, { title: string; description: string; items: { key: string; label: string }[] }> = {
  resume: {
    title: "Resume Tracker",
    description: "A focused, honest resume that tells your comeback story clearly.",
    items: [
      { key: "resume.summary", label: "Write a 3–4 line summary aimed at your target role" },
      { key: "resume.skills", label: "List technical skills that match job descriptions" },
      { key: "resume.projects", label: "Add 2–3 projects with outcomes and links" },
      { key: "resume.break", label: "Explain any career break briefly and positively" },
      { key: "resume.achievements", label: "Rewrite past experience as achievements, not duties" },
      { key: "resume.ats", label: "Use a clean, ATS-friendly one or two page format" },
      { key: "resume.tailored", label: "Create a tailored version for each role type" },
      { key: "resume.reviewed", label: "Get feedback from a mentor or peer" },
    ],
  },
  portfolio: {
    title: "Portfolio Tracker",
    description: "Proof of skill that employers can see.",
    items: [
      { key: "portfolio.platform", label: "Choose where to host your portfolio (GitHub, website, Behance…)" },
      { key: "portfolio.readme", label: "Write a clear README or case study for each project" },
      { key: "portfolio.screenshots", label: "Add screenshots, demos or live links" },
      { key: "portfolio.about", label: "Write a short 'About me' including your comeback story" },
      { key: "portfolio.contact", label: "Add contact details and resume link" },
      { key: "portfolio.feedback", label: "Ask someone in your target field to review it" },
    ],
  },
  linkedin: {
    title: "LinkedIn Profile Checklist",
    description: "Make it easy for recruiters to find and understand you.",
    items: [
      { key: "linkedin.photo", label: "Professional, friendly profile photo" },
      { key: "linkedin.headline", label: "Headline that states your target role and key skills" },
      { key: "linkedin.about", label: "About section with your story and what you are looking for" },
      { key: "linkedin.experience", label: "Experience section updated, including the career break if you choose" },
      { key: "linkedin.skills", label: "Top skills added and ordered" },
      { key: "linkedin.featured", label: "Featured section with projects or certificates" },
      { key: "linkedin.open_to_work", label: "'Open to work' preferences set (visible to recruiters if you prefer)" },
      { key: "linkedin.network", label: "Connect with 10 people in your target field" },
    ],
  },
  interview: {
    title: "Interview Preparation",
    description: "Practise until explaining your skills feels natural.",
    items: [
      { key: "interview.intro", label: "Prepare a 60-second 'tell me about yourself'" },
      { key: "interview.break_story", label: "Practise explaining your career break confidently" },
      { key: "interview.star", label: "Write 6 STAR stories (challenge, conflict, success, failure…)" },
      { key: "interview.technical", label: "Revise core technical questions for your role" },
      { key: "interview.project_walkthrough", label: "Practise walking through one project in 5 minutes" },
      { key: "interview.mock", label: "Complete a mock interview (with a friend or an AI assistant)" },
      { key: "interview.questions", label: "Prepare 3 thoughtful questions to ask the interviewer" },
      { key: "interview.salary", label: "Research salary ranges for your role and location" },
    ],
  },
};

export const ALL_ITEM_KEYS = new Set(Object.values(CHECKLISTS).flatMap((c) => c.items.map((i) => i.key)));

export interface ReadinessInput {
  done: Set<string>;
  completedProjects: number;
  skills: { current_level: number; target_level: number }[];
  applications: number;
}

export function sectionPercent(section: ReadinessSection, done: Set<string>) {
  const items = CHECKLISTS[section].items;
  return Math.round((items.filter((i) => done.has(i.key)).length / items.length) * 100);
}

export function skillsGapPercent(skills: { current_level: number; target_level: number }[]) {
  if (!skills.length) return 0;
  const ratio = skills.reduce((s, k) => s + Math.min(1, k.current_level / Math.max(1, k.target_level)), 0) / skills.length;
  return Math.round(ratio * 100);
}

/** Career readiness score (0–100): the average of six equally weighted areas. */
export function readinessScore(input: ReadinessInput) {
  const parts = {
    resume: sectionPercent("resume", input.done),
    portfolio: Math.round(sectionPercent("portfolio", input.done) * 0.6 + Math.min(input.completedProjects, 3) / 3 * 40),
    linkedin: sectionPercent("linkedin", input.done),
    interview: sectionPercent("interview", input.done),
    skills: skillsGapPercent(input.skills),
    applications: Math.round((Math.min(input.applications, 5) / 5) * 100),
  };
  const values = Object.values(parts);
  return { score: Math.round(values.reduce((a, b) => a + b, 0) / values.length), parts };
}
