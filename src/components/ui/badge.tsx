import { cn } from "@/lib/ui/cn";
import type { StatementLabel, SystemStatus } from "@/modules/core/types";

export function Badge({ className, ...p }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide backdrop-blur", className)} {...p} />;
}

export const STATUS_LABEL: Record<SystemStatus, string> = {
  available: "Tersedia",
  partial: "Sebagian",
  requires_data: "Perlu data tambahan",
  research_required: "Perlu riset",
  not_supported: "Belum didukung",
};
const STATUS_CLS: Record<SystemStatus, string> = {
  available: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  partial: "border-amber-400/30 bg-amber-500/10 text-amber-300",
  requires_data: "border-sky-400/30 bg-sky-500/10 text-sky-300",
  research_required: "border-violet-400/30 bg-violet-500/10 text-violet-300",
  not_supported: "border-white/15 bg-white/5 text-zinc-400",
};
export function StatusBadge({ status }: { status: SystemStatus }) {
  return <Badge className={STATUS_CLS[status]}>{STATUS_LABEL[status]}</Badge>;
}

export const LABEL_ID: Record<StatementLabel, string> = {
  CALCULATED: "DIHITUNG",
  TRADITIONAL: "TRADISI",
  SYNTHESIS: "SINTESIS",
  SPECULATIVE: "SPEKULATIF",
  UNVERIFIED: "BELUM TERVERIFIKASI",
};
const LABEL: Record<StatementLabel, string> = {
  CALCULATED: "text-calc border-calc/30 bg-calc/10",
  TRADITIONAL: "text-trad border-trad/30 bg-trad/10",
  SYNTHESIS: "text-synth border-synth/30 bg-synth/10",
  SPECULATIVE: "text-spec border-spec/30 bg-spec/10",
  UNVERIFIED: "text-unver border-unver/30 bg-unver/10",
};
export function LabelBadge({ label }: { label: StatementLabel }) {
  return <Badge className={cn("font-mono text-[10px] uppercase", LABEL[label])}>{LABEL_ID[label]}</Badge>;
}
