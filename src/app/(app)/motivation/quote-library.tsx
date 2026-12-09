"use client";

import { useState } from "react";
import { Heart, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { QuoteActions } from "@/components/motivation/quote-actions";
import { QUOTE_CATEGORY_LABELS, type QuoteCategory } from "@/content/quotes";
import { cn } from "@/lib/utils";
import type { Quote } from "@/lib/types";

const PAGE = 24;

export function QuoteLibrary({ quotes, favorites }: { quotes: Quote[]; favorites: number[] }) {
  const fav = new Set(favorites);
  const [category, setCategory] = useState<QuoteCategory | "all" | "favorites">("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const needle = q.trim().toLowerCase();
  const filtered = quotes.filter(
    (x) =>
      (category === "all" || (category === "favorites" ? fav.has(x.id) : x.category === category)) &&
      (!needle || x.text.toLowerCase().includes(needle)),
  );
  const chip = (key: typeof category, label: string, count: number) => (
    <button
      key={key}
      type="button"
      aria-pressed={category === key}
      onClick={() => { setCategory(key); setLimit(PAGE); }}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        category === key ? "border-primary bg-primary text-primary-foreground" : "bg-surface hover:border-primary hover:text-primary",
      )}
    >
      {key === "favorites" && <Heart className="size-3.5" aria-hidden />} {label} <span className={category === key ? "" : "text-muted-foreground"}>{count}</span>
    </button>
  );
  return (
    <section aria-labelledby="library-title">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="library-title" className="text-lg font-semibold">Motivation library</h2>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="q-search" className="sr-only">Search quotes</label>
          <Input id="q-search" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Search quotes" className="pl-10" />
        </div>
      </div>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:thin] sm:mx-0 sm:flex-wrap sm:px-0">
        {chip("all", "All", quotes.length)}
        {chip("favorites", "Favourites", fav.size)}
        {(Object.keys(QUOTE_CATEGORY_LABELS) as QuoteCategory[]).map((k) => chip(k, QUOTE_CATEGORY_LABELS[k], quotes.filter((x) => x.category === k).length))}
      </div>
      {filtered.length ? (
        <>
          <ul className="columns-1 gap-4 sm:columns-2 xl:columns-3">
            {filtered.slice(0, limit).map((x) => (
              <li key={x.id} className="mb-4 break-inside-avoid rounded-2xl border bg-surface p-5 transition-shadow hover:shadow-card" data-testid="quote-card">
                <blockquote className="font-display text-[17px] font-medium leading-snug">“{x.text}”</blockquote>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">{QUOTE_CATEGORY_LABELS[x.category]}</span>
                  <QuoteActions quoteId={x.id} text={x.text} favorite={fav.has(x.id)} />
                </div>
              </li>
            ))}
          </ul>
          {filtered.length > limit && (
            <div className="mt-2 text-center">
              <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="rounded-xl border bg-surface px-5 py-2.5 text-sm font-medium hover:bg-surface-2">
                Show more ({filtered.length - limit} remaining)
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={category === "favorites" ? Heart : Search}
          title={category === "favorites" ? "No favourites yet" : "No quotes found"}
          description={category === "favorites" ? "Tap the heart on any quote to keep it here." : "Try a different word or category."}
        />
      )}
    </section>
  );
}
