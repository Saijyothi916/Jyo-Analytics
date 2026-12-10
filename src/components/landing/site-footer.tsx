import Link from "next/link";
import { Heart } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { CreatorLinks } from "@/components/brand/creator-links";
import { BRAND } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="border-t bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm font-display text-sm font-semibold uppercase tracking-[0.14em] text-primary">
            Your One-Path Gateway to a Stronger Career
          </p>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            A career comeback, skill development and productivity platform for returners, freshers, job seekers and career switchers.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Platform</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><a className="hover:text-foreground" href="#tracker">Daily Tracker</a></li>
            <li><a className="hover:text-foreground" href="#roadmaps">Career Roadmaps</a></li>
            <li><a className="hover:text-foreground" href="#ai-hub">AI Learning Hub</a></li>
            <li><a className="hover:text-foreground" href="#features">Career Readiness</a></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Get started</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link prefetch={false} className="hover:text-foreground" href="/signup">Create your free account</Link></li>
            <li><Link prefetch={false} className="hover:text-foreground" href="/login">Log in</Link></li>
            <li><a className="hover:text-foreground" href="#faq">FAQ</a></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Connect with the creator</h2>
          <CreatorLinks className="mt-3" />
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Jyo Analytics. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            Created by <a href={BRAND.links.linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline-offset-2 hover:underline">Saijyothi<span className="sr-only"> on LinkedIn (opens in a new tab)</span></a>
            <Heart className="size-3.5 fill-peach-strong text-peach-strong" aria-hidden />
          </p>
        </div>
      </div>
    </footer>
  );
}
