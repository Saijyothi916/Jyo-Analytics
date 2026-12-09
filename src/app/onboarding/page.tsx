import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/brand/theme-toggle";
import { OnboardingWizard } from "./wizard";

export const metadata: Metadata = { title: "Personalise your plan" };

export default async function OnboardingPage() {
  await requireUser();
  const profile = await getProfile();
  if (profile?.onboarded) redirect("/dashboard");
  const supabase = await createClient();
  const { data: paths } = await supabase
    .from("career_paths")
    .select("id, name, summary, icon, tools")
    .eq("is_template", true)
    .eq("published", true)
    .order("sort_order");
  return (
    <div className="min-h-dvh bg-[radial-gradient(80%_50%_at_50%_0%,var(--lavender),transparent_70%)]">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo href="/" />
        <ThemeToggle />
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <OnboardingWizard initialName={profile?.full_name ?? ""} paths={paths ?? []} />
      </main>
    </div>
  );
}
