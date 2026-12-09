"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { PHASES } from "@/content/career-paths";
import { createCustomPath } from "../actions";

type Row = { key: number; phase: number; title: string };

export function CustomPathForm() {
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [rows, setRows] = useState<Row[]>([{ key: 1, phase: 1, title: "" }, { key: 2, phase: 2, title: "" }]);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardContent className="space-y-5 pt-5 sm:pt-6">
        <Field label="Career path name" htmlFor="name" error={error && name.trim().length < 2 ? "Name your career path" : undefined}>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. QA Engineer" />
        </Field>
        <Field label="Short summary (optional)" htmlFor="summary">
          <Textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={400} rows={2} />
        </Field>
        <fieldset>
          <legend className="text-sm font-medium">Topics</legend>
          <ul className="mt-2 space-y-2">
            {rows.map((r, i) => (
              <li key={r.key} className="flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor={`phase-${r.key}`}>Phase for topic {i + 1}</label>
                <Select id={`phase-${r.key}`} value={r.phase} onChange={(e) => setRows(rows.map((x) => x.key === r.key ? { ...x, phase: Number(e.target.value) } : x))} className="sm:w-56">
                  {PHASES.map((p) => <option key={p.n} value={p.n}>{p.n}. {p.name}</option>)}
                </Select>
                <label className="sr-only" htmlFor={`title-${r.key}`}>Topic {i + 1}</label>
                <Input id={`title-${r.key}`} value={r.title} maxLength={160} placeholder={`Topic ${i + 1}`} onChange={(e) => setRows(rows.map((x) => x.key === r.key ? { ...x, title: e.target.value } : x))} />
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove topic ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 /></Button>
              </li>
            ))}
          </ul>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => setRows([...rows, { key: Date.now(), phase: rows.at(-1)?.phase ?? 1, title: "" }])}><Plus /> Add topic</Button>
        </fieldset>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end border-t pt-5">
          <Button
            loading={pending}
            onClick={() =>
              start(async () => {
                const topics = rows.filter((r) => r.title.trim().length >= 2).map(({ phase, title }) => ({ phase, title }));
                const r = await createCustomPath({ name, summary, topics });
                if (r && !r.ok) { setError(r.error); toast.error(r.error); }
              })
            }
          >
            Create path
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
