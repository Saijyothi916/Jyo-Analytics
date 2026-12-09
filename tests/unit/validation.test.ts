import { describe, expect, it } from "vitest";
import { applicationSchema, goalSchema, passwordSchema, profileSchema, safeNext, signupSchema, taskSchema } from "@/lib/validation";

describe("safeNext prevents open redirects", () => {
  it.each([
    ["/tracker", "/tracker"],
    ["https://evil.example", "/dashboard"],
    ["//evil.example", "/dashboard"],
    ["/\\evil.example", "/dashboard"],
    [null, "/dashboard"],
    ["", "/dashboard"],
  ])("%s -> %s", (input, out) => expect(safeNext(input)).toBe(out));
});

describe("auth schemas", () => {
  it("requires a letter and a number in passwords", () => {
    expect(passwordSchema.safeParse("password").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse("Comeback2026").success).toBe(true);
    expect(passwordSchema.safeParse("a1").success).toBe(false);
  });
  it("normalises email", () => {
    const r = signupSchema.parse({ fullName: " Priya ", email: " Priya@Example.COM ", password: "Comeback2026", confirmPassword: "Comeback2026" });
    expect(r).toMatchObject({ fullName: "Priya", email: "priya@example.com" });
  });
  it("rejects invalid emails", () => expect(signupSchema.safeParse({ fullName: "A", email: "nope", password: "Comeback2026", confirmPassword: "Comeback2026" }).success).toBe(false));
  it("requires the confirmation to match", () => {
    const r = signupSchema.safeParse({ fullName: "A", email: "a@example.com", password: "Comeback2026", confirmPassword: "Comeback2027" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
});

describe("task schema", () => {
  const base = { title: "Learn SQL", taskDate: "2026-12-09" };
  it("applies defaults", () => expect(taskSchema.parse(base)).toMatchObject({ category: "learning", priority: "medium", plannedMinutes: 30, completed: false }));
  it("rejects blank titles and bad dates", () => {
    expect(taskSchema.safeParse({ ...base, title: "   " }).success).toBe(false);
    expect(taskSchema.safeParse({ ...base, taskDate: "09/12/2026" }).success).toBe(false);
  });
  it("rejects javascript: links", () => expect(taskSchema.safeParse({ ...base, resourceUrl: "javascript:alert(1)" }).success).toBe(false));
  it("bounds minutes", () => expect(taskSchema.safeParse({ ...base, plannedMinutes: 5000 }).success).toBe(false));
});

describe("goal schema", () => {
  const base = { title: "90-day plan", goalType: "plan_90", startDate: "2026-12-09", targetDate: "2027-03-08" };
  it("accepts a valid goal and parses comma skills", () => expect(goalSchema.parse({ ...base, skills: "SQL, Python ,SQL" }).skills).toEqual(["SQL", "Python"]));
  it("rejects a target date before the start", () => expect(goalSchema.safeParse({ ...base, targetDate: "2026-12-01" }).success).toBe(false));
  it("bounds progress", () => expect(goalSchema.safeParse({ ...base, progress: 120 }).success).toBe(false));
});

describe("application schema", () => {
  it("requires company and title", () => expect(applicationSchema.safeParse({ company: "", jobTitle: "", appliedOn: "2026-12-09" }).success).toBe(false));
  it("accepts all six statuses", () => {
    for (const status of ["applied", "assessment", "interview", "selected", "rejected", "on_hold"])
      expect(applicationSchema.safeParse({ company: "Acme", jobTitle: "Analyst", appliedOn: "2026-12-09", status }).success).toBe(true);
  });
});

describe("onboarding profile schema", () => {
  const base = { fullName: "Priya", careerStatus: "career_break", careerPathId: "custom", customDomain: "QA Engineer", experienceLevel: "beginner", targetRole: "Junior QA", dailyHours: 1.5, skills: ["Testing"] };
  it("accepts a custom domain", () => expect(profileSchema.safeParse(base).success).toBe(true));
  it("requires a name for a custom domain", () => expect(profileSchema.safeParse({ ...base, customDomain: "" }).success).toBe(false));
  it("rejects unknown career statuses", () => expect(profileSchema.safeParse({ ...base, careerStatus: "retired" }).success).toBe(false));
});

describe("owner fingerprint", async () => {
  const { createHash } = await import("node:crypto");
  it("matches only the configured owner email (case- and space-insensitive)", async () => {
    process.env.OWNER_EMAIL_SHA256 = createHash("sha256").update("owner-test@example.com").digest("hex");
    const { isOwnerEmail } = await import("@/lib/owner");
    expect(isOwnerEmail(" Owner-Test@Example.com ")).toBe(true);
    expect(isOwnerEmail("someone@example.com")).toBe(false);
    expect(isOwnerEmail(null)).toBe(false);
    delete process.env.OWNER_EMAIL_SHA256;
  });
});
