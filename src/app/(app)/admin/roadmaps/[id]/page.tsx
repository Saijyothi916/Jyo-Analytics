import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { CareerPath, RoadmapTopic } from "@/lib/types";
import { PathEditor } from "./path-editor";

export const metadata: Metadata = { title: "Admin · Edit career path" };

export default async function AdminPathPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let path: CareerPath | null = null;
  let topics: RoadmapTopic[] = [];
  let plans: Record<string, string[]> = {};
  if (id !== "new") {
    if (!z.string().uuid().safeParse(id).success) notFound();
    const supabase = await createClient();
    const [{ data: p }, { data: t }] = await Promise.all([
      supabase.from("career_paths").select("*").eq("id", id).eq("is_template", true).maybeSingle(),
      supabase.from("roadmap_topics").select("*").eq("career_path_id", id).order("phase").order("sort_order"),
    ]);
    if (!p) notFound();
    path = p as CareerPath;
    topics = (t ?? []) as RoadmapTopic[];
    const { data: st } = await supabase.from("roadmap_topic_steps").select("topic_id, day, title").in("topic_id", topics.map((x) => x.id)).order("day");
    plans = {};
    for (const row of st ?? []) (plans[row.topic_id as string] ??= []).push(row.title as string);
  }
  return (
    <>
      <Link prefetch={false} href="/admin/roadmaps" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden /> All career paths</Link>
      <PathEditor path={path} topics={topics} plans={plans} />
    </>
  );
}
