import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers/theme";
import { getSiteUrl } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Jyo Analytics — Your One-Path Gateway to a Stronger Career",
    template: "%s · Jyo Analytics",
  },
  description:
    "Jyo Analytics helps career returners, freshers, job seekers and career switchers rebuild confidence, learn job-ready skills and take one meaningful step every day.",
  applicationName: "Jyo Analytics",
  authors: [{ name: "Saijyothi", url: "https://www.linkedin.com/in/sai-jyothi-ambati-3568521b8" }],
  creator: "Saijyothi",
  keywords: ["career comeback", "career break", "women returning to work", "learning tracker", "career roadmap", "job readiness"],
  openGraph: {
    type: "website",
    siteName: "Jyo Analytics",
    title: "Jyo Analytics — Your One-Path Gateway to a Stronger Career",
    description: "Daily learning tracker, 16 career roadmaps, AI learning hub and job-readiness tools in one place. Created by Saijyothi.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jyo Analytics — Your One-Path Gateway to a Stronger Career",
    description: "Daily learning tracker, 16 career roadmaps, AI learning hub and job-readiness tools in one place.",
  },
  appleWebApp: { capable: true, title: "Jyo Analytics", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf9f7" },
    { media: "(prefers-color-scheme: dark)", color: "#131017" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[60] rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
