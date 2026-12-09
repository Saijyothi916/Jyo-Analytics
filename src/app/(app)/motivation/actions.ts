"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { dbFail, fail, revalidateApp } from "@/lib/action-utils";
import type { ActionResult } from "@/lib/types";

export async function setFavoriteQuote(quoteId: number, favorite: boolean): Promise<ActionResult> {
  const user = await requireUser();
  if (!z.number().int().positive().safeParse(quoteId).success) return fail("Quote not found");
  const supabase = await createClient();
  const { error } = favorite
    ? await supabase.from("favorite_quotes").upsert({ user_id: user.id, quote_id: quoteId }, { onConflict: "user_id,quote_id", ignoreDuplicates: true })
    : await supabase.from("favorite_quotes").delete().eq("user_id", user.id).eq("quote_id", quoteId);
  if (error) return dbFail(error, "Could not update favourites.");
  revalidateApp("/motivation", "/dashboard");
  return { ok: true };
}
