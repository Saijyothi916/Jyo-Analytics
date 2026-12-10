"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, Bot, Briefcase, Check, Copy, ExternalLink, FileText, IdCard, MessagesSquare, PlayCircle, Search, ShieldQuestion, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMedium } from "@/lib/dates";
import type { AiPrompt, AiTool, Availability } from "@/lib/types";
import { CAREER_GUIDES, type CareerGuide } from "@/content/career-guides";
import { CAREER_CHANNELS } from "@/content/youtube";

const AVAILABILITY: Record<Availability, { label: string; tone: "success" | "lavender" | "peach" | "neutral" }> = {
  free: { label: "Free", tone: "success" },
  freemium: { label: "Free plan + paid plans", tone: "lavender" },
  paid: { label: "Paid", tone: "peach" },
  unverified: { label: "Pricing not verified", tone: "neutral" },
};

function CopyButton({ text, label = "Copy prompt" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast.success("Prompt copied. Replace the [bracketed] parts with your details.");
          setTimeout(() => setCopied(false), 1800);
        } catch {
          toast.error("Could not copy automatically. Select the text and copy it manually.");
        }
      }}
    >
      {copied ? <Check /> : <Copy />} {copied ? "Copied" : label}
    </Button>
  );
}

const GUIDE_META: Record<CareerGuide["id"], { icon: typeof IdCard; category: string; promptsTitle: string }> = {
  interview: { icon: MessagesSquare, category: "Interview", promptsTitle: "Interview practice prompts" },
  linkedin: { icon: IdCard, category: "LinkedIn", promptsTitle: "LinkedIn prompts" },
  resume: { icon: FileText, category: "Resume", promptsTitle: "Resume prompts" },
};
const CAREER_CATEGORIES = new Set(Object.values(GUIDE_META).map((m) => m.category));

function PromptCard({ p, toolName }: { p: AiPrompt; toolName?: string }) {
  return (
    <article className="flex flex-col rounded-2xl border bg-surface p-4" data-testid="ai-prompt">
      <div className="flex items-start justify-between gap-3">
        <div><Badge tone="lavender">{p.category}</Badge>{p.role !== "All Roles" && <Badge tone="outline" className="ml-1.5">{p.role}</Badge>}<h3 className="mt-2 font-semibold">{p.title}</h3></div>
        <CopyButton text={p.prompt} label="Copy" />
      </div>
      <p className="mt-2 flex-1 whitespace-pre-wrap rounded-xl bg-surface-2 p-3 font-mono text-[13px] leading-relaxed text-muted-foreground">{p.prompt}</p>
      {toolName && <p className="mt-2 text-xs text-muted-foreground">Works well with {toolName}, or any general AI assistant.</p>}
    </article>
  );
}

