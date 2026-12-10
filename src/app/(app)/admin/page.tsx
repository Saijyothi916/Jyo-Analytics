import type { Metadata } from "next";
import { CircleCheck, CircleX, Database, KeyRound, Server, ShieldCheck } from "lucide-react";
import { getAdminHealth } from "@/lib/data/admin";
import { getSiteUrl } from "@/lib/env";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverview() {
  const { stats: s, ok: dbOk, dbMs } = await getAdminHealth();

  const siteUrl = getSiteUrl();
  const siteUrlOk = siteUrl.startsWith("https://") && !/localhost|127\.0\.0\.1/.test(siteUrl);
  const siteUrlSource = process.env.NEXT_PUBLIC_SITE_URL ? "from NEXT_PUBLIC_SITE_URL" : "detected from Vercel automatically";

  const checks = [
    { icon: Database, label: "Database connection", ok: dbOk, detail: !dbOk ? "Query failed" : `Responded in ${dbMs} ms` },
    { icon: KeyRound, label: "Supabase URL & publishable key configured", ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)), detail: "Values are never displayed" },
    { icon: ShieldCheck, label: "No service-role key exposed to the browser", ok: !Object.keys(process.env).some((k) => k.startsWith("NEXT_PUBLIC_") && /SERVICE|SECRET/i.test(k)), detail: "Checked NEXT_PUBLIC_* variable names" },
    { icon: Server, label: "Site URL configured", ok: siteUrlOk, detail: siteUrlOk ? `${siteUrl} (${siteUrlSource})` : `${siteUrl} — set NEXT_PUBLIC_SITE_URL to the public address` },
    { icon: CircleCheck, label: "Motivation library complete (≥ 200 active quotes)", ok: (s.active_quotes ?? 0) >= 200, detail: `${s.active_quotes ?? 0} active quotes` },
  ];

  const groups: { title: string; items: [string, string][] }[] = [
    { title: "Users", items: [["users", "Total users"], ["onboarded_users", "Completed onboarding"], ["active_last_7_days", "Active in last 7 days"], ["admins", "Administrators"]] },
    { title: "Activity", items: [["tasks", "Tasks"], ["completed_tasks", "Completed tasks"], ["goals", "Goals"], ["applications", "Job applications"]] },
    { title: "Content", items: [["quotes", "Quotes"], ["career_templates", "Career templates"], ["custom_paths", "Custom paths"], ["roadmap_topics", "Roadmap topics"], ["ai_tools", "AI tools"], ["ai_prompts", "AI prompts"], ["resources", "Learning resources"]] },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Application health</CardTitle><CardDescription>Live checks run when this page loads.</CardDescription></CardHeader>
        <CardContent>
          <ul className="divide-y">
            {checks.map(({ icon: Icon, label, ok, detail }) => (
              <li key={label} className="flex items-center gap-3 py-3">
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1"><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted-foreground">{detail}</p></div>
                {ok ? <Badge tone="success"><CircleCheck /> OK</Badge> : <Badge tone="danger"><CircleX /> Attention</Badge>}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      {groups.map((g) => (
        <section key={g.title} aria-labelledby={`g-${g.title}`}>
          <h2 id={`g-${g.title}`} className="mb-3 text-lg font-semibold">{g.title}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {g.items.map(([k, label]) => (
              <div key={k} className="rounded-2xl border bg-surface p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{s[k] ?? "—"}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
