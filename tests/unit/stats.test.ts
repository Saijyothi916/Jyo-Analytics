import { describe, expect, it } from "vitest";
import { completion, currentStreak, dailySeries, daysSinceLastActivity, encouragement, longestStreak, minutesSpent, pct, skillsPracticed, totalHours } from "@/lib/stats";

const t = (task_date: string, completed: boolean, planned = 30, actual = 0, skill = "") => ({ task_date, completed, planned_minutes: planned, actual_minutes: actual, skill });

describe("completion", () => {
  it("handles empty lists without dividing by zero", () => {
    expect(completion([])).toEqual({ total: 0, done: 0, pending: 0, percent: 0 });
  });
  it("rounds the percentage", () => {
    expect(completion([t("2026-01-01", true), t("2026-01-01", false), t("2026-01-01", false)]).percent).toBe(33);
  });
  it("pct clamps done to total", () => expect(pct(5, 3)).toBe(100));
});

describe("minutes and hours", () => {
  it("uses actual minutes when logged", () => expect(minutesSpent(t("d", true, 30, 45))).toBe(45));
  it("falls back to planned minutes only for completed tasks", () => {
    expect(minutesSpent(t("d", true, 30, 0))).toBe(30);
    expect(minutesSpent(t("d", false, 30, 0))).toBe(0);
  });
  it("totals hours to one decimal", () => expect(totalHours([t("d", true, 45), t("d", true, 0, 50)])).toBe(1.6));
});

describe("streaks", () => {
  const today = "2026-12-09";
  it("counts consecutive days ending today", () => expect(currentStreak(["2026-12-07", "2026-12-08", "2026-12-09"], today)).toBe(3));
  it("does not break a streak just because today is not done yet", () => expect(currentStreak(["2026-12-07", "2026-12-08"], today)).toBe(2));
  it("resets after a missed full day", () => expect(currentStreak(["2026-12-06", "2026-12-07"], today)).toBe(0));
  it("works across month and year boundaries", () => expect(currentStreak(["2026-12-31", "2027-01-01"], "2027-01-01")).toBe(2));
  it("finds the longest streak", () => expect(longestStreak(["2026-01-01", "2026-01-02", "2026-01-05", "2026-01-06", "2026-01-07"])).toBe(3));
  it("measures days away", () => {
    expect(daysSinceLastActivity([], today)).toBeNull();
    expect(daysSinceLastActivity(["2026-12-05"], today)).toBe(4);
    expect(daysSinceLastActivity(["2026-12-09"], today)).toBe(0);
  });
});

describe("series and skills", () => {
  it("builds one entry per day, including empty days", () => {
    const s = dailySeries([t("2026-12-01", true), t("2026-12-03", false)], "2026-12-01", "2026-12-03");
    expect(s.map((d) => [d.date, d.total, d.done, d.percent])).toEqual([["2026-12-01", 1, 1, 100], ["2026-12-02", 0, 0, 0], ["2026-12-03", 1, 0, 0]]);
  });
  it("lists unique practised skills from completed tasks only", () => {
    expect(skillsPracticed([t("d", true, 0, 0, "SQL"), t("d", true, 0, 0, "sql"), t("d", false, 0, 0, "Python"), t("d", true, 0, 0, " Excel ")])).toEqual(["Excel", "SQL"]);
  });
});

describe("encouragement is always supportive", () => {
  it("welcomes people back after time away", () => {
    expect(encouragement({ streak: 0, daysAway: 5, todayDone: 0, todayTotal: 0 })).toBe("Welcome back. Let's take one small step today.");
  });
  it("never uses shaming words", () => {
    const cases = [
      { streak: 0, daysAway: null, todayDone: 0, todayTotal: 0 },
      { streak: 10, daysAway: 0, todayDone: 1, todayTotal: 3 },
      { streak: 3, daysAway: 1, todayDone: 0, todayTotal: 2 },
      { streak: 0, daysAway: 1, todayDone: 2, todayTotal: 2 },
    ];
    for (const c of cases) expect(encouragement(c)).not.toMatch(/fail|lazy|missed|behind|broke/i);
  });
});
