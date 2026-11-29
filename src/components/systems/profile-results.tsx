import type { CalculationRun, SystemResult } from "@/modules/core/types";
import { Tabs } from "@/components/ui/tabs";
import { SystemView } from "./system-view";
import { CharacterCard } from "./character-card";
import { StatusBadge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/misc";
import { formatOffset } from "@/services/timezone";
import { FUTURE_SYSTEMS, futureReason, sysName } from "@/modules/registry";
import { Check, X } from "lucide-react";

const GROUPS: { id: string; label: string; en: string; systems: string[] }[] = [
  { id: "astrology", label: "Astrologi", en: "Astrology", systems: ["western", "jyotish", "moon-phase"] },
  { id: "chinese", label: "Metafisika Tionghoa", en: "Chinese Metaphysics", systems: ["bazi", "chinese-zodiac", "zi-wei", "kua", "nine-star-ki"] },
  { id: "hd", label: "Human Design", en: "Human Design", systems: ["human-design"] },
  { id: "numbers", label: "Angka & Nama", en: "Numbers & Names", systems: ["numerology", "name-analysis", "tarot"] },
  { id: "calendars", label: "Kalender", en: "Calendars", systems: ["primbon", "mayan"] },
];

export function Overview({ run }: { run: CalculationRun }) {
  const c = run.completeness;
  const lang = run.options.lang ?? "id";
  const t = (id: string, e: string) => (lang === "en" ? e : id);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="glass rounded-3xl border p-5 lg:col-span-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{t("Momen kelahiran", "Birth moment")}</p>
          <p className="mt-1 text-2xl font-semibold">{run.context.utcISO.replace("T", " ").slice(0, 16)} UTC</p>
          <p className="mt-1 text-sm text-muted">
            {t("Selisih waktu lokal", "Local offset")} {formatOffset(run.context.offsetMinutes)} ({t("data zona historis", "historical zone data")}) · JD {run.context.jdUT.toFixed(5)} · {run.context.hasTime ? t("jam diketahui", "time known") : t("jam tidak diketahui", "time unknown")} · {run.context.hasLocation ? t("koordinat diketahui", "coordinates known") : t("tanpa koordinat", "no coordinates")}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {run.results.map((r) => (
              <div key={r.systemId} className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-ink">{r.name}</span>
                  <span className="block truncate text-xs text-muted">{r.summary}</span>
                </span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="glass rounded-3xl border p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{t("Kelengkapan data", "Data completeness")}</p>
          <p className="mt-1 text-4xl font-semibold">{c.score}<span className="text-lg text-muted">/100</span></p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-violet-400 to-sky-400" style={{ width: `${c.score}%` }} /></div>
          <ul className="mt-4 space-y-2 text-xs">
            {c.items.map((i) => (
              <li key={i.field} className="flex gap-2" title={i.why}>
                {i.present ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" /> : <X className="h-3.5 w-3.5 shrink-0 text-rose-300" />}
                <span className={i.present ? "text-ink-2" : "text-muted"}>{i.field}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-muted">{c.disclaimer}</p>
        </div>
      </div>
      <div className="glass rounded-3xl border p-5">
        <p className="mb-3 text-sm font-medium">{t("Sistem dalam katalog yang belum dihitung", "Catalogued systems not yet calculated")}</p>
        <div className="grid gap-2 md:grid-cols-2">
          {FUTURE_SYSTEMS.map((s) => (
            <div key={s.id} className="rounded-2xl border border-dashed border-white/15 p-3 text-xs">
              <div className="mb-1 flex items-center justify-between gap-2"><span className="font-medium text-ink">{sysName(s, lang)}</span><StatusBadge status={s.status} /></div>
              <p className="text-muted">{futureReason(s, lang)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileResults({ run, shareAction }: { run: CalculationRun; shareAction?: React.ReactNode }) {
  const by = (id: string) => run.results.find((r) => r.systemId === id) as SystemResult;
  const sensitive = run.results.filter((r) => r.timeSensitive);
  const en = run.options.lang === "en";
  return (
    <div className="space-y-8">
      <CharacterCard run={run} action={shareAction} />
      {sensitive.length > 0 && (
        <Notice tone="warn" title={en ? "Estimated birth time" : "Jam lahir perkiraan"}>
          {sensitive.length} {en ? "systems change within ±60 minutes of the estimated time" : "sistem berubah dalam rentang ±60 menit dari jam perkiraan"}: {sensitive.map((s) => s.name).join(", ")}.
        </Notice>
      )}
      <Tabs
        tabs={[
          { id: "overview", label: en ? "Overview" : "Ikhtisar", content: <Overview run={run} /> },
          ...GROUPS.map((g) => ({
            id: g.id,
            label: en ? g.en : g.label,
            content: (
              <div className="space-y-12">
                {g.systems.map((id) => (by(id) ? <div key={id} className="glass rounded-3xl border p-5 md:p-7"><SystemView r={by(id)} lang={run.options.lang ?? "id"} /></div> : null))}
              </div>
            ),
          })),
        ]}
      />
    </div>
  );
}
