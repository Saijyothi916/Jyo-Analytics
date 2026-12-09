import type { Metadata } from "next";
import { Quote as QuoteIcon } from "lucide-react";
import { getToday, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFavoriteQuoteIds, getQuoteOfTheDay } from "@/lib/data/content";
import { QUOTE_CATEGORY_LABELS } from "@/content/quotes";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { QuoteActions } from "@/components/motivation/quote-actions";
import { NotificationToggle } from "@/components/motivation/notification-toggle";
import type { Quote } from "@/lib/types";
import { QuoteLibrary } from "./quote-library";

export const metadata: Metadata = { title: "Daily Motivation" };

export default async function MotivationPage() {
  const { user, profile } = await requireProfile();
  const today = await getToday();
  const supabase = await createClient();
  const [{ data }, favorites, featured] = await Promise.all([
    supabase.from("quotes").select("id, text, category, active").eq("active", true).order("id"),
    getFavoriteQuoteIds(user.id),
    getQuoteOfTheDay(today),
  ]);
  const quotes = (data ?? []) as Quote[];
  return (
    <>
      <PageHeader title="Daily Motivation" description={`${quotes.length} original quotes for your comeback. A new featured quote every day.`} />
      {featured && (
        <figure className="relative mb-6 overflow-hidden rounded-3xl bg-primary px-6 py-10 text-primary-foreground sm:px-10">
          <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10" />
          <div aria-hidden className="absolute -bottom-20 left-10 size-48 rounded-full bg-peach-strong/25" />
          <div className="relative flex items-center justify-between gap-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] opacity-95"><QuoteIcon className="size-4" aria-hidden /> Quote of the day</p>
            <QuoteActions quoteId={featured.id} text={featured.text} favorite={favorites.has(featured.id)} tone="inverse" />
          </div>
          <blockquote className="relative mt-5 max-w-3xl font-display text-2xl font-semibold leading-snug sm:text-3xl">“{featured.text}”</blockquote>
          <figcaption className="relative mt-5 text-sm opacity-95">{QUOTE_CATEGORY_LABELS[featured.category]}</figcaption>
        </figure>
      )}
      <Card className="mb-8">
        <CardContent className="pt-5 sm:pt-6">
          <NotificationToggle enabled={profile.notifications_enabled} reminderTime={profile.reminder_time} />
        </CardContent>
      </Card>
      <QuoteLibrary quotes={quotes} favorites={[...favorites]} />
    </>
  );
}
