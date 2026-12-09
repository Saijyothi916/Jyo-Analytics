"use client";

import { ThemeProvider as NextThemes } from "next-themes";
import { Toaster } from "sonner";
import { TimeZoneSync } from "@/components/providers/timezone";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <TimeZoneSync />
      <Toaster position="top-center" richColors closeButton toastOptions={{ className: "font-sans" }} />
    </NextThemes>
  );
}
