import { daysBetween } from "@/lib/dates";

/** Deterministic quote-of-the-day index: everyone sees the same quote on a given date. */
export function quoteIndexForDate(isoDate: string, count: number) {
  if (count <= 0) return -1;
  const n = daysBetween("2024-01-01", isoDate);
  // Multiply by a prime co-prime with typical counts so consecutive days jump across categories.
  return (((n * 37) % count) + count) % count;
}
