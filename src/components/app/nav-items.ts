import {
  Bot, Briefcase, LayoutDashboard, ListChecks, Quote, Route, Settings, ShieldCheck, Target,
  type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; mobile?: boolean }

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, mobile: true },
  { href: "/tracker", label: "Daily Tracker", icon: ListChecks, mobile: true },
  { href: "/roadmaps", label: "Roadmaps", icon: Route, mobile: true },
  { href: "/goals", label: "Goals", icon: Target, mobile: true },
  { href: "/career", label: "Career Readiness", icon: Briefcase },
  { href: "/ai-hub", label: "AI Learning Hub", icon: Bot },
  { href: "/motivation", label: "Motivation", icon: Quote },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const ADMIN_ITEM: NavItem = { href: "/admin", label: "Admin", icon: ShieldCheck };

export const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
