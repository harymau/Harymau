import { CalendarRange, CreditCard, FileText, GitCompare, LayoutDashboard, Layers, Library, Settings, UserPlus, Users, type LucideIcon } from "lucide-react";
const ICONS: Record<string, LucideIcon> = { CalendarRange, CreditCard, FileText, GitCompare, LayoutDashboard, Layers, Library, Settings, UserPlus, Users };
export function NavIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? LayoutDashboard;
  return <I className={className} />;
}
