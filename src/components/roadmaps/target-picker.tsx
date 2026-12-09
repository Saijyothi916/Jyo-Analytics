"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { startRoadmap } from "@/app/(app)/roadmaps/actions";

export function TargetPicker({ pathId, active, targetDays }: { pathId: string; active: boolean; targetDays: number | null }) {
  const [pending, start] = useTransition();
  const choose = (days: number) =>
    start(async () => {
      const r = await startRoadmap(pathId, days);
      if (r.ok) toast.success(r.message ?? "Saved");
      else toast.error(r.error);
    });
  return (
    <div>
      <p className="text-sm font-medium">{active ? "Learning target" : "Start this roadmap with a target"}</p>
      <div role="radiogroup" aria-label="Learning target" className="mt-2 grid grid-cols-3 gap-2">
        {[30, 60, 90].map((d) => (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={active && targetDays === d}
            disabled={pending}
            onClick={() => choose(d)}
            className={cn(
              "rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60",
              active && targetDays === d ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary hover:text-primary",
            )}
          >
            {d} days
          </button>
        ))}
      </div>
      {!active && (
        <Button className="mt-3 w-full" loading={pending} onClick={() => choose(90)}>Make this my active roadmap</Button>
      )}
    </div>
  );
}
