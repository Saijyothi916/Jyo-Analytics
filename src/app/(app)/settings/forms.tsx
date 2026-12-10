"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { Download, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { NotificationToggle } from "@/components/motivation/notification-toggle";
import { CAREER_STATUS_LABELS, EXPERIENCE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { changePassword, updatePreferences, updateProfile } from "./actions";
import { PasswordInput } from "@/app/(auth)/auth-form-bits";

export function SettingsForms({ profile, email }: { profile: Profile; email: string }) {
  const [skills, setSkills] = useState(profile.skills);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [savingProfile, startProfile] = useTransition();
  const [savingPrefs, startPrefs] = useTransition();
  const [savingPw, startPw] = useTransition();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration guard for theme
  useEffect(() => setMounted(true), []);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Profile</CardTitle><CardDescription>Signed in as {email}</CardDescription></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                startProfile(async () => {
                  const r = await updateProfile({
                    fullName: String(f.get("fullName") ?? ""),
                    careerStatus: String(f.get("careerStatus")) as Profile["career_status"] & string,
                    experienceLevel: String(f.get("experienceLevel")) as Profile["experience_level"] & string,
                    targetRole: String(f.get("targetRole") ?? ""),
                    skills,
                    careerGoals: String(f.get("careerGoals") ?? ""),
                  });
                  if (r.ok) { toast.success(r.message ?? "Saved"); setErrors({}); } else { setErrors(r.fieldErrors ?? {}); toast.error(r.error); }
                });
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" htmlFor="fullName" error={errors.fullName?.[0]}><Input id="fullName" name="fullName" defaultValue={profile.full_name} maxLength={100} /></Field>
                <Field label="Career status" htmlFor="careerStatus">
                  <Select id="careerStatus" name="careerStatus" defaultValue={profile.career_status ?? "career_break"}>{Object.entries(CAREER_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
                </Field>
                <Field label="Experience level" htmlFor="experienceLevel">
                  <Select id="experienceLevel" name="experienceLevel" defaultValue={profile.experience_level ?? "beginner"}>{Object.entries(EXPERIENCE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
                </Field>
                <Field label="Target role" htmlFor="targetRole" error={errors.targetRole?.[0]}><Input id="targetRole" name="targetRole" defaultValue={profile.target_role ?? ""} maxLength={100} /></Field>
              </div>
              <div className="rounded-xl bg-surface-2 p-3 text-sm">
                Career domain: <span className="font-medium">{profile.career_domain ?? "Not set"}</span>. <Link prefetch={false} href="/roadmaps" className="font-medium text-primary hover:underline">Change it by activating another roadmap</Link>.
              </div>
              <Field label="Skills you want to develop" htmlFor="skills"><TagInput id="skills" value={skills} onChange={setSkills} /></Field>
              <Field label="Career goals" htmlFor="careerGoals"><Textarea id="careerGoals" name="careerGoals" defaultValue={profile.career_goals} maxLength={1000} rows={3} /></Field>
              <div className="flex justify-end"><Button type="submit" loading={savingProfile}>Save profile</Button></div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Learning preferences</CardTitle><CardDescription>Used for your daily targets and reminders.</CardDescription></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                startPrefs(async () => {
                  const r = await updatePreferences({
                    dailyTaskTarget: Number(f.get("dailyTaskTarget")),
                    dailyHours: Number(f.get("dailyHours")),
                    reminderTime: String(f.get("reminderTime") ?? ""),
                    notificationsEnabled: profile.notifications_enabled,
                  });
                  if (r.ok) toast.success(r.message ?? "Saved"); else toast.error(r.error);
                });
              }}
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Daily task target" htmlFor="dailyTaskTarget"><Input id="dailyTaskTarget" name="dailyTaskTarget" type="number" min={1} max={30} defaultValue={profile.daily_task_target} /></Field>
                <Field label="Daily learning hours" htmlFor="dailyHours"><Input id="dailyHours" name="dailyHours" type="number" min={0.5} max={16} step={0.5} defaultValue={profile.daily_hours} /></Field>
                <Field label="Reminder time" htmlFor="reminderTime"><Input id="reminderTime" name="reminderTime" type="time" defaultValue={profile.reminder_time?.slice(0, 5) ?? ""} /></Field>
              </div>
              <div className="flex justify-end"><Button type="submit" loading={savingPrefs}>Save preferences</Button></div>
            </form>
            <div className="mt-5 border-t pt-5"><NotificationToggle enabled={profile.notifications_enabled} reminderTime={profile.reminder_time} /></div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
          <CardContent>
            <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
              {[
                { key: "light", label: "Light", icon: Sun },
                { key: "dark", label: "Dark", icon: Moon },
                { key: "system", label: "System", icon: Monitor },
              ].map(({ key, label, icon: Icon }) => (
                <button key={key} type="button" role="radio" aria-checked={mounted && theme === key} onClick={() => setTheme(key)}
                  className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-3 text-sm transition-colors", mounted && theme === key ? "border-primary bg-lavender text-lavender-foreground" : "hover:bg-surface-2")}>
                  <Icon className="size-5" aria-hidden /> {label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                startPw(async () => {
                  const r = await changePassword({ password: String(f.get("newPassword") ?? ""), confirm: String(f.get("confirmPassword") ?? "") });
                  if (r.ok) { toast.success(r.message ?? "Password changed"); form.reset(); } else toast.error(r.error);
                });
              }}
            >
              <Field label="New password" htmlFor="newPassword"><PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" /></Field>
              <Field label="Confirm new password" htmlFor="confirmPassword"><PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" /></Field>
              <Button type="submit" variant="outline" loading={savingPw} className="w-full">Update password</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Your data</CardTitle><CardDescription>Your tasks, goals and notes are private to your account.</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            <Button asChild variant="outline" className="w-full"><a href="/api/export" download><Download /> Download my data (JSON)</a></Button>
            <form action="/auth/signout" method="post"><Button type="submit" variant="ghost" className="w-full text-danger"><LogOut /> Sign out</Button></form>
          </CardContent>
        </Card>
        <p className="px-1 text-center font-display text-xs font-bold uppercase tracking-[0.16em] text-primary">Your One-Path Gateway to a Stronger Career · Created by Saijyothi</p>
      </div>
    </div>
  );
}
