import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { PageHeader } from "@/components/app/page-header";
import { CustomPathForm } from "./form";

export const metadata: Metadata = { title: "Create a custom path" };

export default async function NewPathPage() {
  await requireProfile();
  return (
    <>
      <Link prefetch={false} href="/roadmaps" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden /> All roadmaps</Link>
      <PageHeader title="Create a custom career path" description="Name your path and list the topics you want to learn. You can add more later." />
      <CustomPathForm />
    </>
  );
}
