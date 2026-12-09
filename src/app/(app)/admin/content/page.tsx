import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { AiPrompt, AiTool, LearningResource, Quote } from "@/lib/types";
import { ContentManager } from "./content-manager";

export const metadata: Metadata = { title: "Admin · Content" };

export default async function AdminContentPage() {
  const supabase = await createClient();
  const [q, t, p, r, paths] = await Promise.all([
    supabase.from("quotes").select("id, text, category, active").order("id"),
    supabase.from("ai_tools").select("*").order("sort_order"),
    supabase.from("ai_prompts").select("*").order("sort_order"),
    supabase.from("learning_resources").select("*").order("title"),
    supabase.from("career_paths").select("id, name").eq("is_template", true).order("sort_order"),
  ]);
  return (
    <ContentManager
      quotes={(q.data ?? []) as Quote[]}
      tools={(t.data ?? []) as AiTool[]}
      prompts={(p.data ?? []) as AiPrompt[]}
      resources={(r.data ?? []) as LearningResource[]}
      paths={(paths.data ?? []) as { id: string; name: string }[]}
    />
  );
}
