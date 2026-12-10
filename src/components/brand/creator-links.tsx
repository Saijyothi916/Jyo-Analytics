import { CalendarCheck } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** LinkedIn's "in" mark (lucide has no brand icons). */
function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

const LINKS = [
  { key: "linkedin", href: BRAND.links.linkedin, label: "LinkedIn", long: "Connect on LinkedIn", Icon: LinkedInIcon },
  { key: "topmate", href: BRAND.links.topmate, label: "Topmate", long: "Book a session on Topmate", Icon: CalendarCheck },
] as const;

/**
 * Links to the creator's LinkedIn and Topmate profiles.
 * - "buttons": large buttons (landing page "Meet the creator").
 * - "list": text links with icons (footers).
 * - "compact": small inline links (sidebar, auth pages).
 */
export function CreatorLinks({ variant = "list", className, tone = "default" }: { variant?: "buttons" | "list" | "compact"; className?: string; tone?: "default" | "inverse" }) {
  if (variant === "buttons") {
    return (
      <div className={cn("flex flex-wrap gap-3", className)}>
        {LINKS.map(({ key, href, long, Icon }) => (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`creator-${key}`}
            className={cn(
              "inline-flex h-12 items-center gap-2.5 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              key === "linkedin" ? "bg-[#0a66c2] text-white hover:bg-[#004182]" : "border bg-surface text-foreground hover:border-lavender-strong hover:bg-surface-2",
            )}
          >
            <Icon className="size-[18px]" />
            {long}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ))}
      </div>
    );
  }
  const compact = variant === "compact";
  return (
    <ul className={cn(compact ? "flex flex-wrap gap-x-3 gap-y-1" : "space-y-2", className)}>
      {LINKS.map(({ key, href, label, long, Icon }) => (
        <li key={key}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex items-center gap-1.5 underline-offset-2 hover:underline",
              compact ? "text-xs font-medium" : "text-sm",
              tone === "inverse" ? "text-primary-foreground/95 hover:text-primary-foreground" : compact ? "text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={compact ? "size-3.5" : "size-4"} />
            {compact ? label : long}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
