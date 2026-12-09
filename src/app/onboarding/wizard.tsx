"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { PathIcon } from "@/components/brand/path-icon";
import { CAREER_STATUS_LABELS, EXPERIENCE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { completeOnboarding, type OnboardingInput } from "./actions";

type PathOption = { id: string; name: string; summary: string; icon: string; tools: string[] };

const STEPS = ["About you", "Career direction", "Learning plan", "Your goals"] as const;

export function OnboardingWizard({ initialName, paths }: { initialName: string; paths: PathOption[] }) {
  const [step, setStep] = useState(0);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [v, setV] = useState<OnboardingInput>({
    fullName: initialName,
    careerStatus: "",
    careerPathId: "",
    customDomain: "",
    experienceLevel: "beginner",
    targetRole: "",
    dailyHours: 1,
    skills: [],
    careerGoals: "",
    reminderTime: "09:00",
  });
  const set = <K extends keyof OnboardingInput>(k: K, val: OnboardingInput[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const selectedPath = paths.find((p) => p.id === v.careerPathId);
  const skillSuggestions = useMemo(() => selectedPath?.tools.map((t) => t.split(/[ (/]/)[0]!).filter(Boolean) ?? [], [selectedPath]);

  function validateStep(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!v.fullName.trim()) e.fullName = "Tell us your name";
      if (!v.careerStatus) e.careerStatus = "Choose the option closest to you";
    }
    if (s === 1) {
      if (!v.careerPathId) e.careerPathId = "Choose a career domain or create your own";
      if (v.careerPathId === "custom" && v.customDomain.trim().length < 2) e.customDomain = "Name your custom career domain";
      if (v.targetRole.trim().length < 2) e.targetRole = "Add the role you are aiming for";
    }
    if (s === 2) {
      if (!(v.dailyHours >= 0.5 && v.dailyHours <= 16)) e.dailyHours = "Choose between 30 minutes and 16 hours";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function finish() {
    if (![0, 1, 2].every(validateStep)) return;
    start(async () => {
      const res = await completeOnboarding(v);
      if (res && !res.ok) {
        toast.error(res.error);
        if (res.fieldErrors) {
          setErrors(Object.fromEntries(Object.entries(res.fieldErrors).map(([k, m]) => [k, m?.[0]])));
        }
      }
    });
  }

  return (
    <div className="animate-fade-up">
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-3 py-1 text-sm font-medium text-lavender-foreground">
          <Sparkles className="size-4" aria-hidden /> Step {step + 1} of {STEPS.length}
        </p>
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Let&apos;s personalise your comeback</h1>
        <p className="mt-2 text-muted-foreground">Two minutes now saves hours of wondering what to learn next.</p>
      </div>

      <ol className="mx-auto mt-8 flex max-w-xl items-center gap-2" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-2">
            <div className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-lavender")} />
            <span className={cn("hidden text-xs sm:block", i === step ? "font-medium text-foreground" : "text-muted-foreground")}>
              {label}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-8 rounded-3xl border bg-surface p-5 shadow-card sm:p-8">
        {step === 0 && (
          <div className="space-y-6">
            <Field label="What should we call you?" htmlFor="fullName" error={errors.fullName}>
              <Input id="fullName" value={v.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" maxLength={100} aria-invalid={!!errors.fullName} />
            </Field>
            <fieldset>
              <legend className="text-sm font-medium">Where are you in your career right now?</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {Object.entries(CAREER_STATUS_LABELS).map(([key, label]) => (
                  <label
                    key={key}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                      v.careerStatus === key ? "border-primary bg-lavender text-lavender-foreground" : "hover:bg-surface-2",
                    )}
                  >
                    <input type="radio" name="careerStatus" value={key} checked={v.careerStatus === key} onChange={() => set("careerStatus", key)} className="sr-only" />
                    <span className={cn("grid size-5 place-items-center rounded-full border", v.careerStatus === key ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                      {v.careerStatus === key && <Check className="size-3" aria-hidden />}
                    </span>
                    {label}
                  </label>
                ))}
              </div>
              {errors.careerStatus && <p role="alert" className="mt-2 text-sm text-danger">{errors.careerStatus}</p>}
              {v.careerStatus === "career_break" && (
                <p className="mt-4 rounded-2xl bg-peach p-4 text-sm text-peach-foreground">
                  Welcome back. Your career break is a chapter, not your entire story. We&apos;ll keep daily steps small and steady.
                </p>
              )}
            </fieldset>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <fieldset>
              <legend className="text-sm font-medium">Choose your career domain</legend>
              <div className="mt-3 grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {paths.map((p) => (
                  <label
                    key={p.id}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-2xl border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                      v.careerPathId === p.id ? "border-primary bg-lavender" : "hover:bg-surface-2",
                    )}
                  >
                    <input type="radio" name="careerPathId" value={p.id} checked={v.careerPathId === p.id} onChange={() => { set("careerPathId", p.id); if (!v.targetRole) set("targetRole", p.name); }} className="sr-only" />
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-primary"><PathIcon name={p.icon} className="size-5" /></span>
                    <span>
                      <span className="block text-sm font-semibold">{p.name}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{p.summary}</span>
                    </span>
                  </label>
                ))}
                <label
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-2xl border border-dashed p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                    v.careerPathId === "custom" ? "border-primary bg-lavender" : "hover:bg-surface-2",
                  )}
                >
                  <input type="radio" name="careerPathId" value="custom" checked={v.careerPathId === "custom"} onChange={() => set("careerPathId", "custom")} className="sr-only" />
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-primary"><Compass className="size-5" aria-hidden /></span>
                  <span>
                    <span className="block text-sm font-semibold">Something else</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">Create your own custom career path</span>
                  </span>
                </label>
              </div>
              {errors.careerPathId && <p role="alert" className="mt-2 text-sm text-danger">{errors.careerPathId}</p>}
            </fieldset>
            {v.careerPathId === "custom" && (
              <Field label="Name your career domain" htmlFor="customDomain" error={errors.customDomain} hint="For example: Product Manager, Technical Writer, QA Engineer">
                <Input id="customDomain" value={v.customDomain} onChange={(e) => set("customDomain", e.target.value)} maxLength={80} aria-invalid={!!errors.customDomain} />
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Experience level in this field" htmlFor="experienceLevel">
                <Select id="experienceLevel" value={v.experienceLevel} onChange={(e) => set("experienceLevel", e.target.value)}>
                  {Object.entries(EXPERIENCE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </Select>
              </Field>
              <Field label="Target role" htmlFor="targetRole" error={errors.targetRole}>
                <Input id="targetRole" value={v.targetRole} onChange={(e) => set("targetRole", e.target.value)} placeholder="e.g. Junior Data Analyst" maxLength={100} aria-invalid={!!errors.targetRole} />
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <Field label="How much time can you learn each day?" htmlFor="dailyHours" error={errors.dailyHours} hint="Be realistic. Consistency matters more than intensity.">
              <div className="flex items-center gap-4">
                <input
                  id="dailyHours"
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={v.dailyHours}
                  onChange={(e) => set("dailyHours", Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer accent-[var(--primary)]"
                  aria-valuetext={`${v.dailyHours} hours`}
                />
                <span className="w-20 rounded-xl bg-lavender px-3 py-2 text-center text-sm font-semibold text-lavender-foreground tabular-nums">
                  {v.dailyHours} h
                </span>
              </div>
            </Field>
            <Field label="Skills you want to develop" htmlFor="skills">
              <TagInput id="skills" value={v.skills} onChange={(s) => set("skills", s)} placeholder="e.g. SQL, Power BI, Python" suggestions={skillSuggestions} />
            </Field>
            <Field label="Preferred daily reminder time" htmlFor="reminderTime" hint="Optional. Used for in-app and browser reminders you can enable later.">
              <Input id="reminderTime" type="time" value={v.reminderTime} onChange={(e) => set("reminderTime", e.target.value)} className="max-w-40" />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <Field label="What would make this comeback a success for you?" htmlFor="careerGoals" hint="Optional, private to you. For example: land a junior analyst role within six months.">
              <Textarea id="careerGoals" value={v.careerGoals} onChange={(e) => set("careerGoals", e.target.value)} maxLength={1000} rows={5} />
            </Field>
            <div className="rounded-2xl bg-surface-2 p-5 text-sm">
              <p className="font-semibold">Your plan</p>
              <ul className="mt-3 space-y-1.5 text-muted-foreground">
                <li><span className="text-foreground">{v.fullName || "You"}</span> · {CAREER_STATUS_LABELS[v.careerStatus as keyof typeof CAREER_STATUS_LABELS] ?? "—"}</li>
                <li>Path: <span className="text-foreground">{v.careerPathId === "custom" ? v.customDomain : selectedPath?.name ?? "—"}</span> → {v.targetRole || "—"}</li>
                <li>{v.dailyHours} hour{v.dailyHours === 1 ? "" : "s"} a day{v.reminderTime ? `, reminder at ${v.reminderTime}` : ""}</li>
                {v.skills.length > 0 && <li>Skills: {v.skills.join(", ")}</li>}
              </ul>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t pt-6">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || pending}>
            <ArrowLeft /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={next}>Continue <ArrowRight /></Button>
          ) : (
            <Button onClick={finish} loading={pending}>Create my dashboard <Sparkles /></Button>
          )}
        </div>
      </div>
    </div>
  );
}
