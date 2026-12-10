import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import type { AiPrompt, AiTool } from "@/lib/types";
import { AiHub } from "./ai-hub";

export const metadata: Metadata = { title: "AI Learning Hub" };

export default async function AiHubPage() {
  const { profile } = await requireProfile();
  const supabase = await createClient();
  const [{ data: tools }, { data: prompts }] = await Promise.all([
    supabase.from("ai_tools").select("*").eq("published", true).order("sort_order"),
    supabase.from("ai_prompts").select("*").eq("published", true).order("sort_order"),
  ]);
  return (
    <>
      <PageHeader
        title="AI Learning Hub"
        description="Learn how AI tools can support your profession, with copy-ready prompts, interview practice and resume and LinkedIn guidance. Pricing is shown only when verified against the provider's official page."
      />
      <AiHub tools={(tools ?? []) as AiTool[]} prompts={(prompts ?? []) as AiPrompt[]} defaultRole={profile.career_domain ?? ""} />
    </>
  );
}
