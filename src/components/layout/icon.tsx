import { Activity, CalendarRange, FileText, GitCompare, LayoutDashboard, Layers, Library, ScrollText, Settings, Shield, UserCog, UserPlus, Users, type LucideIcon } from "lucide-react";
const ICONS: Record<string, LucideIcon> = { Activity, CalendarRange, FileText, GitCompare, LayoutDashboard, Layers, Library, ScrollText, Settings, Shield, UserCog, UserPlus, Users };
export function NavIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? LayoutDashboard;
  return <I className={className} />;
}
