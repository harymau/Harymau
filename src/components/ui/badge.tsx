import { cn } from "@/lib/ui/cn";
import type { StatementLabel, SystemStatus } from "@/modules/core/types";

export function Badge({ className, ...p }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide", className)} {...p} />;
}

const STATUS: Record<SystemStatus, [string, string]> = {
  available: ["Available", "border-emerald-200 bg-emerald-50 text-emerald-800"],
  partial: ["Partially available", "border-amber-200 bg-amber-50 text-amber-800"],
  requires_data: ["Requires additional data", "border-sky-200 bg-sky-50 text-sky-800"],
  research_required: ["Research required", "border-violet-200 bg-violet-50 text-violet-800"],
  not_supported: ["Not supported", "border-stone-200 bg-stone-100 text-stone-600"],
};
export function StatusBadge({ status }: { status: SystemStatus }) {
  const [label, cls] = STATUS[status];
  return <Badge className={cls}>{label}</Badge>;
}

const LABEL: Record<StatementLabel, string> = {
  CALCULATED: "text-calc border-calc/30 bg-calc/5",
  TRADITIONAL: "text-trad border-trad/30 bg-trad/5",
  SYNTHESIS: "text-synth border-synth/30 bg-synth/5",
  SPECULATIVE: "text-spec border-spec/30 bg-spec/5",
  UNVERIFIED: "text-unver border-unver/30 bg-unver/5",
};
export function LabelBadge({ label }: { label: StatementLabel }) {
  return <Badge className={cn("font-mono text-[10px] uppercase", LABEL[label])}>{label}</Badge>;
}
