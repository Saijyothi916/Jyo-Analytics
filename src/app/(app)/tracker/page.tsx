import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Clock, Flame, History, ListChecks, Plus, Sparkles, Target,
} from "lucide-react";
import { requireProfile, getToday } from "@/lib/auth";
import { getCompletedDates, getTasksInRange } from "@/lib/data/tasks";
import {
  datesInRange, formatLong, formatMedium, formatMonth, formatShort, formatWeekday, isIsoDate, monthRange, shiftDays, weekRange,
} from "@/lib/dates";
import { completion, currentStreak, dailySeries, daysSinceLastActivity, encouragement, skillsPracticed, totalHours } from "@/lib/stats";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { TaskDialog } from "@/components/tracker/task-dialog";
import { TaskItem } from "@/components/tracker/task-item";
import { MinutesChart } from "@/components/charts/minutes-chart";
import { CompletionChart } from "@/components/charts/completion-chart";
import { cn } from "@/lib/utils";
import type { Task } from "@/lib/types";

export const metadata: Metadata = { title: "Daily Tracker" };

const VIEWS = [
  { key: "day", label: "Day", icon: ListChecks },
  { key: "week", label: "Week", icon: CalendarRange },
  { key: "month", label: "Month", icon: Target },
  { key: "calendar", label: "Calendar", icon: CalendarDays },
] as const;
type View = (typeof VIEWS)[number]["key"];

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;
const sortTasks = (list: Task[]) =>
  [...list].sort((a, b) => Number(a.completed) - Number(b.completed) || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Flame; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border bg-surface p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Icon className="size-4 text-primary" aria-hidden />{label}</div>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export default async function TrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { user } = await requireProfile();
  const sp = await searchParams;
  const today = await getToday();
  const date = isIsoDate(sp.date) ? sp.date : today;
  const view: View = VIEWS.some((v) => v.key === sp.view) ? (sp.view as View) : "day";

  const week = weekRange(date);
  const month = monthRange(date);
  const fetchStart = week.start < month.start ? week.start : month.start;
  const fetchEnd = week.end > month.end ? week.end : month.end;
  const [tasks, completedDates] = await Promise.all([
    getTasksInRange(user.id, fetchStart, fetchEnd),
    getCompletedDates(user.id, today),
  ]);

  const dayTasks = sortTasks(tasks.filter((t) => t.task_date === date));
  const weekTasks = tasks.filter((t) => t.task_date >= week.start && t.task_date <= week.end);
  const monthTasks = tasks.filter((t) => t.task_date >= month.start && t.task_date <= month.end);
  const day = completion(dayTasks);
  const wk = completion(weekTasks);
  const mo = completion(monthTasks);
  const streak = currentStreak(completedDates, today);
  const message = encouragement({ streak, daysAway: daysSinceLastActivity(completedDates, today), todayDone: day.done, todayTotal: day.total });

  const step = view === "day" ? 1 : view === "week" ? 7 : 0;
  const prev = step ? shiftDays(date, -step) : shiftDays(month.start, -1);
  const next = step ? shiftDays(date, step) : shiftDays(month.end, 1);
  const href = (v: View, d: string) => `/tracker?view=${v}&date=${d}`;
  const periodLabel =
    view === "day" ? formatLong(date) : view === "week" ? `${formatShort(week.start)} – ${formatMedium(week.end)}` : formatMonth(date);

  return (
    <>
      <PageHeader
        title="Daily Tracker"
        description="Plan small steps, log your time, and watch your progress add up."
        actions={<TaskDialog defaultDate={date} trigger={<Button><Plus /> Add task</Button>} />}
      />

      <p className="mb-6 flex items-center gap-2 rounded-2xl bg-lavender px-4 py-3 text-sm text-lavender-foreground" role="status">
        <Sparkles className="size-4 shrink-0" aria-hidden /> {message}
      </p>

      <section aria-label="Progress summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ListChecks} label={date === today ? "Today" : "Selected day"} value={`${day.percent}%`} sub={`${day.done} of ${day.total} done`} />
        <Stat icon={CalendarRange} label="This week" value={`${wk.percent}%`} sub={`${wk.done} of ${wk.total} · ${totalHours(weekTasks)} h`} />
        <Stat icon={Target} label="This month" value={`${mo.percent}%`} sub={`${mo.done} of ${mo.total} · ${totalHours(monthTasks)} h`} />
        <Stat icon={Flame} label="Current streak" value={`${streak} day${streak === 1 ? "" : "s"}`} sub={`${mo.pending} pending this month`} />
      </section>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Tracker views" className="inline-flex w-full rounded-xl bg-surface-2 p-1 sm:w-auto">
          {VIEWS.map(({ key, label, icon: Icon }) => (
            <Link prefetch={false}
              key={key}
              href={href(key, date)}
              aria-current={view === key ? "page" : undefined}
              className={cn(
                "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors sm:flex-none",
                view === key ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="hidden size-4 sm:block" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="icon-sm"><Link prefetch={false} href={href(view, prev)} aria-label="Previous period"><ChevronLeft /></Link></Button>
          <p className="min-w-0 flex-1 text-center text-sm font-medium sm:min-w-48">{periodLabel}</p>
          <Button asChild variant="outline" size="icon-sm"><Link prefetch={false} href={href(view, next)} aria-label="Next period"><ChevronRight /></Link></Button>
          {date !== today && <Button asChild variant="secondary" size="sm"><Link prefetch={false} href={href(view, today)}>Today</Link></Button>}
        </div>
      </div>

      <div className="mt-6">
        {view === "day" && (
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>{date === today ? "Today's tasks" : `Tasks for ${formatShort(date)}`}</CardTitle>
                  <CardDescription>{day.total ? `${day.pending} to go` : "Nothing planned yet"}</CardDescription>
                </div>
                <TaskDialog defaultDate={date} trigger={<Button variant="secondary" size="sm"><Plus /> Add</Button>} />
              </CardHeader>
              <CardContent>
                {dayTasks.length ? (
                  <ul className="space-y-2.5">{dayTasks.map((t) => <TaskItem key={t.id} task={t} today={today} />)}</ul>
                ) : (
                  <EmptyState
                    icon={ListChecks}
                    title="A fresh page"
                    description="You do not need to learn everything in one day. Add one small, specific task to get started."
                    action={<TaskDialog defaultDate={date} trigger={<Button><Plus /> Add your first task</Button>} />}
                  />
                )}
              </CardContent>
            </Card>
            <div className="space-y-6">
              <Card>
                <CardHeader><CardTitle>Day at a glance</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex justify-between text-sm"><span>Completion</span><span className="font-medium tabular-nums">{day.percent}%</span></div>
                    <Progress value={day.percent} label="Day completion" />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-surface-2 p-3"><dt className="text-muted-foreground">Planned</dt><dd className="font-semibold tabular-nums">{dayTasks.reduce((s, t) => s + t.planned_minutes, 0)} min</dd></div>
                    <div className="rounded-xl bg-surface-2 p-3"><dt className="text-muted-foreground">Actual</dt><dd className="font-semibold tabular-nums">{dayTasks.reduce((s, t) => s + t.actual_minutes, 0)} min</dd></div>
                  </dl>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Skills practised this week</CardTitle></CardHeader>
                <CardContent>
                  {skillsPracticed(weekTasks).length ? (
                    <div className="flex flex-wrap gap-1.5">{skillsPracticed(weekTasks).map((s) => <Badge key={s} tone="peach">{s}</Badge>)}</div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Add a skill to your tasks and complete them to see it here.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {view === "week" && (
          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>Learning time this week</CardTitle><CardDescription>{totalHours(weekTasks)} hours of learning logged</CardDescription></CardHeader>
              <CardContent>
                <MinutesChart
                  data={datesInRange(week.start, week.end).map((d) => {
                    const list = weekTasks.filter((t) => t.task_date === d);
                    return {
                      label: formatWeekday(d),
                      full: formatLong(d),
                      planned: list.reduce((s, t) => s + t.planned_minutes, 0),
                      actual: list.reduce((s, t) => s + (t.actual_minutes || (t.completed ? t.planned_minutes : 0)), 0),
                    };
                  })}
                />
              </CardContent>
            </Card>
            <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {datesInRange(week.start, week.end).map((d) => {
                const list = sortTasks(weekTasks.filter((t) => t.task_date === d));
                const c = completion(list);
                return (
                  <section key={d} aria-label={formatLong(d)} className={cn("rounded-2xl border bg-surface p-3", d === today && "border-primary ring-1 ring-primary")}>
                    <div className="mb-2 flex items-center justify-between">
                      <Link prefetch={false} href={href("day", d)} className="text-sm font-semibold hover:text-primary">{formatWeekday(d)} {formatShort(d)}</Link>
                      <span className="text-xs tabular-nums text-muted-foreground">{c.total ? `${c.percent}%` : ""}</span>
                    </div>
                    {list.length ? (
                      <ul className="space-y-2">{list.map((t) => <TaskItem key={t.id} task={t} today={today} compact />)}</ul>
                    ) : (
                      <TaskDialog defaultDate={d} trigger={<button className="w-full rounded-xl border border-dashed py-4 text-xs text-muted-foreground hover:border-primary hover:text-primary">+ Add task</button>} />
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {view === "month" && (
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Card>
              <CardHeader><CardTitle>Daily completion in {formatMonth(date)}</CardTitle><CardDescription>{mo.done} of {mo.total} tasks completed · {totalHours(monthTasks)} hours</CardDescription></CardHeader>
              <CardContent>
                {mo.total ? (
                  <CompletionChart
                    data={dailySeries(monthTasks, month.start, month.end).map((d) => ({ label: d.date.slice(8), full: formatLong(d.date), percent: d.percent, done: d.done, total: d.total }))}
                  />
                ) : (
                  <EmptyState icon={Target} title="No tasks this month yet" description="Tasks you add will build this month's picture." />
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><History className="size-4 text-primary" aria-hidden /> Activity history</CardTitle><CardDescription>Completed this month, newest first</CardDescription></CardHeader>
              <CardContent>
                {monthTasks.some((t) => t.completed) ? (
                  <ol className="max-h-96 space-y-3 overflow-y-auto pr-1">
                    {monthTasks.filter((t) => t.completed).sort((a, b) => b.task_date.localeCompare(a.task_date)).map((t) => (
                      <li key={t.id} className="flex gap-3 text-sm">
                        <span className="w-14 shrink-0 text-xs text-muted-foreground tabular-nums">{formatShort(t.task_date)}</span>
                        <span className="min-w-0 flex-1 break-words">{t.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground"><Clock className="mr-1 inline size-3" aria-hidden />{t.actual_minutes || t.planned_minutes}m</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground">Completed tasks will appear here.</p>
                )}
                {skillsPracticed(monthTasks).length > 0 && (
                  <div className="mt-5 border-t pt-4">
                    <p className="mb-2 text-sm font-medium">Skills practised</p>
                    <div className="flex flex-wrap gap-1.5">{skillsPracticed(monthTasks).map((s) => <Badge key={s} tone="peach">{s}</Badge>)}</div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {view === "calendar" && (
          <Card>
            <CardHeader><CardTitle>{formatMonth(date)}</CardTitle><CardDescription>Darker days mean more of your plan was completed. Select a day to open it.</CardDescription></CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted-foreground" aria-hidden>
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-1">{d}</div>)}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1.5">
                {(() => {
                  const first = weekRange(month.start).start;
                  const last = weekRange(month.end).end;
                  const series = new Map(dailySeries(tasks, fetchStart, fetchEnd).map((s) => [s.date, s]));
                  return datesInRange(first, last).map((d) => {
                    const inMonth = d >= month.start && d <= month.end;
                    const s = series.get(d);
                    const level = !s || !s.total ? 0 : s.percent === 100 ? 4 : s.percent >= 60 ? 3 : s.percent >= 30 ? 2 : 1;
                    const bg = ["bg-surface-2", "bg-lavender", "bg-lavender-strong", "bg-[var(--chart-1)]/70 text-white", "bg-primary text-primary-foreground"][level];
                    return (
                      <Link prefetch={false}
                        key={d}
                        href={href("day", d)}
                        className={cn(
                          "flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition-transform hover:scale-105 sm:aspect-[1.4]",
                          inMonth ? bg : "border border-dashed bg-transparent text-muted-foreground",
                          d === today && "ring-2 ring-peach-strong ring-offset-2 ring-offset-surface",
                        )}
                      >
                        <span className="font-medium tabular-nums">{Number(d.slice(8))}</span>
                        <span className="sr-only">{` ${formatLong(d)}: ${s?.total ? `${s.done} of ${s.total} tasks done` : "no tasks"}`}</span>
                        {s?.total ? <span aria-hidden className="hidden text-[10px] sm:block">{s.done}/{s.total}</span> : null}
                      </Link>
                    );
                  });
                })()}
              </div>
              <div className="mt-4 flex items-center justify-end gap-1.5 text-xs text-muted-foreground" aria-hidden>
                Less {["bg-surface-2", "bg-lavender", "bg-lavender-strong", "bg-[var(--chart-1)]/70", "bg-primary"].map((c) => <span key={c} className={cn("size-3.5 rounded", c)} />)} More
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
