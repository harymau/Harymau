import { cn } from "@/lib/ui/cn";
import { aL, eL } from "@/modules/core/i18n";
type Lang = "id" | "en";
import type { JyotishData } from "@/modules/jyotish";
import type { ZiWeiData } from "@/modules/zi-wei-dou-shu";
import type { BaziData, PillarDetail } from "@/modules/bazi";
import { RASHIS, SIGNS } from "@/modules/core/zodiac";

const ELEMENT_STYLE: Record<string, string> = {
  Wood: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30",
  Fire: "bg-rose-500/15 text-rose-200 border-rose-400/30",
  Earth: "bg-amber-500/15 text-amber-200 border-amber-400/30",
  Metal: "bg-slate-300/10 text-slate-200 border-slate-300/30",
  Water: "bg-sky-500/15 text-sky-200 border-sky-400/30",
};
export const elementClass = (e: string) => ELEMENT_STYLE[e] ?? "glass";

/** South Indian chart: fixed signs, Pisces top-left, clockwise. */
const SOUTH_INDIAN: [number, number, number][] = [
  [0, 0, 11], [0, 1, 0], [0, 2, 1], [0, 3, 2], [1, 3, 3], [2, 3, 4], [3, 3, 5], [3, 2, 6], [3, 1, 7], [3, 0, 8], [2, 0, 9], [1, 0, 10],
];
const ABBR: Record<string, string> = { Sun: "Su", Moon: "Mo", Mercury: "Me", Venus: "Ve", Mars: "Ma", Jupiter: "Ju", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke", Lagna: "As" };

export function SouthIndianChart({ data, title = "Rashi (D1)", useNavamsa = false }: { data: JyotishData; title?: string; useNavamsa?: boolean }) {
  const bySign = new Map<number, string[]>();
  const list = [...(data.lagna ? [data.lagna] : []), ...data.grahas];
  for (const g of list) {
    const idx = useNavamsa ? SIGNS.indexOf(g.navamsa as (typeof SIGNS)[number]) : SIGNS.indexOf(g.sign as (typeof SIGNS)[number]);
    bySign.set(idx, [...(bySign.get(idx) ?? []), `${ABBR[g.name] ?? g.name}${g.retrograde && g.name !== "Rahu" && g.name !== "Ketu" ? "ᴿ" : ""}`]);
  }
  return (
    <div className="grid aspect-square w-full max-w-[380px] grid-cols-4 grid-rows-4 overflow-hidden rounded-lg border border-white/15 glass text-[11px]">
      {SOUTH_INDIAN.map(([r, c, s]) => (
        <div key={s} style={{ gridRow: r + 1, gridColumn: c + 1 }} className={cn("relative border border-white/10 p-1.5", data.lagna && SIGNS.indexOf(data.lagna.sign as (typeof SIGNS)[number]) === s && !useNavamsa && "bg-violet-500/15")}>
          <span className="absolute right-1 top-0.5 text-[9px] text-muted">{RASHIS[s]}</span>
          <div className="mt-3 flex flex-wrap gap-x-1.5 font-semibold text-ink">{(bySign.get(s) ?? []).map((x) => <span key={x} className={x.startsWith("As") ? "text-gold" : ""}>{x}</span>)}</div>
        </div>
      ))}
      <div style={{ gridRow: "2 / 4", gridColumn: "2 / 4" }} className="flex flex-col items-center justify-center border border-white/10 bg-white/[0.03] text-center">
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="text-[10px] text-muted">Lahiri · {data.ayanamsa.formatted}</span>
      </div>
    </div>
  );
}

/** Zi Wei Dou Shu: traditional 12-palace ring, Si top-left. */
const ZW_LAYOUT: [number, number, number][] = [
  [0, 0, 5], [0, 1, 6], [0, 2, 7], [0, 3, 8], [1, 3, 9], [2, 3, 10], [3, 3, 11], [3, 2, 0], [3, 1, 1], [3, 0, 2], [2, 0, 3], [1, 0, 4],
];
const PALACE_ID: Record<string, string> = { Life: "Hidup", Siblings: "Saudara", Spouse: "Pasangan", Children: "Anak", Wealth: "Harta", Health: "Kesehatan", Travel: "Perjalanan", Friends: "Teman", Career: "Karier", Property: "Properti", Fortune: "Rezeki", Parents: "Orang tua" };
const BRANCH_INDEX: Record<string, number> = { Zi: 0, Chou: 1, Yin: 2, Mao: 3, Chen: 4, Si: 5, Wu: 6, Wei: 7, Shen: 8, You: 9, Xu: 10, Hai: 11 };

export function ZiWeiGrid({ data, lang = "id" }: { data: ZiWeiData; lang?: Lang }) {
  const en = lang === "en";
  const byBranch = new Map(data.palaces.map((p) => [BRANCH_INDEX[p.branch], p]));
  return (
    <div className="grid w-full grid-cols-4 grid-rows-4 overflow-hidden rounded-lg border border-white/15 glass text-[11px]">
      {ZW_LAYOUT.map(([r, c, b]) => {
        const p = byBranch.get(b)!;
        const life = p.palace.startsWith("Life");
        return (
          <div key={b} style={{ gridRow: r + 1, gridColumn: c + 1 }} className={cn("flex min-h-[112px] flex-col justify-between border border-white/10 p-2", life && "bg-violet-500/15")}>
            <div className="space-y-0.5">
              {p.mainStars.map((s) => (
                <div key={s} className="font-semibold text-ink">{s}</div>
              ))}
              {p.auxStars.map((s) => (
                <div key={s} className="text-[10px] text-ink-2">{s}</div>
              ))}
              {p.transformations.map((t) => (
                <div key={t} className="text-[10px] font-medium text-rose-300">{t.split(" ").slice(-2).join(" ")}</div>
              ))}
            </div>
            <div className="mt-1 flex items-end justify-between gap-1 border-t border-dashed border-line pt-1">
              <span className="text-[10px] text-muted">{p.decade ? `${p.decade.from}–${p.decade.to}` : ""}</span>
              <span className="text-right">
                <span className={cn("block text-[10px] font-semibold", life ? "text-gold" : "text-ink-2")}>{en ? p.palace.split(" (")[0] : PALACE_ID[p.palace.split(" (")[0]] ?? p.palace}{p.isBody ? (en ? " · Body" : " · Tubuh") : ""}</span>
                <span className="text-[10px] text-muted">{p.hanzi} {p.branch}</span>
              </span>
            </div>
          </div>
        );
      })}
      <div style={{ gridRow: "2 / 4", gridColumn: "2 / 4" }} className="flex flex-col items-center justify-center gap-1 border border-white/10 bg-white/[0.03] p-3 text-center">
        <span className="text-xl text-ink">紫微斗數</span>
        <span className="text-xs text-muted">{en ? "Lunar" : "Imlek"} {data.lunar.month}/{data.lunar.day}{data.lunar.leap ? (en ? " (leap)" : " (kabisat)") : ""} · {data.yearPillar}</span>
        <span className="text-xs text-muted">{en ? "Hour" : "Jam"} {data.hourBranch} · {en ? "Bureau" : "Biro"} {data.bureau.element} {data.bureau.number}</span>
        <span className="mt-1 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-medium text-trad">{en ? "Partial chart" : "Chart sebagian"}</span>
      </div>
    </div>
  );
}

export function BaziPillars({ data, lang = "id" }: { data: BaziData; lang?: Lang }) {
  const en = lang === "en";
  const order: PillarDetail[] = [...data.pillars].reverse(); // traditional right-to-left: Hour, Day, Month, Year
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {order.map((p) => (
        <div key={p.position} className={cn("overflow-hidden rounded-xl border glass text-center", p.position === "Day" ? "ring-iridescent border-violet-300/50" : "border-line")}>
          <div className="border-b border-line bg-white/[0.03] px-2 py-1.5 text-[11px] uppercase tracking-[0.18em] text-muted">{en ? p.position : ({ Year: "Tahun", Month: "Bulan", Day: "Hari", Hour: "Jam" } as Record<string, string>)[p.position]}</div>
          <div className="px-2 pt-2 text-[10px] text-muted">{p.position === "Day" ? "Day Master" : p.stemTenGod?.split(" (")[0]}</div>
          <div className={cn("mx-3 mt-1 rounded-lg border py-2", elementClass(p.stemElement))}>
            <div className="text-4xl font-medium leading-none">{p.hanzi[0]}</div>
            <div className="mt-1 text-[11px]">{p.stemPolarity} {eL(en, p.stemElement)}</div>
          </div>
          <div className={cn("mx-3 mt-2 rounded-lg border py-2", elementClass(p.branchElement))}>
            <div className="text-4xl font-medium leading-none">{p.hanzi[1]}</div>
            <div className="mt-1 text-[11px]">{aL(en, p.animal)} · {eL(en, p.branchElement)}</div>
          </div>
          <div className="space-y-0.5 px-2 py-2 text-[10px] text-ink-2">
            {p.hiddenStems.map((h) => (
              <div key={h.stem}>{h.stem} <span className="text-muted">({h.tenGod.split(" (")[0]})</span></div>
            ))}
          </div>
          <div className="border-t border-line py-1.5 text-xs font-medium text-ink">{p.name}</div>
        </div>
      ))}
    </div>
  );
}
