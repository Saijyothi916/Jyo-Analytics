import {
  BarChart3, BrainCircuit, Briefcase, Cloud, Code2, Coffee, Compass, Database, FlaskConical,
  Layers, Megaphone, MonitorSmartphone, Palette, Search, Server, ShieldCheck, Smartphone, Sparkles, Target,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "bar-chart-3": BarChart3,
  "flask-conical": FlaskConical,
  database: Database,
  coffee: Coffee,
  "code-2": Code2,
  layers: Layers,
  "monitor-smartphone": MonitorSmartphone,
  server: Server,
  smartphone: Smartphone,
  sparkles: Sparkles,
  "brain-circuit": BrainCircuit,
  cloud: Cloud,
  "shield-check": ShieldCheck,
  briefcase: Briefcase,
  megaphone: Megaphone,
  palette: Palette,
  compass: Compass,
  search: Search,
  target: Target,
};

export const PATH_ICON_NAMES = Object.keys(ICONS);

export function PathIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
