"use client";

import { useState, useTransition } from "react";
import { Bot, BookOpen, Pencil, Plus, Quote, Search, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { QUOTE_CATEGORY_LABELS } from "@/content/quotes";
import type { ActionResult, AiPrompt, AiTool, LearningResource, Quote as QuoteRow } from "@/lib/types";
import {
  deleteAiPrompt, deleteAiTool, deleteQuote, deleteResource, saveAiPrompt, saveAiTool, saveQuote, saveResource,
} from "../actions";

type Paths = { id: string; name: string }[];

function useSave(onDone: () => void) {
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const run = (fn: () => Promise<ActionResult<unknown>>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { toast.success(r.message ?? "Saved"); setErrors({}); onDone(); }
      else { setErrors(r.fieldErrors ?? {}); toast.error(r.error); }
    });
  return { pending, errors, run };
}

function Toolbar({ q, setQ, label, onAdd }: { q: string; setQ: (v: string) => void; label: string; onAdd: () => void }) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative sm:w-80">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label className="sr-only" htmlFor={`s-${label}`}>Search {label}</label>
        <Input id={`s-${label}`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${label}`} className="pl-10" />
      </div>
      <Button onClick={onAdd}><Plus /> Add {label.replace(/s$/, "")}</Button>
    </div>
  );
}

function RowActions({ onEdit, onDelete, name }: { onEdit: () => void; onDelete: () => Promise<ActionResult>; name: string }) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${name}`} onClick={onEdit}><Pencil /></Button>
      <ConfirmButton title={`Delete "${name.slice(0, 60)}"?`} description="This cannot be undone."
        onConfirm={async () => { const r = await onDelete(); if (r.ok) toast.success(r.message ?? "Deleted"); else toast.error(r.error); }}
        trigger={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`}><Trash2 /></Button>} />
    </div>
  );
}

const lines = (v: string[]) => v.join("\n");

export function ContentManager({ quotes, tools, prompts, resources, paths }: { quotes: QuoteRow[]; tools: AiTool[]; prompts: AiPrompt[]; resources: LearningResource[]; paths: Paths }) {
  return (
    <Tabs defaultValue="quotes">
      <TabsList>
        <TabsTrigger value="quotes"><Quote aria-hidden /> Quotes ({quotes.length})</TabsTrigger>
        <TabsTrigger value="tools"><Bot aria-hidden /> AI tools ({tools.length})</TabsTrigger>
        <TabsTrigger value="prompts"><Wand2 aria-hidden /> Prompts ({prompts.length})</TabsTrigger>
        <TabsTrigger value="resources"><BookOpen aria-hidden /> Resources ({resources.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="quotes"><Quotes quotes={quotes} /></TabsContent>
      <TabsContent value="tools"><Tools tools={tools} /></TabsContent>
      <TabsContent value="prompts"><Prompts prompts={prompts} tools={tools} /></TabsContent>
      <TabsContent value="resources"><Resources resources={resources} paths={paths} /></TabsContent>
    </Tabs>
  );
}

function Quotes({ quotes }: { quotes: QuoteRow[] }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<QuoteRow | null | undefined>(undefined);
  const { pending, errors, run } = useSave(() => setEdit(undefined));
  const shown = quotes.filter((x) => x.text.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Toolbar q={q} setQ={setQ} label="quotes" onAdd={() => setEdit(null)} />
      <ul className="divide-y rounded-2xl border bg-surface">
        {shown.slice(0, 300).map((x) => (
          <li key={x.id} className="flex items-start gap-3 p-3">
            <div className="min-w-0 flex-1"><p className="text-sm">{x.text}</p><div className="mt-1 flex gap-1.5"><Badge tone="lavender">{QUOTE_CATEGORY_LABELS[x.category]}</Badge>{!x.active && <Badge tone="warning">Hidden</Badge>}</div></div>
            <RowActions name={x.text} onEdit={() => setEdit(x)} onDelete={() => deleteQuote(x.id)} />
          </li>
        ))}
      </ul>
      <Dialog open={edit !== undefined} onOpenChange={(o) => !o && setEdit(undefined)}>
        <DialogContent title={edit ? "Edit quote" : "Add quote"}>
          <form key={edit?.id ?? "new"} className="space-y-4" noValidate onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            run(() => saveQuote(edit?.id ?? null, { text: String(f.get("text")), category: String(f.get("category")) as QuoteRow["category"], active: f.get("active") === "on" }));
          }}>
            <Field label="Quote" htmlFor="q-text" error={errors.text?.[0]}><Textarea id="q-text" name="text" defaultValue={edit?.text} maxLength={400} rows={3} /></Field>
            <Field label="Category" htmlFor="q-cat"><Select id="q-cat" name="category" defaultValue={edit?.category ?? "career_comeback"}>{Object.entries(QUOTE_CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={edit?.active ?? true} className="size-4 accent-[var(--primary)]" /> Visible to users</label>
            <div className="flex justify-end"><Button type="submit" loading={pending}>Save quote</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Tools({ tools }: { tools: AiTool[] }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<AiTool | null | undefined>(undefined);
  const { pending, errors, run } = useSave(() => setEdit(undefined));
  const shown = tools.filter((t) => `${t.name} ${t.provider}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Toolbar q={q} setQ={setQ} label="AI tools" onAdd={() => setEdit(null)} />
      <ul className="divide-y rounded-2xl border bg-surface">
        {shown.map((t) => (
          <li key={t.id} className="flex items-start gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{t.name} <span className="font-normal text-muted-foreground">· {t.provider}</span></p>
              <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone="outline">{t.category}</Badge><Badge tone={t.availability === "unverified" ? "neutral" : "success"}>{t.availability}</Badge>{t.last_verified ? <Badge tone="lavender">Verified {t.last_verified}</Badge> : <Badge tone="warning">Not verified</Badge>}{!t.published && <Badge tone="warning">Hidden</Badge>}</div>
            </div>
            <RowActions name={t.name} onEdit={() => setEdit(t)} onDelete={() => deleteAiTool(t.id)} />
          </li>
        ))}
      </ul>
      <Dialog open={edit !== undefined} onOpenChange={(o) => !o && setEdit(undefined)}>
        <DialogContent title={edit ? `Edit ${edit.name}` : "Add AI tool"} description="Only record pricing you have verified on the provider's official page." className="sm:max-w-2xl">
          <form key={edit?.id ?? "new"} className="space-y-4" noValidate onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? "");
            run(() => saveAiTool(edit?.id ?? null, {
              name: g("name"), provider: g("provider"), website: g("website"), pricingUrl: g("pricingUrl"), category: g("category"),
              description: g("description"), features: g("features"), useCases: g("useCases"), roles: g("roles"),
              availability: g("availability") as AiTool["availability"], pricingNote: g("pricingNote"), lastVerified: g("lastVerified"), published: f.get("published") === "on",
            }));
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" htmlFor="t-name" error={errors.name?.[0]}><Input id="t-name" name="name" defaultValue={edit?.name} /></Field>
              <Field label="Provider" htmlFor="t-prov" error={errors.provider?.[0]}><Input id="t-prov" name="provider" defaultValue={edit?.provider} /></Field>
              <Field label="Official website" htmlFor="t-web" error={errors.website?.[0]}><Input id="t-web" name="website" defaultValue={edit?.website} placeholder="https://" /></Field>
              <Field label="Official pricing page" htmlFor="t-price" error={errors.pricingUrl?.[0]}><Input id="t-price" name="pricingUrl" defaultValue={edit?.pricing_url ?? ""} placeholder="https://" /></Field>
              <Field label="Category" htmlFor="t-cat" error={errors.category?.[0]}><Input id="t-cat" name="category" defaultValue={edit?.category ?? "Assistant"} /></Field>
              <Field label="Availability" htmlFor="t-av"><Select id="t-av" name="availability" defaultValue={edit?.availability ?? "unverified"}><option value="unverified">Unverified</option><option value="free">Free</option><option value="freemium">Free plan + paid</option><option value="paid">Paid</option></Select></Field>
            </div>
            <Field label="Description" htmlFor="t-desc"><Textarea id="t-desc" name="description" defaultValue={edit?.description} rows={2} maxLength={1000} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Features (one per line)" htmlFor="t-feat"><Textarea id="t-feat" name="features" defaultValue={lines(edit?.features ?? [])} rows={4} /></Field>
              <Field label="Use cases (one per line)" htmlFor="t-uc"><Textarea id="t-uc" name="useCases" defaultValue={lines(edit?.use_cases ?? [])} rows={4} /></Field>
              <Field label="Career roles (one per line)" htmlFor="t-roles"><Textarea id="t-roles" name="roles" defaultValue={lines(edit?.roles ?? [])} rows={4} /></Field>
            </div>
            <Field label="Pricing note (verified facts only)" htmlFor="t-pn"><Textarea id="t-pn" name="pricingNote" defaultValue={edit?.pricing_note} rows={2} maxLength={400} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Last verified on" htmlFor="t-lv" hint="Leave empty if not verified."><Input id="t-lv" name="lastVerified" type="date" defaultValue={edit?.last_verified ?? ""} /></Field>
              <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" name="published" defaultChecked={edit?.published ?? true} className="size-4 accent-[var(--primary)]" /> Published</label>
            </div>
            <div className="flex justify-end"><Button type="submit" loading={pending}>Save tool</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Prompts({ prompts, tools }: { prompts: AiPrompt[]; tools: AiTool[] }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<AiPrompt | null | undefined>(undefined);
  const { pending, errors, run } = useSave(() => setEdit(undefined));
  const shown = prompts.filter((p) => `${p.title} ${p.role} ${p.prompt}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Toolbar q={q} setQ={setQ} label="prompts" onAdd={() => setEdit(null)} />
      <ul className="divide-y rounded-2xl border bg-surface">
        {shown.map((p) => (
          <li key={p.id} className="flex items-start gap-3 p-3">
            <div className="min-w-0 flex-1"><p className="font-medium">{p.title}</p><p className="line-clamp-1 text-xs text-muted-foreground">{p.prompt}</p><div className="mt-1 flex gap-1.5"><Badge tone="lavender">{p.role}</Badge><Badge tone="outline">{p.category}</Badge>{!p.published && <Badge tone="warning">Hidden</Badge>}</div></div>
            <RowActions name={p.title} onEdit={() => setEdit(p)} onDelete={() => deleteAiPrompt(p.id)} />
          </li>
        ))}
      </ul>
      <Dialog open={edit !== undefined} onOpenChange={(o) => !o && setEdit(undefined)}>
        <DialogContent title={edit ? "Edit prompt" : "Add prompt"} className="sm:max-w-2xl">
          <form key={edit?.id ?? "new"} className="space-y-4" noValidate onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? "");
            run(() => saveAiPrompt(edit?.id ?? null, { role: g("role"), category: g("category"), title: g("title"), prompt: g("prompt"), toolId: g("toolId"), published: f.get("published") === "on" }));
          }}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Career role" htmlFor="p-role" error={errors.role?.[0]}><Input id="p-role" name="role" defaultValue={edit?.role ?? "All Roles"} /></Field>
              <Field label="Category" htmlFor="p-cat" error={errors.category?.[0]}><Input id="p-cat" name="category" defaultValue={edit?.category} /></Field>
              <Field label="Related tool" htmlFor="p-tool"><Select id="p-tool" name="toolId" defaultValue={edit?.tool_id ?? ""}><option value="">Any assistant</option>{tools.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
            </div>
            <Field label="Title" htmlFor="p-title" error={errors.title?.[0]}><Input id="p-title" name="title" defaultValue={edit?.title} /></Field>
            <Field label="Prompt" htmlFor="p-text" error={errors.prompt?.[0]} hint="Use [square brackets] for parts users should replace."><Textarea id="p-text" name="prompt" defaultValue={edit?.prompt} rows={6} maxLength={3000} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={edit?.published ?? true} className="size-4 accent-[var(--primary)]" /> Published</label>
            <div className="flex justify-end"><Button type="submit" loading={pending}>Save prompt</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Resources({ resources, paths }: { resources: LearningResource[]; paths: Paths }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<LearningResource | null | undefined>(undefined);
  const { pending, errors, run } = useSave(() => setEdit(undefined));
  const pathName = (id: string | null) => paths.find((p) => p.id === id)?.name ?? "All careers";
  const shown = resources.filter((r) => `${r.title} ${pathName(r.career_path_id)}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Toolbar q={q} setQ={setQ} label="resources" onAdd={() => setEdit(null)} />
      <ul className="divide-y rounded-2xl border bg-surface">
        {shown.map((r) => (
          <li key={r.id} className="flex items-start gap-3 p-3">
            <div className="min-w-0 flex-1"><p className="font-medium">{r.title}</p><p className="truncate text-xs text-muted-foreground">{r.url}</p><div className="mt-1 flex gap-1.5"><Badge tone="lavender">{pathName(r.career_path_id)}</Badge><Badge tone="outline">{r.resource_type}</Badge>{!r.published && <Badge tone="warning">Hidden</Badge>}</div></div>
            <RowActions name={r.title} onEdit={() => setEdit(r)} onDelete={() => deleteResource(r.id)} />
          </li>
        ))}
      </ul>
      <Dialog open={edit !== undefined} onOpenChange={(o) => !o && setEdit(undefined)}>
        <DialogContent title={edit ? "Edit resource" : "Add resource"}>
          <form key={edit?.id ?? "new"} className="space-y-4" noValidate onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? "");
            run(() => saveResource(edit?.id ?? null, { title: g("title"), url: g("url"), resourceType: g("type") as "docs", isFree: f.get("free") === "on", description: g("description"), careerPathId: g("path"), published: f.get("published") === "on" }));
          }}>
            <Field label="Title" htmlFor="r-title" error={errors.title?.[0]}><Input id="r-title" name="title" defaultValue={edit?.title} /></Field>
            <Field label="Link" htmlFor="r-url" error={errors.url?.[0]}><Input id="r-url" name="url" defaultValue={edit?.url} placeholder="https://" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type" htmlFor="r-type"><Select id="r-type" name="type" defaultValue={edit?.resource_type ?? "docs"}>{["course", "docs", "video", "article", "practice", "community"].map((t) => <option key={t}>{t}</option>)}</Select></Field>
              <Field label="Career path" htmlFor="r-path"><Select id="r-path" name="path" defaultValue={edit?.career_path_id ?? ""}><option value="">All careers</option>{paths.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
            </div>
            <Field label="Description" htmlFor="r-desc"><Textarea id="r-desc" name="description" defaultValue={edit?.description} rows={2} maxLength={500} /></Field>
            <div className="flex gap-5 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="free" defaultChecked={edit?.is_free ?? true} className="size-4 accent-[var(--primary)]" /> Free</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={edit?.published ?? true} className="size-4 accent-[var(--primary)]" /> Published</label>
            </div>
            <div className="flex justify-end"><Button type="submit" loading={pending}>Save resource</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
