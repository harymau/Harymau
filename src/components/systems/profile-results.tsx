import type { CalculationRun, SystemResult } from "@/modules/core/types";
import { Tabs } from "@/components/ui/tabs";
import { SystemView } from "./system-view";
import { StatusBadge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/misc";
import { formatOffset } from "@/services/timezone";
import { FUTURE_SYSTEMS } from "@/modules/registry";
import { Check, X } from "lucide-react";

const GROUPS: { id: string; label: string; systems: string[] }[] = [
  { id: "astrology", label: "Astrology", systems: ["western", "jyotish", "moon-phase"] },
  { id: "chinese", label: "Chinese Metaphysics", systems: ["bazi", "chinese-zodiac", "zi-wei", "kua", "nine-star-ki"] },
  { id: "hd", label: "Human Design", systems: ["human-design"] },
  { id: "numbers", label: "Numbers & Names", systems: ["numerology", "name-analysis", "tarot"] },
  { id: "calendars", label: "Calendars", systems: ["primbon", "mayan"] },
];

export function Overview({ run }: { run: CalculationRun }) {
  const c = run.completeness;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-line bg-white p-5 lg:col-span-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Birth moment</p>
          <p className="mt-1 font-serif text-2xl">{run.context.utcISO.replace("T", " ").slice(0, 16)} UTC</p>
          <p className="mt-1 text-sm text-muted">
            Local offset {formatOffset(run.context.offsetMinutes)} (historical tz data) · JD {run.context.jdUT.toFixed(5)} · {run.context.hasTime ? "time known" : "time unknown"} · {run.context.hasLocation ? "coordinates known" : "no coordinates"}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {run.results.map((r) => (
              <div key={r.systemId} className="flex items-start justify-between gap-3 rounded-lg border border-line/70 px-3 py-2">
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-ink">{r.name}</span>
                  <span className="block truncate text-xs text-muted">{r.summary}</span>
                </span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Data completeness</p>
          <p className="mt-1 font-serif text-4xl">{c.score}<span className="text-lg text-muted">/100</span></p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-2"><div className="h-full bg-gold" style={{ width: `${c.score}%` }} /></div>
          <ul className="mt-4 space-y-2 text-xs">
            {c.items.map((i) => (
              <li key={i.field} className="flex gap-2" title={i.why}>
                {i.present ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" /> : <X className="h-3.5 w-3.5 shrink-0 text-[#8a2f2f]" />}
                <span className={i.present ? "text-ink-2" : "text-muted"}>{i.field}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-muted">{c.disclaimer}</p>
        </div>
      </div>
      <div className="rounded-xl border border-line bg-white p-5">
        <p className="mb-3 text-sm font-medium">Catalogued systems not yet calculated</p>
        <div className="grid gap-2 md:grid-cols-2">
          {FUTURE_SYSTEMS.map((s) => (
            <div key={s.id} className="rounded-lg border border-dashed border-line p-3 text-xs">
              <div className="mb-1 flex items-center justify-between gap-2"><span className="font-medium text-ink">{s.name}</span><StatusBadge status={s.status} /></div>
              <p className="text-muted">{s.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileResults({ run }: { run: CalculationRun }) {
  const by = (id: string) => run.results.find((r) => r.systemId === id) as SystemResult;
  const sensitive = run.results.filter((r) => r.timeSensitive);
  return (
    <div className="space-y-6">
      {sensitive.length > 0 && (
        <Notice tone="warn" title="Estimated birth time">
          {sensitive.length} system(s) change within ±60 minutes of the estimated time: {sensitive.map((s) => s.name).join(", ")}.
        </Notice>
      )}
      <Tabs
        tabs={[
          { id: "overview", label: "Overview", content: <Overview run={run} /> },
          ...GROUPS.map((g) => ({
            id: g.id,
            label: g.label,
            content: (
              <div className="space-y-12">
                {g.systems.map((id) => (by(id) ? <SystemView key={id} r={by(id)} /> : null))}
              </div>
            ),
          })),
        ]}
      />
    </div>
  );
}
