import { Logo } from "@/components/brand/logo";
import { CreatorLinks } from "@/components/brand/creator-links";
import { ThemeToggle } from "@/components/brand/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col">
        <div aria-hidden className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-32 -left-16 size-96 rounded-full bg-peach-strong/25" />
        <div className="relative [&_a]:text-primary-foreground [&_span]:!text-primary-foreground">
          <Logo />
        </div>
        <div className="relative mt-auto max-w-md">
          <p className="font-display text-sm font-bold uppercase tracking-[0.18em] opacity-95">Your One-Path Gateway to a Stronger Career</p>
          <blockquote className="mt-6 font-display text-3xl font-semibold leading-snug">
            “Take your time, learn your skills, and trust your comeback.”
          </blockquote>
          <p className="mt-10 text-sm opacity-90">Created by Saijyothi</p>
          <CreatorLinks variant="compact" tone="inverse" className="mt-2" />
        </div>
      </aside>
      <div className="flex flex-col">
        <header className="flex items-center justify-between px-4 py-4 sm:px-8">
          <span className="lg:invisible"><Logo /></span>
          <ThemeToggle />
        </header>
        <main id="main" className="flex flex-1 items-center justify-center px-4 pb-16 pt-4 sm:px-8">
          <div className="w-full max-w-md animate-fade-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
