"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, MoreHorizontal, Settings, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { CreatorLinks } from "@/components/brand/creator-links";
import { ThemeToggle } from "@/components/brand/theme-toggle";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { cn, initials } from "@/lib/utils";
import { ADMIN_ITEM, NAV_ITEMS, isActive } from "./nav-items";

function SignOutButton({ className }: { className?: string }) {
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className={cn("flex w-full items-center gap-2", className)}>
        <LogOut className="size-4" aria-hidden /> Sign out
      </button>
    </form>
  );
}

export function AppShell({
  name, email, isAdmin, children,
}: { name: string; email: string; isAdmin: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const items = isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
  const mobileMain = items.filter((i) => i.mobile);
  const mobileMore = items.filter((i) => !i.mobile);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-surface lg:flex">
        <div className="px-5 py-5"><Logo href="/dashboard" /></div>
        <nav aria-label="App" className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link prefetch={false}
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active ? "bg-lavender text-lavender-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 rounded-2xl bg-surface-2 p-4">
          <p className="font-display text-[11px] font-bold uppercase leading-relaxed tracking-[0.14em] text-primary">
            Your One-Path Gateway to a Stronger Career
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Created by Saijyothi</p>
          <CreatorLinks variant="compact" className="mt-2" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="lg:hidden"><Logo href="/dashboard" /></div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger
                className="ml-1 grid size-9 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground ring-offset-2 ring-offset-background transition hover:ring-2 hover:ring-lavender-strong"
              >
                {initials(name)}
                <span className="sr-only"> account menu</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>
                  <span className="block font-medium text-foreground">{name || "Your account"}</span>
                  <span className="block truncate">{email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link prefetch={false} href="/settings"><Settings /> Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild onSelect={(e) => e.preventDefault()}>
                  <SignOutButton />
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="grid grid-cols-5">
          {mobileMain.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link prefetch={false}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium", active ? "text-primary" : "text-muted-foreground")}
                >
                  <Icon className="size-5" aria-hidden />
                  {label.replace("Daily ", "")}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-controls="more-sheet"
              className={cn(
                "flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-medium",
                mobileMore.some((i) => isActive(pathname, i.href)) ? "text-primary" : "text-muted-foreground",
              )}
            >
              <MoreHorizontal className="size-5" aria-hidden /> More
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="More pages" id="more-sheet">
          <button aria-label="Close menu" className="absolute inset-0 bg-[#1a1324]/45" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 animate-fade-up rounded-t-3xl border bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between px-2">
              <p className="font-display font-semibold">More</p>
              <button onClick={() => setMoreOpen(false)} className="rounded-lg p-2 text-muted-foreground" aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {mobileMore.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link prefetch={false}
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    className={cn("flex items-center gap-3 rounded-2xl border p-4 text-sm font-medium", isActive(pathname, href) && "border-primary bg-lavender text-lavender-foreground")}
                  >
                    <Icon className="size-5 text-primary" aria-hidden /> {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-2xl border p-4 text-sm text-danger">
              <SignOutButton />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
