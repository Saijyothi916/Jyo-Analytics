"use client";

import { useOptimistic, useTransition } from "react";
import { Heart, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setFavoriteQuote } from "@/app/(app)/motivation/actions";

export function shareText(text: string) {
  return `“${text}”\n\n— Jyo Analytics · Your One-Path Gateway to a Stronger Career`;
}

export async function shareQuote(text: string) {
  const payload = shareText(text);
  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ text: payload, title: "Jyo Analytics" });
      return;
    }
    await navigator.clipboard.writeText(payload);
    toast.success("Quote copied. Paste it anywhere to share.");
  } catch (e) {
    if ((e as Error)?.name !== "AbortError") toast.error("Could not share. Please copy the quote manually.");
  }
}

export function QuoteActions({ quoteId, text, favorite, tone = "default" }: { quoteId: number; text: string; favorite: boolean; tone?: "default" | "inverse" }) {
  const [fav, setFav] = useOptimistic(favorite);
  const [, start] = useTransition();
  const ghost = tone === "inverse" ? "text-current hover:bg-white/15" : "";
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className={ghost}
        aria-pressed={fav}
        aria-label={fav ? "Remove from favourites" : "Save to favourites"}
        onClick={() =>
          start(async () => {
            setFav(!fav);
            const r = await setFavoriteQuote(quoteId, !fav);
            if (!r.ok) toast.error(r.error);
            else toast.success(!fav ? "Saved to favourites" : "Removed from favourites", { duration: 1500 });
          })
        }
      >
        <Heart className={cn(fav && "fill-current text-pink-foreground", fav && tone === "inverse" && "text-current")} />
      </Button>
      <Button variant="ghost" size="icon-sm" className={ghost} aria-label="Share quote" onClick={() => shareQuote(text)}>
        <Share2 />
      </Button>
    </div>
  );
}
