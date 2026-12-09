"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { PATH_ICON_NAMES, PathIcon } from "@/components/brand/path-icon";
import { PHASES } from "@/content/career-paths";
import { slugify } from "@/lib/slug";
import type { CareerPath, RoadmapTopic } from "@/lib/types";
import { deleteTemplatePath, deleteTopic, saveTemplatePath, saveTopic } from "../../actions";

export function PathEditor({ path, topics, plans = {} }: { path: CareerPath | null; topics: RoadmapTopic[]; plans?: Record<string, string[]> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [icon, setIcon] = useState(path?.icon ?? "compass");
  const [slug, setSlug] = useState(path?.slug ?? "");
  const [topic, setTopic] = useState<RoadmapTopic | null | undefined>(undefined);
  const [topicPending, startTopic] = useTransition();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>{path ? `Edit ${path.name}` : "New career path"}</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-4" noValidate onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? "");
            start(async () => {
              const r = await saveTemplatePath(path?.id ?? null, { name: g("name"), slug, summary: g("summary"), intro: g("intro"), foundations: g("foundations"), tools: g("tools"), projects: g("projects"), icon, published: f.get("published") === "on" });
              if (r.ok) { toast.success(r.message ?? "Saved"); setErrors({}); if (!path && r.data) router.replace(`/admin/roadmaps/${r.data.id}`); }
              else { setErrors(r.fieldErrors ?? {}); toast.error(r.error); }
            });
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" htmlFor="c-name" error={errors.name?.[0]}><Input id="c-name" name="name" defaultValue={path?.name} onChange={(e) => !path && setSlug(slugify(e.target.value))} /></Field>
              <Field label="URL slug" htmlFor="c-slug" error={errors.slug?.[0]}><Input id="c-slug" value={slug} onChange={(e) => setSlug(e.target.value)} /></Field>
            </div>
            <Field label="Summary" htmlFor="c-summary"><Textarea id="c-summary" name="summary" defaultValue={path?.summary} rows={2} maxLength={400} /></Field>
            <Field label="Career introduction" htmlFor="c-intro"><Textarea id="c-intro" name="intro" defaultValue={path?.intro} rows={4} maxLength={4000} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Foundations (one per line)" htmlFor="c-f"><Textarea id="c-f" name="foundations" defaultValue={path?.foundations.join("\n")} rows={5} /></Field>
              <Field label="Tools (one per line)" htmlFor="c-t"><Textarea id="c-t" name="tools" defaultValue={path?.tools.join("\n")} rows={5} /></Field>
              <Field label="Projects (one per line)" htmlFor="c-p"><Textarea id="c-p" name="projects" defaultValue={path?.projects.join("\n")} rows={5} /></Field>
            </div>
            <fieldset>
              <legend className="text-sm font-medium">Icon</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PATH_ICON_NAMES.map((n) => (
                  <button key={n} type="button" aria-label={n} aria-pressed={icon === n} onClick={() => setIcon(n)}
                    className={`grid size-10 place-items-center rounded-xl border ${icon === n ? "border-primary bg-lavender text-lavender-foreground" : "hover:bg-surface-2"}`}>
                    <PathIcon name={n} className="size-5" />
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={path?.published ?? true} className="size-4 accent-[var(--primary)]" /> Published (visible to users)</label>
            <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
              {path ? (
                <ConfirmButton title={`Delete ${path.name}?`} description="This removes the template, all its topics and every user's progress on it."
                  onConfirm={async () => { const r = await deleteTemplatePath(path.id); if (r.ok) { toast.success("Deleted"); router.replace("/admin/roadmaps"); } else toast.error(r.error); }}
                  trigger={<Button type="button" variant="ghost" className="text-danger"><Trash2 /> Delete path</Button>} />
              ) : <span />}
              <Button type="submit" loading={pending}>Save career path</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {path && (
        <Card>
          <CardHeader className="flex-row items-center justify-between"><CardTitle>Roadmap topics ({topics.length})</CardTitle><Button size="sm" onClick={() => setTopic(null)}><Plus /> Add topic</Button></CardHeader>
          <CardContent className="space-y-6">
            {PHASES.map((ph) => {
              const list = topics.filter((t) => t.phase === ph.n);
              return (
                <div key={ph.n}>
                  <p className="mb-2 text-sm font-semibold">Phase {ph.n}: {ph.name}</p>
                  {list.length ? (
                    <ul className="divide-y rounded-xl border">
                      {list.map((t) => (
                        <li key={t.id} className="flex items-start gap-3 p-3">
                          <div className="min-w-0 flex-1"><p className="text-sm font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{t.description} · {Number(t.estimated_hours)} h · {(plans[t.id] ?? []).length}-day plan</p></div>
                          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${t.title}`} onClick={() => setTopic(t)}><Pencil /></Button>
                          <ConfirmButton title="Delete this topic?" description="Users' progress on this topic will be removed."
                            onConfirm={async () => { const r = await deleteTopic(path.id, t.id); if (r.ok) toast.success("Topic deleted"); else toast.error(r.error); }}
                            trigger={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${t.title}`}><Trash2 /></Button>} />
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-muted-foreground">No topics.</p>}
                </div>
              );
            })}
          </CardContent>
          <Dialog open={topic !== undefined} onOpenChange={(o) => !o && setTopic(undefined)}>
            <DialogContent title={topic ? "Edit topic" : "Add topic"}>
              <form key={topic?.id ?? "new"} className="space-y-4" noValidate onSubmit={(e) => {
                e.preventDefault(); const f = new FormData(e.currentTarget);
                startTopic(async () => {
                  const r = await saveTopic(path.id, topic?.id ?? null, { phase: Number(f.get("phase")), title: String(f.get("title")), description: String(f.get("description")), estimatedHours: Number(f.get("hours")) }, String(f.get("plan") ?? ""));
                  if (r.ok) { toast.success("Topic saved"); setTopic(undefined); } else toast.error(r.error);
                });
              }}>
                <Field label="Phase" htmlFor="tp-phase"><Select id="tp-phase" name="phase" defaultValue={topic?.phase ?? 1}>{PHASES.map((p) => <option key={p.n} value={p.n}>{p.n}. {p.name}</option>)}</Select></Field>
                <Field label="Title" htmlFor="tp-title"><Input id="tp-title" name="title" defaultValue={topic?.title} maxLength={160} /></Field>
                <Field label="Description" htmlFor="tp-desc"><Textarea id="tp-desc" name="description" defaultValue={topic?.description} rows={3} maxLength={1000} /></Field>
                <Field label="Estimated hours" htmlFor="tp-hours"><Input id="tp-hours" name="hours" type="number" min={0} max={500} step={0.5} defaultValue={topic?.estimated_hours ?? 4} /></Field>
                <Field label="Day-by-day plan (one day per line)" htmlFor="tp-plan" hint="Line 1 = Day 1. Changing the plan resets users' ticks for this topic.">
                  <Textarea id="tp-plan" name="plan" rows={5} defaultValue={(topic ? plans[topic.id] ?? [] : []).join("\n")} />
                </Field>
                <div className="flex justify-end"><Button type="submit" loading={topicPending}>Save topic</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        </Card>
      )}
    </div>
  );
}
