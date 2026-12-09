// Pure progress calculations (unit tested in tests/unit).
import { datesInRange, shiftDays } from "@/lib/dates";

export interface TaskLike {
  task_date: string;
  completed: boolean;
  planned_minutes: number;
  actual_minutes: number;
  skill?: string;
}

export const pct = (done: number, total: number) =>
  total <= 0 ? 0 : Math.round((Math.min(done, total) / total) * 100);

export function completion(tasks: TaskLike[]) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  return { total, done, pending: total - done, percent: pct(done, total) };
}

/** Minutes actually spent; falls back to planned minutes for completed tasks with no time logged. */
export function minutesSpent(t: TaskLike) {
  if (t.actual_minutes > 0) return t.actual_minutes;
  return t.completed ? t.planned_minutes : 0;
}

export const totalHours = (tasks: TaskLike[]) =>
  Math.round((tasks.reduce((s, t) => s + minutesSpent(t), 0) / 60) * 10) / 10;

/**
 * Streak = consecutive days (ending today, or yesterday if today has nothing
 * completed yet) with at least one completed task. Missing today does not
 * break the streak until the day is over — we never punish users mid-day.
 */
export function currentStreak(completedDates: Iterable<string>, today: string) {
  const days = new Set(completedDates);
  let cursor = days.has(today) ? today : shiftDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = shiftDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(completedDates: Iterable<string>) {
  const sorted = [...new Set(completedDates)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && shiftDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Days since the last day with completed work (null if never). */
export function daysSinceLastActivity(completedDates: Iterable<string>, today: string) {
  const sorted = [...new Set(completedDates)].filter((d) => d <= today).sort();
  const last = sorted.at(-1);
  if (!last) return null;
  let n = 0;
  for (let d = last; d < today; d = shiftDays(d, 1)) n++;
  return n;
}

export function dailySeries(tasks: TaskLike[], start: string, end: string) {
  const byDay = new Map<string, TaskLike[]>();
  for (const t of tasks) {
    const list = byDay.get(t.task_date) ?? [];
    list.push(t);
    byDay.set(t.task_date, list);
  }
  return datesInRange(start, end).map((date) => {
    const list = byDay.get(date) ?? [];
    const c = completion(list);
    return {
      date,
      total: c.total,
      done: c.done,
      percent: c.percent,
      minutes: list.reduce((s, t) => s + minutesSpent(t), 0),
    };
  });
}

export function skillsPracticed(tasks: TaskLike[]) {
  const set = new Map<string, string>();
  for (const t of tasks) {
    const s = t.skill?.trim();
    if (t.completed && s && !set.has(s.toLowerCase())) set.set(s.toLowerCase(), s);
  }
  return [...set.values()].sort((a, b) => a.localeCompare(b));
}

/** Supportive message chosen from recent activity — never shaming. */
export function encouragement(opts: { streak: number; daysAway: number | null; todayDone: number; todayTotal: number }) {
  const { streak, daysAway, todayDone, todayTotal } = opts;
  if (todayTotal > 0 && todayDone === todayTotal) return "You completed everything you planned today. That is real progress.";
  if (daysAway === null) return "Welcome. Let's take one small first step today.";
  if (daysAway >= 2) return "Welcome back. Let's take one small step today.";
  if (streak >= 7) return `${streak} days in a row. Your consistency is building something strong.`;
  if (streak >= 2) return `${streak}-day streak. Keep it gentle and keep it going.`;
  if (todayDone > 0) return "Good start today. One more small step?";
  return "Progress matters more than perfection. Pick one task to begin.";
}
