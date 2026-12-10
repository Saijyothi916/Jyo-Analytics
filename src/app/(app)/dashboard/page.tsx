import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { ArrowRight, Bot, Briefcase, CalendarRange, Clock, ExternalLink, Flame, ListChecks, Plus, Quote, Route, Sparkles, Target } from "lucide-react";
import { getToday, requireProfile } from "@/lib/auth";
import { getCompletedDates, getTasksInRange } from "@/lib/data/tasks";
import { getActiveRoadmap, getFavoriteQuoteIds, getQuoteOfTheDay, getReadinessData, getRecommendedTools } from "@/lib/data/content";
import { createClient } from "@/lib/supabase/server";
import { datesInRange, formatLong, formatWeekday, isValidTimeZone, TZ_COOKIE, weekRange } from "@/lib/dates";
import { completion, currentStreak, daysSinceLastActivity, encouragement, minutesSpent, totalHours } from "@/lib/stats";
import { readinessScore } from "@/lib/readiness";
import { GOAL_TYPE_LABELS } from "@/lib/constants";
import { QUOTE_CATEGORY_LABELS } from "@/content/quotes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress, ProgressRing } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { TaskItem } from "@/components/tracker/task-item";
import { TaskDialog } from "@/components/tracker/task-dialog";
import { QuoteActions } from "@/components/motivation/quote-actions";
import { AddTopicButton } from "@/components/roadmaps/add-topic-button";
import { PathIcon } from "@/components/brand/path-icon";
import { Notices } from "@/components/app/notices";
import { firstName } from "@/lib/utils";
import type { Goal } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

