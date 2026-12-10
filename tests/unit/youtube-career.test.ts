import { describe, expect, it } from "vitest";
import { CAREER_CHANNELS, YOUTUBE_CHANNELS, youtubeSearchUrl } from "@/content/youtube";
import { CAREER_GUIDES, CAREER_PROMPTS } from "@/content/career-guides";
import { CAREER_PATHS } from "@/content/career-paths";
import { AI_PROMPTS } from "@/content/ai-tools";

describe("YouTube reference channels", () => {
  it("covers every career path with at least 5 channels", () => {
    for (const p of CAREER_PATHS) {
      const n = YOUTUBE_CHANNELS.filter((c) => c.paths.includes(p.slug)).length;
      expect(n, p.slug).toBeGreaterThanOrEqual(5);
    }
  });
  it("only links to youtube.com over https and uses known path slugs", () => {
    const slugs = new Set(CAREER_PATHS.map((p) => p.slug));
    for (const c of [...YOUTUBE_CHANNELS, ...CAREER_CHANNELS]) {
      expect(c.url).toMatch(/^https:\/\/www\.youtube\.com\/[@\w]/);
      for (const s of c.paths) expect(slugs.has(s), `${c.title}: ${s}`).toBe(true);
    }
    expect(new Set(YOUTUBE_CHANNELS.map((c) => c.url)).size).toBe(YOUTUBE_CHANNELS.length);
  });
  it("builds an encoded search link for a topic", () => {
    expect(youtubeSearchUrl("Spreadsheet fundamentals", "Data Analyst")).toBe(
      "https://www.youtube.com/results?search_query=Spreadsheet%20fundamentals%20Data%20Analyst%20tutorial",
    );
    expect(youtubeSearchUrl("SQL & joins")).toContain("SQL%20%26%20joins");
  });
});

describe("interview, LinkedIn and resume content", () => {
  it("has the three guides with content", () => {
    expect(CAREER_GUIDES.map((g) => g.id).sort()).toEqual(["interview", "linkedin", "resume"]);
    for (const g of CAREER_GUIDES) {
      expect(g.sections.length).toBeGreaterThanOrEqual(4);
      for (const s of g.sections) expect(s.points.length).toBeGreaterThan(0);
    }
  });
  it("has an interview practice prompt for every profession", () => {
    for (const p of CAREER_PATHS) {
      expect(CAREER_PROMPTS.some((x) => x.role === p.name && x.category === "Interview"), p.name).toBe(true);
    }
  });
  it("prompts are valid, unique and fit the database limits", () => {
    const roles = new Set(CAREER_PATHS.map((p) => p.name).concat("All Roles"));
    const keys = new Set<string>();
    for (const p of [...AI_PROMPTS, ...CAREER_PROMPTS]) {
      expect(roles.has(p.role), p.role).toBe(true);
      expect(["Interview", "LinkedIn", "Resume"].includes(p.category) || AI_PROMPTS.includes(p)).toBe(true);
      expect(p.prompt.length).toBeGreaterThanOrEqual(10);
      expect(p.prompt.length).toBeLessThanOrEqual(3000);
      expect(p.title.length).toBeLessThanOrEqual(120);
      const key = `${p.role}|${p.title}`;
      expect(keys.has(key), key).toBe(false);
      keys.add(key);
    }
  });
});
