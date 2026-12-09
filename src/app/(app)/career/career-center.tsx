"use client";

import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BellRing, Briefcase, Check, ExternalLink, FileText, FolderKanban, Gauge, MessagesSquare, MoreHorizontal,
  Pencil, Plus, Trash2, TrendingUp, UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress, ProgressRing } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmButton } from "@/components/ui/confirm";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { APPLICATION_STATUS_LABELS, PROJECT_STATUS_LABELS } from "@/lib/constants";
import { CHECKLISTS, type ReadinessSection } from "@/lib/readiness";
import { formatMedium } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ApplicationStatus, JobApplication, PortfolioProject, SkillAssessment } from "@/lib/types";
import {
  deleteApplication, deleteProject, deleteSkill, saveApplication, saveProject, saveSkill, setApplicationStatus, setChecklistItem,
} from "./actions";


type Props = {
  tab: string;
  today: string;
  done: string[];
  projects: PortfolioProject[];
  skills: SkillAssessment[];
  applications: JobApplication[];
  score: { score: number; parts: Record<string, number> };
  suggestedSkills: string[];
};

const TABS = [
  { key: "overview", label: "Overview", icon: Gauge },
  { key: "resume", label: "Resume", icon: FileText },
  { key: "portfolio", label: "Portfolio", icon: FolderKanban },
  { key: "interview", label: "Interview", icon: MessagesSquare },
  { key: "skills", label: "Skills gap", icon: TrendingUp },
  { key: "linkedin", label: "LinkedIn", icon: UserRound },
  { key: "applications", label: "Applications", icon: Briefcase },
] as const;

const APP_TONE: Record<ApplicationStatus, "neutral" | "lavender" | "peach" | "success" | "danger" | "warning"> = {
  applied: "lavender", assessment: "peach", interview: "warning", selected: "success", rejected: "danger", on_hold: "neutral",
};

