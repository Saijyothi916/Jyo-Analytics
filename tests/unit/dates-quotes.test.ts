import { describe, expect, it } from "vitest";
import { datesInRange, isIsoDate, isValidTimeZone, monthRange, shiftDays, todayInTimeZone, weekRange } from "@/lib/dates";
import { quoteIndexForDate } from "@/lib/quotes";

describe("dates", () => {
  it("computes today in the user's time zone", () => {
    const instant = new Date("2026-12-09T20:30:00Z");
    expect(todayInTimeZone("Asia/Kolkata", instant)).toBe("2026-12-10");
    expect(todayInTimeZone("America/Los_Angeles", instant)).toBe("2026-12-09");
  });
  it("falls back to UTC for invalid zones", () => {
    expect(isValidTimeZone("Not/AZone")).toBe(false);
    expect(todayInTimeZone("Not/AZone", new Date("2026-12-09T23:00:00Z"))).toBe("2026-12-09");
  });
  it("uses Monday-start weeks", () => expect(weekRange("2026-12-09")).toEqual({ start: "2026-12-07", end: "2026-12-13" }));
  it("computes month ranges including leap years", () => expect(monthRange("2028-02-10")).toEqual({ start: "2028-02-01", end: "2028-02-29" }));
  it("shifts and enumerates dates", () => {
    expect(shiftDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(datesInRange("2026-12-30", "2027-01-02")).toHaveLength(4);
  });
  it("validates ISO dates", () => {
    expect(isIsoDate("2026-12-09")).toBe(true);
    expect(isIsoDate("2026-13-40")).toBe(false);
    expect(isIsoDate("tomorrow")).toBe(false);
  });
});

describe("quote of the day", () => {
  it("is deterministic per date", () => expect(quoteIndexForDate("2026-12-09", 200)).toBe(quoteIndexForDate("2026-12-09", 200)));
  it("changes from one day to the next", () => expect(quoteIndexForDate("2026-12-09", 200)).not.toBe(quoteIndexForDate("2026-12-10", 200)));
  it("cycles through all 200 quotes before repeating", () => {
    const seen = new Set(datesInRange("2026-01-01", shiftDays("2026-01-01", 199)).map((d) => quoteIndexForDate(d, 200)));
    expect(seen.size).toBe(200);
  });
  it("handles an empty library", () => expect(quoteIndexForDate("2026-12-09", 0)).toBe(-1));
});
