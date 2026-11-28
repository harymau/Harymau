import type { CalculationRun, SystemResult } from "@/modules/core/types";
import type { WesternData } from "@/modules/astrology-western";
import type { BaziData } from "@/modules/bazi";
import type { JyotishData } from "@/modules/jyotish";
import type { NumerologyData } from "@/modules/numerology";
import type { ChineseZodiacData } from "@/modules/chinese-calendar/zodiac-system";
import type { PrimbonData } from "@/modules/primbon";
import type { HumanDesignData } from "@/modules/human-design";
import type { MayanData } from "@/modules/mayan-calendar";
import type { TarotData } from "@/modules/tarot";
import type { KuaData } from "@/modules/feng-shui-kua";

export interface CardItem {
  systemId: string;
  label: string;
  value: string;
  sub?: string;
}

export const SHARE_FORMATS = {
  story: { width: 1080, height: 1920, label: "Story 9:16", items: 8 },
  portrait: { width: 1080, height: 1350, label: "Post 4:5", items: 8 },
  square: { width: 1080, height: 1080, label: "Square 1:1", items: 6 },
  landscape: { width: 1200, height: 630, label: "Landscape (link preview)", items: 6 },
} as const;
export type ShareFormat = keyof typeof SHARE_FORMATS;

/**
 * Short, calculated-only highlights for a social card. Interpretations are
 * never put on the card; only values produced by the calculation engine.
 * Characters are kept to Latin script so the default card font renders them.
 */
export function cardItems(run: CalculationRun): CardItem[] {
  const get = <T,>(id: string) => {
    const r = run.results.find((x) => x.systemId === id) as SystemResult | undefined;
    return r && (r.status === "available" || r.status === "partial") && r.data ? (r.data as T) : null;
  };
  const items: CardItem[] = [];
  const w = get<WesternData>("western");
  if (w) items.push({ systemId: "western", label: "Western astrology", value: `Sun ${w.points[0].sign}`, sub: [`Moon ${w.points[1].sign}`, w.angles ? `Rising ${w.angles.ascendant.sign}` : null].filter(Boolean).join(" · ") });
  const b = get<BaziData>("bazi");
  if (b) items.push({ systemId: "bazi", label: "BaZi Day Master", value: `${b.dayMaster.polarity} ${b.dayMaster.element}`, sub: b.pillars.map((p) => p.name).join(" · ") });
  const cz = get<ChineseZodiacData>("chinese-zodiac");
  if (cz) items.push({ systemId: "chinese-zodiac", label: "Chinese zodiac", value: `${cz.lunarNewYearConvention.element} ${cz.lunarNewYearConvention.animal}`, sub: cz.conventionsDiffer ? `Li Chun: ${cz.liChunConvention.animal}` : `${cz.lunarNewYearConvention.polarity} year` });
  const p = get<PrimbonData>("primbon");
  if (p) items.push({ systemId: "primbon", label: "Javanese weton", value: p.weton, sub: `Neptu ${p.neptu} · Wuku ${p.wuku.name}` });
  const n = get<NumerologyData>("numerology");
  if (n) items.push({ systemId: "numerology", label: "Life Path", value: String(n.pythagorean["Life Path"].value), sub: `Expression ${n.pythagorean.Expression.value} · Soul Urge ${n.pythagorean["Soul Urge"].value}` });
  const j = get<JyotishData>("jyotish");
  if (j) items.push({ systemId: "jyotish", label: "Vedic (sidereal)", value: `Moon ${j.grahas[1].rashi}`, sub: `${j.moonNakshatra.name} pada ${j.moonNakshatra.pada}${j.lagna ? ` · Lagna ${j.lagna.rashi}` : ""}` });
  const hd = get<HumanDesignData>("human-design");
  if (hd) items.push({ systemId: "human-design", label: "Human Design (experimental)", value: hd.type, sub: `Profile ${hd.profile} · ${hd.authority.split(" (")[0]}` });
  const t = get<TarotData>("tarot");
  if (t) items.push({ systemId: "tarot", label: "Tarot birth card", value: t.cards[0].name, sub: t.cards.slice(1).map((c) => c.name).join(" · ") || undefined });
  const m = get<MayanData>("mayan");
  if (m) items.push({ systemId: "mayan", label: "Maya Tzolk'in", value: `${m.tzolkin.number} ${m.tzolkin.sign}`, sub: `Haab' ${m.haab.day} ${m.haab.month}` });
  const k = get<KuaData>("kua");
  if (k) items.push({ systemId: "kua", label: "Feng Shui Kua", value: `Kua ${k.kua}`, sub: `${k.element} · ${k.group}` });
  const mp = run.results.find((x) => x.systemId === "moon-phase");
  if (mp?.data) items.push({ systemId: "moon-phase", label: "Moon at birth", value: String(mp.highlights.Phase), sub: `${mp.highlights.Illumination} illuminated` });
  return items;
}
