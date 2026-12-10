import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PathIcon } from "@/components/brand/path-icon";

export const metadata: Metadata = { title: "Admin · Career paths" };

export default async function AdminRoadmapsPage() {
  const supabase = await createClient();
  const [{ data: paths }, { data: topics }] = await Promise.all([
    supabase.from("career_paths").select("id, name, slug, icon, published").eq("is_template", true).order("sort_order"),
    supabase.from("roadmap_topics").select("career_path_id"),
  ]);
  const counts = new Map<string, number>();
  (topics ?? []).forEach((t) => counts.set(t.career_path_id, (counts.get(t.career_path_id) ?? 0) + 1));
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">Career categories and their roadmap templates. Users&apos; custom paths are private and not listed here.</p>
        <Button asChild><Link prefetch={false} href="/admin/roadmaps/new"><Plus /> New career path</Link></Button>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(paths ?? []).map((p) => (
          <li key={p.id}>
            <Link prefetch={false} href={`/admin/roadmaps/${p.id}`} className="flex items-center gap-3 rounded-2xl border bg-surface p-4 transition-colors hover:border-lavender-strong">
              <span className="grid size-10 place-items-center rounded-xl bg-lavender text-lavender-foreground"><PathIcon name={p.icon} className="size-5" /></span>
              <div className="min-w-0 flex-1"><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{counts.get(p.id) ?? 0} topics · /{p.slug}</p></div>
              {!p.published && <Badge tone="warning">Hidden</Badge>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
