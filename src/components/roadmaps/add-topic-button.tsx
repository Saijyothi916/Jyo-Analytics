"use client";

import { useTransition } from "react";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { addTopicToTracker } from "@/app/(app)/roadmaps/actions";

export function AddTopicButton({ topicId, label = "Add to today", ...props }: { topicId: string; label?: string } & ButtonProps) {
  const [pending, start] = useTransition();
  return (
    <Button
      {...props}
      loading={pending}
      onClick={() =>
        start(async () => {
          const r = await addTopicToTracker(topicId);
          if (r.ok) toast.success(r.message ?? "Added");
          else toast.error(r.error);
        })
      }
    >
      {!pending && <CalendarPlus />} {label}
    </Button>
  );
}
