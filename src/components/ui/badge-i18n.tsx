"use client";
import { cn } from "@/lib/ui/cn";
import type { StatementLabel, SystemStatus } from "@/modules/core/types";
import { useLang } from "@/i18n/client";

const pill = "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide backdrop-blur";

const STATUS_LABEL: Record<"id" | "en", Record<SystemStatus, string>> = {
  id: { available: "Tersedia", partial: "Sebagian", requires_data: "Perlu data tambahan", research_required: "Perlu riset", not_supported: "Belum didukung" },
  en: { available: "Available", partial: "Partial", requires_data: "Requires more data", research_required: "Research required", not_supported: "Not supported" },
};
const STATUS_CLS: Record<SystemStatus, string> = {
  available: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  partial: "border-amber-400/30 bg-amber-500/10 text-amber-300",
  requires_data: "border-sky-400/30 bg-sky-500/10 text-sky-300",
  research_required: "border-violet-400/30 bg-violet-500/10 text-violet-300",
  not_supported: "border-white/15 bg-white/5 text-zinc-400",
};
export function StatusBadge({ status }: { status: SystemStatus }) {
  return <span className={cn(pill, STATUS_CLS[status])}>{STATUS_LABEL[useLang()][status]}</span>;
}

const LABEL_TEXT: Record<"id" | "en", Record<StatementLabel, string>> = {
  id: { CALCULATED: "DIHITUNG", TRADITIONAL: "TRADISI", SYNTHESIS: "SINTESIS", SPECULATIVE: "SPEKULATIF", UNVERIFIED: "BELUM TERVERIFIKASI" },
  en: { CALCULATED: "CALCULATED", TRADITIONAL: "TRADITIONAL", SYNTHESIS: "SYNTHESIS", SPECULATIVE: "SPECULATIVE", UNVERIFIED: "UNVERIFIED" },
};
const LABEL_CLS: Record<StatementLabel, string> = {
  CALCULATED: "text-calc border-calc/30 bg-calc/10",
  TRADITIONAL: "text-trad border-trad/30 bg-trad/10",
  SYNTHESIS: "text-synth border-synth/30 bg-synth/10",
  SPECULATIVE: "text-spec border-spec/30 bg-spec/10",
  UNVERIFIED: "text-unver border-unver/30 bg-unver/10",
};
export function LabelBadge({ label }: { label: StatementLabel }) {
  return <span className={cn(pill, "font-mono text-[10px] uppercase", LABEL_CLS[label])}>{LABEL_TEXT[useLang()][label]}</span>;
}
