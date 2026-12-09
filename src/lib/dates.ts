// Date helpers. All "calendar days" are ISO strings (YYYY-MM-DD) in the
// user's own time zone, so a task logged at 11pm stays on the right day.
import { addDays, differenceInCalendarDays, endOfMonth, format, parseISO, startOfMonth, startOfWeek } from "date-fns";

export const TZ_COOKIE = "jyo_tz";

export function isValidTimeZone(tz: string | undefined | null): tz is string {
  if (!tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Today's date (YYYY-MM-DD) in the given IANA time zone. */
export function todayInTimeZone(tz: string | undefined | null, now: Date = new Date()): string {
  const zone = isValidTimeZone(tz) ? tz : "UTC";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export const isIsoDate = (s: string | undefined | null): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseISO(s).getTime());

export const toIso = (d: Date) => format(d, "yyyy-MM-dd");
export const shiftDays = (iso: string, n: number) => toIso(addDays(parseISO(iso), n));
export const daysBetween = (a: string, b: string) => differenceInCalendarDays(parseISO(b), parseISO(a));

/** Monday-start week containing the date. */
export function weekRange(iso: string) {
  const start = startOfWeek(parseISO(iso), { weekStartsOn: 1 });
  return { start: toIso(start), end: toIso(addDays(start, 6)) };
}

export function monthRange(iso: string) {
  const d = parseISO(iso);
  return { start: toIso(startOfMonth(d)), end: toIso(endOfMonth(d)) };
}

export function datesInRange(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start; d <= end; d = shiftDays(d, 1)) out.push(d);
  return out;
}

export const formatLong = (iso: string) => format(parseISO(iso), "EEEE, d MMMM yyyy");
export const formatShort = (iso: string) => format(parseISO(iso), "d MMM");
export const formatMedium = (iso: string) => format(parseISO(iso), "d MMM yyyy");
export const formatWeekday = (iso: string) => format(parseISO(iso), "EEE");
export const formatMonth = (iso: string) => format(parseISO(iso), "MMMM yyyy");