export function AiHub({ tools, prompts, defaultRole }: { tools: AiTool[]; prompts: AiPrompt[]; defaultRole: string }) {
  const roles = useMemo(() => [...new Set(tools.flatMap((t) => t.roles).concat(prompts.map((p) => p.role)))].filter((r) => r !== "All Roles").sort(), [tools, prompts]);
  const providers = useMemo(() => [...new Set(tools.map((t) => t.provider))].sort(), [tools]);
  const categories = useMemo(() => [...new Set(tools.map((t) => t.category))].sort(), [tools]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState(roles.includes(defaultRole) ? defaultRole : "");
  const [provider, setProvider] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");

  const needle = q.trim().toLowerCase();
  const matches = (hay: string[]) => !needle || hay.join(" ").toLowerCase().includes(needle);
  const filteredTools = tools.filter(
    (t) =>
      (!role || t.roles.includes(role)) &&
      (!provider || t.provider === provider) &&
      (!category || t.category === category) &&
      (!availability || t.availability === availability) &&
      matches([t.name, t.provider, t.description, t.category, ...t.features, ...t.use_cases]),
  );
  const filteredPrompts = prompts.filter((p) => (!role || p.role === role || p.role === "All Roles") && matches([p.title, p.prompt, p.category, p.role]));
  const promptCategories = [...new Set(filteredPrompts.map((p) => p.role))];
  // Career tab: guides plus interview/LinkedIn/resume prompts for everyone and the chosen profession.
  const careerPrompts = prompts
    .filter((p) => CAREER_CATEGORIES.has(p.category) && (!role || p.role === role || p.role === "All Roles") && matches([p.title, p.prompt, p.category, p.role]))
    .sort((a, b) => Number(a.role === "All Roles") - Number(b.role === "All Roles") || a.sort_order - b.sort_order);
  const toolName = (id: string | null) => tools.find((t) => t.id === id)?.name;
  const clear = () => { setQ(""); setRole(""); setProvider(""); setCategory(""); setAvailability(""); };

  return (
    <div>
      <div className="mb-6 grid gap-2 rounded-2xl border bg-surface p-3 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1fr_1fr_1fr]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="ai-search" className="sr-only">Search tools and prompts</label>
          <Input id="ai-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools, use cases, prompts…" className="pl-10" type="search" />
        </div>
        <label className="sr-only" htmlFor="f-role">Profession</label>
        <Select id="f-role" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All professions</option>{roles.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
        <label className="sr-only" htmlFor="f-provider">Provider</label>
        <Select id="f-provider" value={provider} onChange={(e) => setProvider(e.target.value)}><option value="">All providers</option>{providers.map((p) => <option key={p}>{p}</option>)}</Select>
        <label className="sr-only" htmlFor="f-cat">Category</label>
        <Select id="f-cat" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</Select>
        <label className="sr-only" htmlFor="f-avail">Availability</label>
        <Select id="f-avail" value={availability} onChange={(e) => setAvailability(e.target.value)}><option value="">Any pricing</option>{Object.entries(AVAILABILITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
      </div>

      <Tabs defaultValue="tools">
        <TabsList>
          <TabsTrigger value="tools"><Bot aria-hidden /> Tools ({filteredTools.length})</TabsTrigger>
          <TabsTrigger value="prompts"><Wand2 aria-hidden /> Prompt library ({filteredPrompts.length})</TabsTrigger>
          <TabsTrigger value="career"><Briefcase aria-hidden /> Interview, resume &amp; LinkedIn</TabsTrigger>
        </TabsList>

        <TabsContent value="tools">
          {filteredTools.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredTools.map((t) => {
                const examples = prompts.filter((p) => p.tool_id === t.id || (role && p.role === role)).slice(0, 2);
                const a = AVAILABILITY[t.availability];
                return (
                  <article key={t.id} className="flex flex-col rounded-2xl border bg-surface p-5 shadow-card" data-testid="ai-tool">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-semibold">{t.name}</h2>
                        <p className="text-sm text-muted-foreground">{t.provider} · {t.category}</p>
                      </div>
                      <Button asChild variant="outline" size="sm"><a href={t.website} target="_blank" rel="noopener noreferrer">Official site <ExternalLink /></a></Button>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{t.description}</p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Features</p><ul className="mt-1.5 space-y-1 text-sm">{t.features.map((f) => <li key={f}>• {f}</li>)}</ul></div>
                      <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Use cases</p><ul className="mt-1.5 space-y-1 text-sm">{t.use_cases.map((f) => <li key={f}>• {f}</li>)}</ul></div>
                    </div>
                    <div className="mt-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Relevant roles</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">{t.roles.slice(0, 8).map((r) => <Badge key={r} tone={r === role ? "lavender" : "outline"}>{r}</Badge>)}{t.roles.length > 8 && <Badge tone="outline">+{t.roles.length - 8} more</Badge>}</div>
                    </div>
                    {examples.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Example prompts</p>
                        {examples.map((p) => (
                          <div key={p.id} className="rounded-xl bg-surface-2 p-3">
                            <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">{p.title}</p><CopyButton text={p.prompt} label="Copy" /></div>
                            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{p.prompt}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto pt-4">
                      <div className="rounded-xl border p-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={a.tone}>{a.label}</Badge>
                          {t.last_verified ? (
                            <span className="inline-flex items-center gap-1 text-xs text-success"><BadgeCheck className="size-3.5" aria-hidden /> Verified {formatMedium(t.last_verified)}</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><ShieldQuestion className="size-3.5" aria-hidden /> Not yet verified</span>
                          )}
                        </div>
                        {t.pricing_note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.pricing_note}</p>}
                        {t.pricing_url && <a href={t.pricing_url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">Official pricing page <ExternalLink className="size-3" aria-hidden /></a>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Search} title="No tools match those filters" description="Try a different search or clear the filters." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
          )}
        </TabsContent>

        <TabsContent value="prompts">
          {filteredPrompts.length ? (
            <div className="space-y-8">
              {promptCategories.map((r) => (
                <section key={r} aria-labelledby={`pr-${r}`}>
                  <h2 id={`pr-${r}`} className="mb-3 text-lg font-semibold">{r}</h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    {filteredPrompts.filter((p) => p.role === r).map((p) => (
                      <PromptCard key={p.id} p={p} toolName={toolName(p.tool_id)} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <EmptyState icon={Wand2} title="No prompts match" description="Try another search term or profession." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
          )}
          <p className="mt-6 text-xs text-muted-foreground">Tip: never paste confidential company data or personal information into public AI tools.</p>
        </TabsContent>
        <TabsContent value="career">
          <p className="mb-5 max-w-3xl text-sm text-muted-foreground">
            Step-by-step guidance for your job search, with copy-ready prompts to practise in any AI assistant.
            {role ? ` Showing prompts for everyone and for ${role}.` : " Choose your profession above to see interview questions for your role."}
          </p>
          <div className="space-y-10">
            {CAREER_GUIDES.map((g) => {
              const meta = GUIDE_META[g.id];
              const Icon = meta.icon;
              const list = careerPrompts.filter((p) => p.category === meta.category);
              return (
                <section key={g.id} aria-labelledby={`guide-${g.id}`} data-testid={`guide-${g.id}`}>
                  <h2 id={`guide-${g.id}`} className="flex items-center gap-2 text-lg font-semibold"><Icon className="size-5 text-primary" aria-hidden /> {g.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{g.intro}</p>
                  <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {g.sections.map((sec) => (
                      <div key={sec.title} className="rounded-2xl border bg-surface p-4">
                        <h3 className="font-semibold">{sec.title}</h3>
                        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                          {sec.points.map((pt) => (
                            <li key={pt} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /><span>{pt}</span></li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  {list.length > 0 && (
                    <>
                      <h3 className="mb-3 mt-6 font-semibold">{meta.promptsTitle} ({list.length})</h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {list.map((p) => <PromptCard key={p.id} p={p} toolName={toolName(p.tool_id)} />)}
                      </div>
                    </>
                  )}
                </section>
              );
            })}

            <section aria-labelledby="career-videos">
              <h2 id="career-videos" className="flex items-center gap-2 text-lg font-semibold"><PlayCircle className="size-5 text-primary" aria-hidden /> Videos for interviews, resumes and LinkedIn</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {CAREER_CHANNELS.map((c) => (
                  <li key={c.url}>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex h-full items-start justify-between gap-3 rounded-2xl border bg-surface p-4 transition-colors hover:border-lavender-strong">
                      <div><p className="font-medium">{c.title}</p><p className="mt-1 text-sm text-muted-foreground">{c.description}</p></div>
                      <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="sr-only">(opens YouTube in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">Tip: remove phone numbers, addresses and confidential company details before pasting your resume into an AI tool. Always check AI suggestions are true for you.</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
