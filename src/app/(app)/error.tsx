"use client";

import { useEffect } from "react";
import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log only the digest; never log user data.
    console.error("App error", error.digest ?? "");
  }, [error]);
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-bold">Something did not load</h1>
      <p className="mt-2 text-muted-foreground">
        Your progress is safe. This is usually a temporary connection problem, so please try again.
      </p>
      <Button className="mt-6" onClick={reset}><RefreshCcw /> Try again</Button>
    </div>
  );
}
