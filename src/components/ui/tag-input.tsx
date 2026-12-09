"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Accessible chips input. Press Enter or comma to add; Backspace removes the last chip. */
export function TagInput({
  id, value, onChange, placeholder, max = 30, suggestions = [], className,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  max?: number;
  suggestions?: string[];
  className?: string;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const v = raw.trim().slice(0, 60);
    if (!v || value.length >= max || value.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    onChange([...value, v]);
  };
  const remaining = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase())).slice(0, 10);
  return (
    <div className={className}>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-input bg-surface px-2 py-1.5 focus-within:border-ring focus-within:outline-2 focus-within:outline-ring/40">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-lavender py-1 pl-2.5 pr-1 text-sm text-lavender-foreground">
            {v}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="rounded p-0.5 hover:bg-lavender-strong" aria-label={`Remove ${v}`}>
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
              setDraft("");
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => { if (draft.trim()) { add(draft); setDraft(""); } }}
          placeholder={value.length ? "" : placeholder}
          className="min-w-32 flex-1 bg-transparent px-1.5 py-1 text-[15px] outline-none placeholder:text-muted-foreground/80"
          aria-describedby={`${id}-help`}
        />
      </div>
      <p id={`${id}-help`} className="mt-1.5 text-xs text-muted-foreground">Press Enter to add. {value.length}/{max}</p>
      {remaining.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {remaining.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className={cn("rounded-full border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary")}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