export function CareerCenter(props: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState(TABS.some((t) => t.key === props.tab) ? props.tab : "overview");
  return (
    <Tabs value={tab} onValueChange={(v) => { setTab(v); router.replace(`${pathname}?tab=${v}`, { scroll: false }); }}>
      <TabsList aria-label="Career readiness sections" className="w-full justify-start sm:w-auto">
        {TABS.map(({ key, label, icon: Icon }) => (
          <TabsTrigger key={key} value={key}><Icon aria-hidden /> {label}</TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview"><Overview {...props} onOpen={setTab} /></TabsContent>
      <TabsContent value="resume"><Checklist section="resume" done={props.done} /></TabsContent>
      <TabsContent value="portfolio">
        <div className="space-y-6"><Checklist section="portfolio" done={props.done} /><Projects projects={props.projects} /></div>
      </TabsContent>
      <TabsContent value="interview"><Checklist section="interview" done={props.done} /></TabsContent>
      <TabsContent value="skills"><Skills skills={props.skills} suggested={props.suggestedSkills} /></TabsContent>
      <TabsContent value="linkedin"><Checklist section="linkedin" done={props.done} /></TabsContent>
      <TabsContent value="applications"><Applications applications={props.applications} today={props.today} /></TabsContent>
    </Tabs>
  );
}

function Overview({ score, done, applications, projects, onOpen }: Props & { onOpen: (t: string) => void }) {
  const labels: Record<string, string> = { resume: "Resume", portfolio: "Portfolio & projects", linkedin: "LinkedIn", interview: "Interview prep", skills: "Skills gap", applications: "Applications" };
  const weakest = Object.entries(score.parts).sort((a, b) => a[1] - b[1])[0];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <Card>
        <CardHeader><CardTitle>Career readiness score</CardTitle><CardDescription>The average of six areas employers look at.</CardDescription></CardHeader>
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <ProgressRing value={score.score} size={160} stroke={14} label="Career readiness score" sublabel="ready" />
          {weakest && (
            <div className="w-full rounded-2xl bg-peach p-4 text-left text-sm text-peach-foreground">
              <p className="font-semibold">Best next focus: {labels[weakest[0]]}</p>
              <p className="mt-0.5">Small improvements here will lift your score the most.</p>
              <Button size="sm" variant="outline" className="mt-3 bg-surface" onClick={() => onOpen(weakest[0])}>Open {labels[weakest[0]]}</Button>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Progress by area</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-4">
            {Object.entries(score.parts).map(([k, v]) => (
              <li key={k}>
                <button type="button" onClick={() => onOpen(k)} className="w-full text-left">
                  <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{labels[k]}</span><span className="tabular-nums text-muted-foreground">{v}%</span></div>
                  <Progress value={v} label={`${labels[k]} readiness`} tone={v >= 80 ? "success" : "primary"} />
                </button>
              </li>
            ))}
          </ul>
          <dl className="mt-6 grid grid-cols-3 gap-3 border-t pt-5 text-center">
            <div><dt className="text-xs text-muted-foreground">Checklist items</dt><dd className="font-display text-xl font-bold">{done.length}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Projects</dt><dd className="font-display text-xl font-bold">{projects.length}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Applications</dt><dd className="font-display text-xl font-bold">{applications.length}</dd></div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

function Checklist({ section, done }: { section: ReadinessSection; done: string[] }) {
  const list = CHECKLISTS[section];
  const [state, setState] = useOptimistic(new Set(done), (s: Set<string>, a: { key: string; v: boolean }) => {
    const n = new Set(s);
    if (a.v) n.add(a.key); else n.delete(a.key);
    return n;
  });
  const [, start] = useTransition();
  const count = list.items.filter((i) => state.has(i.key)).length;
  const pct = Math.round((count / list.items.length) * 100);
  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-4">
          <div><CardTitle>{list.title}</CardTitle><CardDescription>{list.description}</CardDescription></div>
          <Badge tone={pct === 100 ? "success" : "lavender"}>{count}/{list.items.length}</Badge>
        </div>
        <Progress value={pct} label={`${list.title} progress`} tone={pct === 100 ? "success" : "primary"} />
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {list.items.map((item) => {
            const checked = state.has(item.key);
            return (
              <li key={item.key}>
                <label className="flex cursor-pointer items-start gap-3 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const v = e.target.checked;
                      start(async () => {
                        setState({ key: item.key, v });
                        const r = await setChecklistItem(item.key, v);
                        if (!r.ok) toast.error(r.error);
                      });
                    }}
                    className="peer sr-only"
                  />
                  <span aria-hidden className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-ring", checked ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                    {checked && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className={cn(checked && "text-muted-foreground line-through")}>{item.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function Projects({ projects }: { projects: PortfolioProject[] }) {
  const [editing, setEditing] = useState<PortfolioProject | null>(null);
  const [open, setOpenRaw] = useState(false);
  const [seq, setSeq] = useState(0);
  const setOpen = (o: boolean) => { if (o) setSeq((n) => n + 1); setOpenRaw(o); };
  const [deleting, setDeleting] = useState<PortfolioProject | null>(null);
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <div><CardTitle>Project Tracker</CardTitle><CardDescription>Projects you are building for your portfolio.</CardDescription></div>
        <Button size="sm" onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Add project</Button>
      </CardHeader>
      <CardContent>
        {projects.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {projects.map((p) => (
              <li key={p.id} className="rounded-2xl border p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="break-words font-semibold">{p.title}</p>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onSelect={() => { setEditing(p); setOpen(true); }}><Pencil /> Edit</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDeleting(p)} className="text-danger [&_svg]:!text-danger"><Trash2 /> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <Badge tone={p.status === "completed" ? "success" : p.status === "in_progress" ? "lavender" : "neutral"} className="mt-1">{PROJECT_STATUS_LABELS[p.status]}</Badge>
                {p.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.description}</p>}
                {p.skills.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.skills.map((s) => <Badge key={s} tone="peach">{s}</Badge>)}</div>}
                <div className="mt-3 flex gap-3 text-sm">
                  {p.repo_url && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={p.repo_url} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink className="size-3.5" aria-hidden /> Code</a>}
                  {p.live_url && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={p.live_url} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink className="size-3.5" aria-hidden /> Live demo</a>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={FolderKanban} title="No projects yet" description="One finished project teaches more than ten half-watched courses. Add the first one you are working on." />
        )}
      </CardContent>
      <ProjectDialog key={`${editing?.id ?? "new"}-${seq}`} project={editing} open={open} onOpenChange={setOpen} />
      <ConfirmButton open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title="Delete this project?" description="This cannot be undone."
        onConfirm={async () => { if (!deleting) return; const r = await deleteProject(deleting.id); if (r.ok) toast.success("Project deleted"); else toast.error(r.error); }} />
    </Card>
  );
}

function ProjectDialog({ project, open, onOpenChange }: { project: PortfolioProject | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [skills, setSkills] = useState<string[]>(project?.skills ?? []);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={project ? "Edit project" : "Add a project"}>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await saveProject(project?.id ?? null, {
                title: String(f.get("title") ?? ""), description: String(f.get("description") ?? ""), skills,
                repoUrl: String(f.get("repoUrl") ?? ""), liveUrl: String(f.get("liveUrl") ?? ""), status: String(f.get("status")) as PortfolioProject["status"],
              });
              if (r.ok) { toast.success(r.message ?? "Saved"); onOpenChange(false); setErrors({}); }
              else { setErrors(r.fieldErrors ?? {}); toast.error(r.error); }
            });
          }}
        >
          <Field label="Project title" htmlFor="p-title" error={errors.title?.[0]}><Input id="p-title" name="title" maxLength={120} defaultValue={project?.title} required /></Field>
          <Field label="Description" htmlFor="p-desc"><Textarea id="p-desc" name="description" maxLength={2000} rows={3} defaultValue={project?.description} placeholder="Problem, approach, result" /></Field>
          <Field label="Status" htmlFor="p-status">
            <Select id="p-status" name="status" defaultValue={project?.status ?? "idea"}>{Object.entries(PROJECT_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
          </Field>
          <Field label="Skills used" htmlFor="p-skills"><TagInput id="p-skills" value={skills} onChange={setSkills} max={20} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code / repository link" htmlFor="p-repo" error={errors.repoUrl?.[0]}><Input id="p-repo" name="repoUrl" type="url" defaultValue={project?.repo_url} placeholder="https://" /></Field>
            <Field label="Live demo link" htmlFor="p-live" error={errors.liveUrl?.[0]}><Input id="p-live" name="liveUrl" type="url" defaultValue={project?.live_url} placeholder="https://" /></Field>
          </div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={pending}>Save project</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const LEVELS = ["1 · Aware", "2 · Beginner", "3 · Working knowledge", "4 · Confident", "5 · Expert"];

function Skills({ skills, suggested }: { skills: SkillAssessment[]; suggested: string[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [name, setName] = useState("");
  const missing = suggested.filter((s) => !skills.some((k) => k.skill.toLowerCase() === s.toLowerCase())).slice(0, 8);
  const save = (id: string | null, skill: string, currentLevel: number, targetLevel: number) =>
    start(async () => {
      const r = await saveSkill(id, { skill, currentLevel, targetLevel });
      if (r.ok) { if (!id) { setName(""); toast.success("Skill added"); } setError(undefined); }
      else { setError(r.error); toast.error(r.error); }
    });
  return (
    <Card>
      <CardHeader><CardTitle>Skills Gap Assessment</CardTitle><CardDescription>Rate where you are today and where you need to be. Focus your learning on the biggest gaps.</CardDescription></CardHeader>
      <CardContent className="space-y-5">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); save(null, name, 1, 4); }}>
          <label htmlFor="new-skill" className="sr-only">Skill name</label>
          <Input id="new-skill" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Add a skill, e.g. SQL" />
          <Button type="submit" loading={pending} disabled={!name.trim()}><Plus /> Add skill</Button>
        </form>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {missing.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">Suggested for your path:
            {missing.map((s) => <button key={s} type="button" onClick={() => save(null, s, 1, 4)} className="rounded-full border px-2.5 py-1 hover:border-primary hover:text-primary">+ {s}</button>)}
          </div>
        )}
        {skills.length ? (
          <ul className="space-y-3">
            {[...skills].sort((a, b) => (b.target_level - b.current_level) - (a.target_level - a.current_level)).map((s) => {
              const gap = Math.max(0, s.target_level - s.current_level);
              return (
                <li key={s.id} className="rounded-2xl border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><p className="break-words font-medium">{s.skill}</p>{gap === 0 ? <Badge tone="success">On target</Badge> : <Badge tone={gap >= 3 ? "pink" : "peach"}>Gap {gap}</Badge>}</div>
                      <div className="mt-2 flex h-2 gap-1" aria-hidden>
                        {[1, 2, 3, 4, 5].map((n) => <span key={n} className={cn("flex-1 rounded-full", n <= s.current_level ? "bg-primary" : n <= s.target_level ? "bg-peach-strong/60" : "bg-lavender")} />)}
                      </div>
                    </div>
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:w-[26rem]">
                      <div>
                        <label htmlFor={`cur-${s.id}`} className="text-xs text-muted-foreground">Current</label>
                        <Select id={`cur-${s.id}`} defaultValue={s.current_level} className="h-9 text-sm" onChange={(e) => save(s.id, s.skill, Number(e.target.value), s.target_level)}>
                          {LEVELS.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
                        </Select>
                      </div>
                      <div>
                        <label htmlFor={`tgt-${s.id}`} className="text-xs text-muted-foreground">Target</label>
                        <Select id={`tgt-${s.id}`} defaultValue={s.target_level} className="h-9 text-sm" onChange={(e) => save(s.id, s.skill, s.current_level, Number(e.target.value))}>
                          {LEVELS.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <ConfirmButton title={`Remove ${s.skill}?`} description="This removes the skill from your assessment." confirmLabel="Remove"
                          onConfirm={async () => { const r = await deleteSkill(s.id); if (!r.ok) toast.error(r.error); }}
                          trigger={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${s.skill}`}><Trash2 /></Button>} />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={TrendingUp} title="No skills assessed yet" description="Add the skills your target role needs and rate yourself honestly. There is no wrong answer." />
        )}
      </CardContent>
    </Card>
  );
}

function Applications({ applications, today }: { applications: JobApplication[]; today: string }) {
  const [editing, setEditing] = useState<JobApplication | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<JobApplication | null>(null);
  const [filter, setFilter] = useState<ApplicationStatus | "all">("all");
  const [, start] = useTransition();
  const counts = Object.fromEntries(Object.keys(APPLICATION_STATUS_LABELS).map((k) => [k, applications.filter((a) => a.status === k).length]));
  const followUps = applications.filter((a) => a.follow_up_on && a.follow_up_on <= today && !["selected", "rejected"].includes(a.status));
  const shown = applications.filter((a) => filter === "all" || a.status === filter);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {(Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]).map((k) => (
          <button key={k} type="button" onClick={() => setFilter(filter === k ? "all" : k)} aria-pressed={filter === k}
            className={cn("rounded-2xl border bg-surface p-3 text-left transition-colors", filter === k && "border-primary ring-1 ring-primary")}>
            <p className="text-xs text-muted-foreground">{APPLICATION_STATUS_LABELS[k]}</p>
            <p className="font-display text-xl font-bold tabular-nums">{counts[k]}</p>
          </button>
        ))}
      </div>
      {followUps.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl bg-warning-soft p-4 text-sm text-warning" role="status">
          <BellRing className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>Follow-up due for {followUps.map((a) => a.company).join(", ")}. A short, polite message keeps you memorable.</p>
        </div>
      )}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <div><CardTitle>Job Application Tracker</CardTitle><CardDescription>{filter === "all" ? `${applications.length} applications` : `Showing ${APPLICATION_STATUS_LABELS[filter]}`}</CardDescription></div>
          <Button size="sm" onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Add application</Button>
        </CardHeader>
        <CardContent>
          {shown.length ? (
            <ul className="space-y-2.5">
              {shown.map((a) => (
                <li key={a.id} className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center" data-testid="application-row">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{a.job_title} <span className="font-normal text-muted-foreground">at {a.company}</span></p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Applied {formatMedium(a.applied_on)}
                      {a.follow_up_on && <> · Follow up {formatMedium(a.follow_up_on)}{a.follow_up_on <= today && !["selected", "rejected"].includes(a.status) && <span className="font-medium text-warning"> (due)</span>}</>}
                    </p>
                    {a.notes && <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{a.notes}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <label className="sr-only" htmlFor={`st-${a.id}`}>Status for {a.company}</label>
                    <Select id={`st-${a.id}`} defaultValue={a.status} className="h-9 w-36 text-sm"
                      onChange={(e) => { const v = e.target.value; start(async () => { const r = await setApplicationStatus(a.id, v); if (!r.ok) toast.error(r.error); else toast.success(v === "selected" ? "Congratulations! Your comeback is real." : "Status updated"); }); }}>
                      {Object.entries(APPLICATION_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </Select>
                    <Badge tone={APP_TONE[a.status]} className="hidden md:inline-flex">{APPLICATION_STATUS_LABELS[a.status]}</Badge>
                    {a.job_url && <a href={a.job_url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-lg p-2 text-muted-foreground hover:bg-surface-2" aria-label={`Open job posting for ${a.company}`}><ExternalLink className="size-4" /></a>}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Actions for ${a.company}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => { setEditing(a); setOpen(true); }}><Pencil /> Edit</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setDeleting(a)} className="text-danger [&_svg]:!text-danger"><Trash2 /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Briefcase} title={filter === "all" ? "No applications yet" : "Nothing in this stage"} description="Every application is practice for the one that says yes. Track them here so nothing slips." />
          )}
        </CardContent>
      </Card>
      <ApplicationDialog key={editing?.id ?? "new"} app={editing} today={today} open={open} onOpenChange={setOpen} />
      <ConfirmButton open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title="Delete this application?" description="This cannot be undone."
        onConfirm={async () => { if (!deleting) return; const r = await deleteApplication(deleting.id); if (r.ok) toast.success("Application deleted"); else toast.error(r.error); }} />
    </div>
  );
}

function ApplicationDialog({ app, today, open, onOpenChange }: { app: JobApplication | null; today: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={app ? "Edit application" : "Add an application"}>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await saveApplication(app?.id ?? null, {
                company: String(f.get("company") ?? ""), jobTitle: String(f.get("jobTitle") ?? ""), jobUrl: String(f.get("jobUrl") ?? ""),
                appliedOn: String(f.get("appliedOn") ?? ""), status: String(f.get("status")) as ApplicationStatus,
                followUpOn: String(f.get("followUpOn") ?? ""), notes: String(f.get("notes") ?? ""),
              });
              if (r.ok) { toast.success(r.message ?? "Saved"); onOpenChange(false); setErrors({}); }
              else { setErrors(r.fieldErrors ?? {}); toast.error(r.error); }
            });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Company" htmlFor="a-company" error={errors.company?.[0]}><Input id="a-company" name="company" maxLength={120} defaultValue={app?.company} required /></Field>
            <Field label="Job title" htmlFor="a-title" error={errors.jobTitle?.[0]}><Input id="a-title" name="jobTitle" maxLength={120} defaultValue={app?.job_title} required /></Field>
          </div>
          <Field label="Job posting link" htmlFor="a-url" error={errors.jobUrl?.[0]}><Input id="a-url" name="jobUrl" type="url" maxLength={500} defaultValue={app?.job_url} placeholder="https://" /></Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Applied on" htmlFor="a-date" error={errors.appliedOn?.[0]}><Input id="a-date" name="appliedOn" type="date" defaultValue={app?.applied_on ?? today} required /></Field>
            <Field label="Follow-up date" htmlFor="a-follow" error={errors.followUpOn?.[0]}><Input id="a-follow" name="followUpOn" type="date" defaultValue={app?.follow_up_on ?? ""} /></Field>
            <Field label="Status" htmlFor="a-status" className="col-span-2 sm:col-span-1">
              <Select id="a-status" name="status" defaultValue={app?.status ?? "applied"}>{Object.entries(APPLICATION_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            </Field>
          </div>
          <Field label="Interview notes" htmlFor="a-notes"><Textarea id="a-notes" name="notes" maxLength={4000} rows={4} defaultValue={app?.notes} placeholder="Contacts, questions asked, what went well, what to improve" /></Field>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={pending}>Save application</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
