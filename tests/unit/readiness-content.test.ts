import { describe, expect, it } from "vitest";
import { CHECKLISTS, readinessScore, skillsGapPercent } from "@/lib/readiness";
import { QUOTES, QUOTE_CATEGORY_LABELS } from "@/content/quotes";
import { CAREER_PATHS } from "@/content/career-paths";
import { AI_PROMPTS, AI_TOOLS } from "@/content/ai-tools";
import { RESOURCES } from "@/content/resources";

describe("career readiness score", () => {
  it("is 0 for a new user and 100 when everything is done", () => {
    expect(readinessScore({ done: new Set(), completedProjects: 0, skills: [], applications: 0 }).score).toBe(0);
    const all = new Set(Object.values(CHECKLISTS).flatMap((c) => c.items.map((i) => i.key)));
    expect(readinessScore({ done: all, completedProjects: 3, skills: [{ current_level: 4, target_level: 4 }], applications: 5 }).score).toBe(100);
  });
  it("caps skills at target", () => expect(skillsGapPercent([{ current_level: 5, target_level: 3 }, { current_level: 1, target_level: 4 }])).toBe(63));
  it("uses keys that satisfy the database check constraint", () => {
    for (const c of Object.values(CHECKLISTS)) for (const i of c.items) expect(i.key).toMatch(/^[a-z_]+\.[a-z0-9_]+$/);
  });
});

describe("motivation library content", () => {
  const all = Object.values(QUOTES).flat();
  it("has exactly 200 quotes", () => expect(all).toHaveLength(200));
  it("has 20 quotes in each of the 10 categories", () => {
    expect(Object.keys(QUOTES).sort()).toEqual(Object.keys(QUOTE_CATEGORY_LABELS).sort());
    for (const list of Object.values(QUOTES)) expect(list).toHaveLength(20);
  });
  it("has no duplicate quotes", () => expect(new Set(all.map((q) => q.toLowerCase().trim())).size).toBe(200));
  it("fits the database length limits", () => all.forEach((q) => expect(q.length).toBeGreaterThanOrEqual(10)));
  it("never promises guaranteed jobs", () => all.forEach((q) => expect(q).not.toMatch(/guarantee|definitely get|will get (a|the) job/i)));
  it("includes the brand tagline", () => expect(all).toContain("Always the comeback should be stronger."));
});

describe("career roadmaps content", () => {
  const required = ["Data Analyst", "Data Scientist", "Data Engineer", "Java Developer", "Python Developer", "Full Stack Developer", "Frontend Developer", "Backend Developer", "App Developer", "AI Engineer", "Machine Learning Engineer", "Cloud Engineer", "Cybersecurity Analyst", "Business Analyst", "Digital Marketing Analyst", "UI/UX Designer", "SEO Specialist", "Meta Ads Specialist"];
  it("covers all 18 required careers", () => expect(CAREER_PATHS.map((p) => p.name).sort()).toEqual([...required].sort()));
  it("has topics in all 7 phases for every career, in 'title | description | hours' format", () => {
    for (const p of CAREER_PATHS) {
      expect(p.phases).toHaveLength(7);
      for (const phase of p.phases) {
        expect(phase.length).toBeGreaterThan(0);
        for (const topic of phase) {
          const [title, desc, hours] = topic.split("|").map((s) => s.trim());
          expect(title!.length).toBeGreaterThan(2);
          expect(desc!.length).toBeGreaterThan(2);
          expect(Number(hours)).toBeGreaterThan(0);
        }
      }
      expect(p.intro.length).toBeGreaterThan(50);
      expect(p.tools.length).toBeGreaterThan(0);
      expect(p.projects.length).toBeGreaterThan(0);
    }
  });
  it("uses unique URL-safe slugs", () => {
    expect(new Set(CAREER_PATHS.map((p) => p.slug)).size).toBe(CAREER_PATHS.length);
    CAREER_PATHS.forEach((p) => expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
  });
});

describe("AI hub content follows the verification policy", () => {
  it("includes every required provider ecosystem", () => {
    const providers = new Set(AI_TOOLS.map((t) => t.provider));
    for (const p of ["OpenAI", "Anthropic", "Google", "Microsoft", "GitHub", "Anysphere", "Hugging Face", "Canva", "Figma"]) expect(providers).toContain(p);
  });
  it("only claims a free/paid availability when a verification date is recorded", () => {
    for (const t of AI_TOOLS) if (t.availability !== "unverified") expect(t.lastVerified, t.name).not.toBeNull();
  });
  it("does not state prices for unverified tools", () => {
    for (const t of AI_TOOLS) if (!t.lastVerified) expect(t.pricingNote, t.name).not.toMatch(/\$\d/);
  });
  it("uses https links everywhere", () => {
    for (const t of AI_TOOLS) { expect(t.website).toMatch(/^https:\/\//); if (t.pricingUrl) expect(t.pricingUrl).toMatch(/^https:\/\//); }
    for (const r of RESOURCES) expect(r.url).toMatch(/^https:\/\//);
  });
  it("has prompts for the professions named in the brief", () => {
    const roles = new Set(AI_PROMPTS.map((p) => p.role));
    for (const r of ["Data Analyst", "Java Developer", "Data Scientist", "Digital Marketing Analyst", "App Developer"]) expect(roles).toContain(r);
    AI_PROMPTS.forEach((p) => { if (p.toolSlug) expect(AI_TOOLS.map((t) => t.slug)).toContain(p.toolSlug); });
  });
});

describe("day-by-day topic plans", async () => {
  const { TOPIC_DAYS, readinessDays } = await import("@/content/topic-days");
  it("cover every topic in phases 1–6 of every career, in order", () => {
    for (const p of CAREER_PATHS) expect(TOPIC_DAYS[p.slug], p.slug).toHaveLength(p.phases.slice(0, 6).flat().length);
  });
  it("give each topic 1–6 non-empty daily lessons that fit the database", () => {
    for (const p of CAREER_PATHS)
      for (const plan of [...TOPIC_DAYS[p.slug]!, ...readinessDays(p.name)]) {
        expect(plan.length).toBeGreaterThanOrEqual(1);
        expect(plan.length).toBeLessThanOrEqual(6);
        for (const day of plan) { expect(day.trim().length).toBeGreaterThan(2); expect(day.length).toBeLessThanOrEqual(200); }
      }
  });
  it("starts Spreadsheet fundamentals with practical daily steps", () => {
    expect(TOPIC_DAYS["data-analyst"]![0]).toEqual([
      "Cell references, basic formulas and filling down",
      "SUM, AVERAGE, COUNT, MIN and MAX on a sales sheet",
      "Sorting, filtering and data validation",
      "IF and simple conditional formatting",
    ]);
  });
});
