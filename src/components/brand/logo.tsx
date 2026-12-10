import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-[#5B3E96] dark:fill-[#7B5CC4]" />
      <path d="M18.5 8.5v10a5 5 0 0 1-10 0" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="23.6" cy="9.4" r="2.7" fill="#F6B896" />
    </svg>
  );
}

export function Logo({ href = "/", className, compact }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link prefetch={false} href={href} className={cn("group inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="Jyo Analytics home">
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      {!compact && (
        <span className="font-display text-[17px] font-bold tracking-tight">
          Jyo <span className="text-primary">Analytics</span>
        </span>
      )}
    </Link>
  );
}
