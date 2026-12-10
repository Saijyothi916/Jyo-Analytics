import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, ExternalLink, FolderKanban, Hammer, Layers, PlayCircle } from "lucide-react";
import { getToday, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PHASES } from "@/content/career-paths";
import { daysBetween } from "@/lib/dates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress, ProgressRing } from "@/components/ui/progress";
import { PathIcon } from "@/components/brand/path-icon";
import { TopicRow } from "@/components/roadmaps/topic-row";
import { TargetPicker } from "@/components/roadmaps/target-picker";
import { AddCustomTopicForm, DeletePathButton } from "@/components/roadmaps/custom-path-controls";
import type { CareerPath, LearningResource, RoadmapTopic, TopicStatus } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("career_paths").select("name").eq("slug", slug).maybeSingle();
  return { title: data ? `${data.name} roadmap` : "Roadmap" };
}

export default async function RoadmapDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data: pathRow } = await supabase.from("career_paths").select("*").eq("slug", slug).maybeSingle();
  if (!pathRow) notFound();
  const path = pathRow as CareerPath;
  const editable = !path.is_template && path.owner_id === user.id;

  const [{ data: topicRows }, { data: progress }, { data: ur }, { data: resRows }, today, { data: stepRows }, { data: doneRows }] = await Promise.all([
    supabase.from("roadmap_topics").select("*").eq("career_path_id", path.id).order("phase").order("sort_order").order("created_at"),
    supabase.from("user_topic_progress").select("topic_id, status").eq("user_id", user.id),
    supabase.from("user_roadmaps").select("*").eq("user_id", user.id).eq("career_path_id", path.id).maybeSingle(),
    supabase.from("learning_resources").select("*").eq("career_path_id", path.id).eq("published", true).order("title"),
    getToday(),
    supabase.from("roadmap_topic_steps").select("id, topic_id, day, title, roadmap_topics!inner(career_path_id)").eq("roadmap_topics.career_path_id", path.id).order("day"),
    supabase.from("user_step_progress").select("step_id").eq("user_id", user.id),
  ]);
  const topics = (topicRows ?? []) as RoadmapTopic[];
  const resources = (resRows ?? []) as LearningResource[];
  const videos = resources.filter((r) => r.resource_type === "video");
  const otherResources = resources.filter((r) => r.resource_type !== "video");
  const status = new Map((progress ?? []).map((p) => [p.topic_id as string, p.status as TopicStatus]));
  const completed = topics.filter((t) => status.get(t.id) === "completed").length;
  const steps = (stepRows ?? []) as { id: string; topic_id: string; day: number; title: string }[];
  const doneSteps = new Set((doneRows ?? []).map((r) => r.step_id as string));
  const stepsByTopic = new Map<string, typeof steps>();
  for (const st of steps) stepsByTopic.set(st.topic_id, [...(stepsByTopic.get(st.topic_id) ?? []), st]);
  // Progress counts days for topics with a daily plan, and whole topics otherwise.
  const units = (list: RoadmapTopic[]) =>
    list.reduce(
      (acc, t) => {
        const st = stepsByTopic.get(t.id);
        if (st?.length) return { done: acc.done + st.filter((x) => doneSteps.has(x.id)).length, total: acc.total + st.length };
        return { done: acc.done + (status.get(t.id) === "completed" ? 1 : 0), total: acc.total + 1 };
      },
      { done: 0, total: 0 },
    );
  const overall = units(topics);
  const pct = overall.total ? Math.round((overall.done / overall.total) * 100) : 0;
  const currentTopicId = topics.find((t) => status.get(t.id) !== "completed")?.id;
  const active = Boolean(ur?.is_active);

  let pace: string | null = null;
  if (active && ur) {
    const elapsed = Math.max(0, daysBetween(ur.started_on, today));
    const left = Math.max(0, ur.target_days - elapsed);
    const remaining = topics.length - completed;
    pace = remaining === 0
      ? "Every topic is complete. What a comeback!"
      : left === 0
        ? `Your ${ur.target_days}-day target has passed. That's okay. Pick a new target and keep going.`
        : `${left} day${left === 1 ? "" : "s"} left · about ${Math.max(1, Math.ceil((remaining / left) * 7))} topic${remaining === 1 ? "" : "s"} a week keeps you on track.`;
  }

  return (
    <>
      <Link prefetch={false} href="/roadmaps" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> All roadmaps
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="flex items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-lavender text-lavender-foreground"><PathIcon name={path.icon} className="size-7" /></span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold sm:text-3xl">{path.name}</h1>
                {!path.is_template && <Badge tone="peach">Custom</Badge>}
                {active && <Badge tone="success">Active</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">{path.summary}</p>
            </div>
          </div>
          {path.intro && <p className="mt-5 leading-relaxed">{path.intro}</p>}
          {(path.foundations.length > 0 || path.tools.length > 0 || path.projects.length > 0) && (
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Layers, title: "Foundations", items: path.foundations },
                { icon: Hammer, title: "Tools & technologies", items: path.tools },
                { icon: FolderKanban, title: "Real-world projects", items: path.projects },
              ].map(({ icon: Icon, title, items }) => items.length > 0 && (
                <div key={title} className="rounded-2xl border bg-surface p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-primary" aria-hidden /> {title}</p>
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{items.map((i) => <li key={i}>• {i}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </div>
        <Card className="h-fit">
          <CardContent className="space-y-5 pt-5 sm:pt-6">
            <div className="flex items-center gap-4">
              <ProgressRing value={pct} size={104} label="Roadmap progress" sublabel="complete" />
              <div className="text-sm">
                <p className="font-semibold">{completed} of {topics.length} topics completed</p>
                <p className="mt-1 text-muted-foreground">{topics.filter((t) => status.get(t.id) === "in_progress").length} in progress</p>
                {steps.length > 0 && <p className="mt-1 text-muted-foreground">{overall.done} of {overall.total} days done</p>}
              </div>
            </div>
            <TargetPicker pathId={path.id} active={active} targetDays={ur?.target_days ?? null} />
            {pace && <p className="rounded-xl bg-peach p-3 text-sm text-peach-foreground" role="status">{pace}</p>}
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 space-y-8">
        {PHASES.map((ph) => {
          const list = topics.filter((t) => t.phase === ph.n);
          if (!list.length && !editable) return null;
          const phDone = list.filter((t) => status.get(t.id) === "completed").length;
          const phUnits = units(list);
          return (
            <section key={ph.n} aria-labelledby={`phase-${ph.n}`}>
              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">Phase {ph.n}</p>
                  <h2 id={`phase-${ph.n}`} className="text-lg font-semibold">{ph.name}</h2>
                  <p className="text-sm text-muted-foreground">{ph.blurb}</p>
                </div>
                {list.length > 0 && (
                  <div className="w-full sm:w-48">
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>{phDone}/{list.length} topics</span><span>{Math.round((phUnits.done / phUnits.total) * 100)}%</span></div>
                    <Progress value={(phUnits.done / phUnits.total) * 100} label={`Phase ${ph.n} progress`} tone="success" />
                  </div>
                )}
              </div>
              {list.length > 0 ? (
                <ul className="space-y-2.5">
                  {list.map((t) => (
                    <TopicRow
                      key={t.id}
                      topic={t}
                      status={status.get(t.id) ?? "not_started"}
                      editable={editable}
                      steps={stepsByTopic.get(t.id) ?? []}
                      doneStepIds={(stepsByTopic.get(t.id) ?? []).filter((x) => doneSteps.has(x.id)).map((x) => x.id)}
                      defaultOpen={t.id === currentTopicId}
                      videoContext={path.name}
                    />
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">No topics in this phase yet.</p>
              )}
            </section>
          );
        })}
      </div>

      {editable && (
        <Card className="mt-10">
          <CardHeader><CardTitle>Add a topic to your custom path</CardTitle></CardHeader>
          <CardContent>
            <AddCustomTopicForm pathId={path.id} />
            <div className="mt-6 border-t pt-4"><DeletePathButton pathId={path.id} /></div>
          </CardContent>
        </Card>
      )}

      {videos.length > 0 && (
        <section className="mt-10" aria-labelledby="videos-title">
          <h2 id="videos-title" className="mb-1 flex items-center gap-2 text-lg font-semibold"><PlayCircle className="size-5 text-primary" aria-hidden /> Watch on YouTube</h2>
          <p className="mb-3 text-sm text-muted-foreground">Free channels to learn {path.name} skills. Each topic above also has a “Find videos” link for that exact skill.</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="youtube-channels">
            {videos.map((r) => (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex h-full items-start justify-between gap-3 rounded-2xl border bg-surface p-4 transition-colors hover:border-lavender-strong">
                  <div>
                    <p className="font-medium">{r.title.replace(/ \(YouTube\)$/, "")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
                  </div>
                  <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="sr-only">(opens YouTube in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {otherResources.length > 0 && (
        <section className="mt-10" aria-labelledby="resources-title">
          <h2 id="resources-title" className="mb-3 flex items-center gap-2 text-lg font-semibold"><BookOpen className="size-5 text-primary" aria-hidden /> Learning resources</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {otherResources.map((r) => (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex h-full items-start justify-between gap-3 rounded-2xl border bg-surface p-4 transition-colors hover:border-lavender-strong">
                  <div>
                    <p className="font-medium">{r.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
                    <div className="mt-2 flex gap-1.5"><Badge tone="outline" className="capitalize">{r.resource_type}</Badge>{r.is_free && <Badge tone="success">Free</Badge>}</div>
                  </div>
                  <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
