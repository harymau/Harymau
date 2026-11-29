import type { CalculationRun } from "@/modules/core/types";
import { characterProfile } from "@/services/character";
import { LabelBadge } from "@/components/ui/badge";
import { getSystem, sysName } from "@/modules/registry";
import { Sparkles, Sprout, Trophy } from "lucide-react";

const BAR = ["from-fuchsia-400", "from-violet-400", "from-indigo-400", "from-sky-400", "from-cyan-400", "from-pink-400"];

/** Kesimpulan: rule-based character synthesis across all calculated systems. */
export function CharacterCard({ run, action }: { run: CalculationRun; action?: React.ReactNode }) {
  const c = characterProfile(run);
  const en = run.options.lang === "en";
  const t = (id: string, e: string) => (en ? e : id);
  return (
    <section className="glass relative overflow-hidden rounded-[2rem] border p-6 md:p-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-violet-200"><Sparkles className="h-3 w-3" /> {t("Kesimpulan", "Conclusion")}</span>
            <LabelBadge label="SYNTHESIS" />
          </div>
          <h2 className="text-3xl font-semibold leading-tight md:text-5xl"><span className="text-iridescent">{c.archetype}</span></h2>
          <p className="text-ink-2">{c.tagline}</p>
        </div>
        {action}
      </div>

      <div className="relative mt-8 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-3">
          {c.scores.map((s, i) => (
            <div key={s.key} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-sm text-ink-2">{s.label}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div className={`h-full rounded-full bg-gradient-to-r ${BAR[i % BAR.length]} to-white/80 shadow-[0_0_12px_rgba(196,181,253,0.6)]`} style={{ width: `${Math.max(6, s.score)}%` }} />
              </div>
              <span className="w-9 text-right font-mono text-xs text-muted">{s.score}</span>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 pt-3">
            {c.keywords.map((k) => <span key={k} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-ink-2">#{k}</span>)}
          </div>
        </div>
        <div className="space-y-5">
          <p className="leading-relaxed text-ink">{c.summary}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-4">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300"><Trophy className="h-3.5 w-3.5" /> {t("Kekuatan", "Strengths")}</p>
              <ul className="space-y-1.5 text-sm text-ink-2">{c.strengths.map((s) => <li key={s}>• {s}</li>)}</ul>
            </div>
            <div className="rounded-2xl border border-amber-400/20 bg-amber-500/5 p-4">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300"><Sprout className="h-3.5 w-3.5" /> {t("Ruang bertumbuh", "Room to grow")}</p>
              <ul className="space-y-1.5 text-sm text-ink-2">{c.growth.map((s) => <li key={s}>• {s}</li>)}</ul>
            </div>
          </div>
        </div>
      </div>

      <details className="relative mt-6 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
        <summary className="cursor-pointer list-none text-ink-2 hover:text-white">{t("Bagaimana kesimpulan ini disusun?", "How was this conclusion built?")} <span className="text-muted">({c.contributions.length} {t("faktor dari", "factors from")} {new Set(c.contributions.map((x) => x.systemId)).size} {t("sistem", "systems")})</span></summary>
        <ul className="mt-3 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
          {c.contributions.map((x, i) => (
            <li key={i}><span className="text-ink-2">{getSystem(x.systemId) ? sysName(getSystem(x.systemId)!, en ? "en" : "id") : x.systemId}</span> — {x.factor}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">{c.basis}</p>
      </details>
    </section>
  );
}