async function greeting() {
  const tz = (await cookies()).get(TZ_COOKIE)?.value;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: isValidTimeZone(tz) ? tz : "UTC" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  const { user, profile } = await requireProfile();
  const today = await getToday();
  const week = weekRange(today);
  const supabase = await createClient();

  const [weekTasks, completedDates, quote, favorites, roadmap, tools, readiness, goalsRes, hello] = await Promise.all([
    getTasksInRange(user.id, week.start < today ? week.start : today, week.end),
    getCompletedDates(user.id, today),
    getQuoteOfTheDay(today),
    getFavoriteQuoteIds(user.id),
    getActiveRoadmap(user.id),
    getRecommendedTools(profile.career_domain, 3),
    getReadinessData(user.id),
    supabase.from("goals").select("*").eq("user_id", user.id).neq("status", "completed").order("target_date").limit(3),
    greeting(),
  ]);
  const goals = (goalsRes.data ?? []) as Goal[];

  // Unfinished tasks from earlier days are shown gently, with a one-tap "move to today".
  const { data: carryRows } = await supabase
    .from("tasks")
    .select("id, user_id, title, notes, category, priority, task_date, planned_minutes, actual_minutes, completed, completed_at, skill, resource_url, topic_id, created_at")
    .eq("user_id", user.id)
    .eq("completed", false)
    .lt("task_date", today)
    .gte("task_date", week.start)
    .order("task_date", { ascending: false })
    .limit(3);

  const todayTasks = weekTasks.filter((t) => t.task_date === today).sort((a, b) => Number(a.completed) - Number(b.completed));
  const day = completion(todayTasks);
  const streak = currentStreak(completedDates, today);
  const message = encouragement({ streak, daysAway: daysSinceLastActivity(completedDates, today), todayDone: day.done, todayTotal: day.total });
  const weekHours = totalHours(weekTasks);
  const ready = readinessScore(readiness);
  const nextTask = todayTasks.find((t) => !t.completed);

  const next = nextTask
    ? { title: `Next up: ${nextTask.title}`, text: "Finish this one and you have made real progress today.", cta: <Button asChild><Link prefetch={false} href="/tracker">Open today&apos;s plan <ArrowRight /></Link></Button> }
    : todayTasks.length === 0
      ? roadmap?.nextTopic
        ? { title: `Start with: ${roadmap.nextTopic.title}`, text: `Phase ${roadmap.nextTopic.phase} of your ${roadmap.path.name} roadmap. Add it to today with one click.`, cta: <AddTopicButton topicId={roadmap.nextTopic.id} /> }
        : { title: "Plan one small step for today", text: "Pick something you can finish in 30 minutes.", cta: <TaskDialog defaultDate={today} trigger={<Button><Plus /> Add a task</Button>} /> }
      : { title: "Everything planned for today is done", text: "Rest well, or take one bonus step on your roadmap.", cta: <Button asChild variant="secondary"><Link prefetch={false} href="/roadmaps">View roadmap</Link></Button> };

  return (
    <>
      <Suspense><Notices /></Suspense>
      <section className="mb-6 flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{formatLong(today)}</p>
        <h1 className="text-2xl font-bold sm:text-3xl">{hello}, {firstName(profile.full_name) || "there"}</h1>
        <p className="flex items-center gap-1.5 text-muted-foreground"><Sparkles className="size-4 text-primary" aria-hidden /> {message}</p>
      </section>

      {/* What to do next */}
      <section aria-label="Your next step" className="mb-6 flex flex-col gap-4 rounded-3xl bg-[linear-gradient(120deg,var(--lavender),var(--surface)_60%,var(--peach))] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 border">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Your next step</p>
          <p className="mt-1 break-words font-display text-lg font-semibold">{next.title}</p>
          <p className="text-sm text-muted-foreground">{next.text}</p>
        </div>
        <div className="shrink-0">{next.cta}</div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          {/* Today */}
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2"><ListChecks className="size-4 text-primary" aria-hidden /> Today&apos;s learning tasks</CardTitle>
                <CardDescription>{day.total ? `${day.done} of ${day.total} done` : "No tasks yet for today"}</CardDescription>
              </div>
              <TaskDialog defaultDate={today} trigger={<Button variant="secondary" size="sm"><Plus /> Add</Button>} />
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="flex shrink-0 flex-col items-center gap-2 sm:self-start rounded-2xl bg-surface-2 p-4 sm:w-44">
                  <ProgressRing value={day.percent} label="Daily completion" sublabel="today" />
                  <p className="text-center text-xs text-muted-foreground">Daily completion</p>
                </div>
                <div className="min-w-0 flex-1">
                  {todayTasks.length ? (
                    <ul className="space-y-2">{todayTasks.slice(0, 5).map((t) => <TaskItem key={t.id} task={t} today={today} compact />)}</ul>
                  ) : (
                    <EmptyState icon={ListChecks} title="Nothing planned yet" description="Add one small task, or pull the next topic from your roadmap." className="py-6" />
                  )}
                  {todayTasks.length > 5 && <Link prefetch={false} href="/tracker" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">See all {todayTasks.length} tasks</Link>}
                </div>
              </div>
              {(carryRows?.length ?? 0) > 0 && (
                <div className="mt-5 border-t pt-4">
                  <p className="mb-2 text-sm font-medium">Still open from earlier this week</p>
                  <ul className="space-y-2">{(carryRows ?? []).map((t) => <TaskItem key={t.id} task={t as never} today={today} compact />)}</ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats */}
          <section aria-label="Progress" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border bg-surface p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Flame className="size-4 text-peach-foreground" aria-hidden /> Learning streak</p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums">{streak} <span className="text-base font-medium text-muted-foreground">day{streak === 1 ? "" : "s"}</span></p>
            </div>
            <div className="rounded-2xl border bg-surface p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock className="size-4 text-primary" aria-hidden /> This week</p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums">{weekHours} <span className="text-base font-medium text-muted-foreground">hours</span></p>
              <div className="mt-2 flex h-8 items-end gap-1" aria-hidden>
                {datesInRange(week.start, week.end).map((d) => {
                  const m = weekTasks.filter((t) => t.task_date === d).reduce((s, t) => s + minutesSpent(t), 0);
                  const max = Math.max(60, ...datesInRange(week.start, week.end).map((x) => weekTasks.filter((t) => t.task_date === x).reduce((s, t) => s + minutesSpent(t), 0)));
                  return <div key={d} title={`${formatWeekday(d)}: ${m} min`} className="flex-1 rounded-sm bg-lavender"><div className="rounded-sm bg-[var(--chart-1)]" style={{ height: `${Math.round((m / max) * 32)}px` }} /></div>;
                })}
              </div>
            </div>
            <div className="col-span-2 rounded-2xl border bg-surface p-4 sm:col-span-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarRange className="size-4 text-primary" aria-hidden /> Weekly completion</p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums">{completion(weekTasks).percent}%</p>
              <Progress value={completion(weekTasks).percent} label="Weekly completion" className="mt-2" />
            </div>
          </section>

          {/* Roadmap */}
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2"><Route className="size-4 text-primary" aria-hidden /> Active career roadmap</CardTitle>
                <CardDescription>{roadmap ? `${roadmap.targetDays}-day target · started ${roadmap.startedOn}` : "Choose a roadmap to guide your learning"}</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm"><Link prefetch={false} href={roadmap ? `/roadmaps/${roadmap.path.slug}` : "/roadmaps"}>Open <ArrowRight /></Link></Button>
            </CardHeader>
            <CardContent>
              {roadmap ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-lavender text-lavender-foreground"><PathIcon name={roadmap.path.icon} className="size-6" /></span>
                    <div>
                      <p className="font-semibold">{roadmap.path.name}</p>
                      <p className="text-xs text-muted-foreground">Phase {roadmap.currentPhase} of 7 · {roadmap.completed}/{roadmap.total} topics completed</p>
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="mb-1.5 flex justify-between text-sm"><span className="text-muted-foreground">Progress</span><span className="font-medium tabular-nums">{roadmap.percent}%</span></div>
                    <Progress value={roadmap.percent} label="Roadmap progress" />
                  </div>
                </div>
              ) : (
                <Button asChild><Link prefetch={false} href="/roadmaps">Browse roadmaps</Link></Button>
              )}
              {roadmap?.nextTopic && (
                <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-surface-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><p className="text-xs text-muted-foreground">Next topic</p><p className="break-words text-sm font-medium">{roadmap.nextTopic.title}</p></div>
                  <AddTopicButton topicId={roadmap.nextTopic.id} variant="outline" size="sm" />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Quote */}
          {quote && (
            <figure className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground shadow-card">
              <div aria-hidden className="absolute -right-10 -top-10 size-36 rounded-full bg-white/10" />
              <div className="relative flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] opacity-95"><Quote className="size-4" aria-hidden /> Today&apos;s motivation</p>
                <QuoteActions quoteId={quote.id} text={quote.text} favorite={favorites.has(quote.id)} tone="inverse" />
              </div>
              <blockquote className="relative mt-4 font-display text-xl font-semibold leading-snug">“{quote.text}”</blockquote>
              <figcaption className="relative mt-4 text-xs opacity-95">{QUOTE_CATEGORY_LABELS[quote.category]}</figcaption>
            </figure>
          )}

          {/* Readiness */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Briefcase className="size-4 text-primary" aria-hidden /> Career readiness score</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center gap-5">
                <ProgressRing value={ready.score} size={96} stroke={9} label="Career readiness" />
                <ul className="flex-1 space-y-1.5 text-xs">
                  {Object.entries(ready.parts).map(([k, v]) => (
                    <li key={k} className="flex items-center gap-2"><span className="w-20 capitalize text-muted-foreground">{k}</span><Progress value={v} label={`${k} readiness`} className="h-1.5" /></li>
                  ))}
                </ul>
              </div>
              <Button asChild variant="outline" size="sm" className="mt-4 w-full"><Link prefetch={false} href="/career">Improve your score</Link></Button>
            </CardContent>
          </Card>

          {/* Goals */}
          <Card>
            <CardHeader className="flex-row items-center justify-between"><CardTitle className="flex items-center gap-2"><Target className="size-4 text-primary" aria-hidden /> Goal progress</CardTitle><Button asChild variant="ghost" size="sm"><Link prefetch={false} href="/goals">All goals</Link></Button></CardHeader>
            <CardContent>
              {goals.length ? (
                <ul className="space-y-4">
                  {goals.map((g) => (
                    <li key={g.id}>
                      <div className="mb-1.5 flex items-start justify-between gap-3 text-sm"><span className="min-w-0 break-words font-medium">{g.title}</span><span className="shrink-0 tabular-nums text-muted-foreground">{g.progress}%</span></div>
                      <Progress value={g.progress} label={`${g.title} progress`} tone="peach" />
                      <p className="mt-1 text-xs text-muted-foreground">{GOAL_TYPE_LABELS[g.goal_type]} · due {g.target_date}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-muted-foreground">
                  No active goals yet. A 30-day challenge is a great place to start.
                  <Button asChild size="sm" variant="secondary" className="mt-3 w-full"><Link prefetch={false} href="/goals">Set a goal</Link></Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI tools */}
          <Card>
            <CardHeader className="flex-row items-center justify-between"><CardTitle className="flex items-center gap-2"><Bot className="size-4 text-primary" aria-hidden /> AI tools for you</CardTitle><Button asChild variant="ghost" size="sm"><Link prefetch={false} href="/ai-hub">AI Hub</Link></Button></CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {tools.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{t.name} <span className="font-normal text-muted-foreground">· {t.provider}</span></p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{t.use_cases.slice(0, 2).join(" · ")}</p>
                    </div>
                    <a href={t.website} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-surface-2 hover:text-foreground" aria-label={`Open ${t.name} website`}><ExternalLink className="size-4" /></a>
                  </li>
                ))}
              </ul>
              {profile.career_domain && <Badge tone="outline" className="mt-4">Matched to {profile.career_domain}</Badge>}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
