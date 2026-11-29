import { cn } from "@/lib/ui/cn";

export function Badge({ className, ...p }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide backdrop-blur", className)} {...p} />;
}

export { StatusBadge, LabelBadge } from "./badge-i18n";
