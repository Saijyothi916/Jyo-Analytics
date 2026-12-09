"use client";

import * as React from "react";
import { AlertDialog as A } from "radix-ui";
import { Button } from "@/components/ui/button";

/** Accessible confirmation dialog used before destructive actions. */
export function ConfirmButton({
  trigger, title, description, confirmLabel = "Delete", onConfirm, open: controlledOpen, onOpenChange,
}: {
  trigger?: React.ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (o: boolean) => { setUncontrolledOpen(o); onOpenChange?.(o); };
  const [busy, setBusy] = React.useState(false);
  return (
    <A.Root open={open} onOpenChange={setOpen}>
      {trigger && <A.Trigger asChild>{trigger}</A.Trigger>}
      <A.Portal>
        <A.Overlay className="fixed inset-0 z-50 bg-[#1a1324]/45" />
        <A.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-surface p-6 shadow-pop data-[state=open]:animate-fade-up">
          <A.Title className="font-display text-lg font-semibold">{title}</A.Title>
          <A.Description className="mt-1.5 text-sm text-muted-foreground">{description}</A.Description>
          <div className="mt-6 flex justify-end gap-2">
            <A.Cancel asChild>
              <Button variant="outline" size="sm">Cancel</Button>
            </A.Cancel>
            <Button
              variant="danger"
              size="sm"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onConfirm();
                } finally {
                  setBusy(false);
                  setOpen(false);
                }
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
