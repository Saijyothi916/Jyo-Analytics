"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const MESSAGES: Record<string, { kind: "success" | "error" | "info"; text: string }> = {
  welcome: { kind: "success", text: "Your personalised dashboard is ready. Welcome to your comeback!" },
  passwordUpdated: { kind: "success", text: "Your password has been updated." },
  denied: { kind: "error", text: "That area is only available to administrators." },
};

/** Shows one-time toasts driven by query params, then cleans the URL. */
export function Notices() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    const keys = Object.keys(MESSAGES).filter((k) => params.has(k));
    if (!keys.length) return;
    shown.current = true;
    for (const k of keys) {
      const m = MESSAGES[k]!;
      if (m.kind === "error") toast.error(m.text);
      else toast.success(m.text);
    }
    const next = new URLSearchParams(params);
    keys.forEach((k) => next.delete(k));
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [params, router, pathname]);
  return null;
}
