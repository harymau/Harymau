import { cn } from "@/lib/ui/cn";
import type { JyotishData } from "@/modules/jyotish";
import type { ZiWeiData } from "@/modules/zi-wei-dou-shu";
import type { BaziData, PillarDetail } from "@/modules/bazi";
import { RASHIS, SIGNS } from "@/modules/core/zodiac";

const ELEMENT_STYLE: Record<string, string> = {
  Wood: "bg-[#e7efe2] text-[#2f5a2a] border-[#cfdcc7]",
  Fire: "bg-[#f7e4df] text-[#8a2f2f] border-[#ecc9bf]",
  Earth: "bg-[#f3ead7] text-[#7a5c1e] border-[#e5d6b3]",
  Metal: "bg-[#eceef1] text-[#4a5361] border-[#d8dce2]",
  Water: "bg-[#e1e9f3] text-[#1d3d6b] border-[#c7d5e8]",
};
export const elementClass = (e: string) => ELEMENT_STYLE[e] ?? "bg-white";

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
    <div className="grid aspect-square w-full max-w-[380px] grid-cols-4 grid-rows-4 overflow-hidden rounded-lg border border-[#cfc6b2] bg-white text-[11px]">
      {SOUTH_INDIAN.map(([r, c, s]) => (
        <div key={s} style={{ gridRow: r + 1, gridColumn: c + 1 }} className={cn("relative border border-[#e4dfd3] p-1.5", data.lagna && SIGNS.indexOf(data.lagna.sign as (typeof SIGNS)[number]) === s && !useNavamsa && "bg-gold-soft/50")}>
          <span className="absolute right-1 top-0.5 text-[9px] text-muted">{RASHIS[s]}</span>
          <div className="mt-3 flex flex-wrap gap-x-1.5 font-semibold text-navy">{(bySign.get(s) ?? []).map((x) => <span key={x} className={x.startsWith("As") ? "text-gold" : ""}>{x}</span>)}</div>
        </div>
      ))}
      <div style={{ gridRow: "2 / 4", gridColumn: "2 / 4" }} className="flex flex-col items-center justify-center border border-[#e4dfd3] bg-paper text-center">
        <span className="font-serif text-base text-ink">{title}</span>
        <span className="text-[10px] text-muted">Lahiri · {data.ayanamsa.formatted}</span>
      </div>
    </div>
  );
}

/** Zi Wei Dou Shu: traditional 12-palace ring, Si top-left. */
const ZW_LAYOUT: [number, number, number][] = [
  [0, 0, 5], [0, 1, 6], [0, 2, 7], [0, 3, 8], [1, 3, 9], [2, 3, 10], [3, 3, 11], [3, 2, 0], [3, 1, 1], [3, 0, 2], [2, 0, 3], [1, 0, 4],
];
const BRANCH_INDEX: Record<string, number> = { Zi: 0, Chou: 1, Yin: 2, Mao: 3, Chen: 4, Si: 5, Wu: 6, Wei: 7, Shen: 8, You: 9, Xu: 10, Hai: 11 };

export function ZiWeiGrid({ data }: { data: ZiWeiData }) {
  const byBranch = new Map(data.palaces.map((p) => [BRANCH_INDEX[p.branch], p]));
  return (
    <div className="grid w-full grid-cols-4 grid-rows-4 overflow-hidden rounded-lg border border-[#cfc6b2] bg-white text-[11px]">
      {ZW_LAYOUT.map(([r, c, b]) => {
        const p = byBranch.get(b)!;
        const life = p.palace.startsWith("Life");
        return (
          <div key={b} style={{ gridRow: r + 1, gridColumn: c + 1 }} className={cn("flex min-h-[112px] flex-col justify-between border border-[#e4dfd3] p-2", life && "bg-gold-soft/40")}>
            <div className="space-y-0.5">
              {p.mainStars.map((s) => (
                <div key={s} className="font-semibold text-navy">{s}</div>
              ))}
              {p.auxStars.map((s) => (
                <div key={s} className="text-[10px] text-ink-2">{s}</div>
              ))}
              {p.transformations.map((t) => (
                <div key={t} className="text-[10px] font-medium text-[#8a2f2f]">{t.split(" ").slice(-2).join(" ")}</div>
              ))}
            </div>
            <div className="mt-1 flex items-end justify-between gap-1 border-t border-dashed border-line pt-1">
              <span className="text-[10px] text-muted">{p.decade ? `${p.decade.from}–${p.decade.to}` : ""}</span>
              <span className="text-right">
                <span className={cn("block text-[10px] font-semibold", life ? "text-gold" : "text-ink-2")}>{p.palace.split(" (")[0]}{p.isBody ? " · Body" : ""}</span>
                <span className="text-[10px] text-muted">{p.hanzi} {p.branch}</span>
              </span>
            </div>
          </div>
        );
      })}
      <div style={{ gridRow: "2 / 4", gridColumn: "2 / 4" }} className="flex flex-col items-center justify-center gap-1 border border-[#e4dfd3] bg-paper p-3 text-center">
        <span className="font-serif text-xl text-ink">紫微斗數</span>
        <span className="text-xs text-muted">Lunar {data.lunar.month}/{data.lunar.day}{data.lunar.leap ? " (leap)" : ""} · {data.yearPillar}</span>
        <span className="text-xs text-muted">Hour {data.hourBranch} · {data.bureau.element} {data.bureau.number} Bureau</span>
        <span className="mt-1 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-medium text-trad">Partial chart</span>
      </div>
    </div>
  );
}

export function BaziPillars({ data }: { data: BaziData }) {
  const order: PillarDetail[] = [...data.pillars].reverse(); // traditional right-to-left: Hour, Day, Month, Year
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {order.map((p) => (
        <div key={p.position} className={cn("overflow-hidden rounded-xl border bg-white text-center", p.position === "Day" ? "border-gold shadow-[0_0_0_3px_rgba(168,139,74,0.12)]" : "border-line")}>
          <div className="border-b border-line bg-paper px-2 py-1.5 text-[11px] uppercase tracking-[0.18em] text-muted">{p.position}</div>
          <div className="px-2 pt-2 text-[10px] text-muted">{p.position === "Day" ? "Day Master" : p.stemTenGod?.split(" (")[0]}</div>
          <div className={cn("mx-3 mt-1 rounded-lg border py-2", elementClass(p.stemElement))}>
            <div className="font-serif text-4xl leading-none">{p.hanzi[0]}</div>
            <div className="mt-1 text-[11px]">{p.stemPolarity} {p.stemElement}</div>
          </div>
          <div className={cn("mx-3 mt-2 rounded-lg border py-2", elementClass(p.branchElement))}>
            <div className="font-serif text-4xl leading-none">{p.hanzi[1]}</div>
            <div className="mt-1 text-[11px]">{p.animal} · {p.branchElement}</div>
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
