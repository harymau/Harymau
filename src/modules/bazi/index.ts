import { eL, tr, isEn } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { mod } from "@/modules/core/math";
import {
  BRANCHES,
  BRANCH_ELEMENT,
  ELEMENTS,
  JIE_NAMES,
  STEMS,
  dayPillarFromJDN,
  hourBranch,
  hourPillar,
  monthPillar,
  pillarFromIndex,
  solarMonthIndex,
  solarYear,
  stemElement,
  stemPolarity,
  surroundingJie,
  yearPillar,
  type Element,
  type Pillar,
} from "@/modules/chinese-calendar";
import { equationOfTimeMinutes } from "@/services/astronomy/ephemeris";

/** Hidden stems (藏干), main qi first. */
export const HIDDEN_STEMS: number[][] = [
  [9], // Zi: Gui
  [5, 9, 7], // Chou: Ji Gui Xin
  [0, 2, 4], // Yin: Jia Bing Wu
  [1], // Mao: Yi
  [4, 1, 9], // Chen: Wu Yi Gui
  [2, 4, 6], // Si: Bing Wu Geng
  [3, 5], // Wu: Ding Ji
  [5, 3, 1], // Wei: Ji Ding Yi
  [6, 8, 4], // Shen: Geng Ren Wu
  [7], // You: Xin
  [4, 7, 3], // Xu: Wu Xin Ding
  [8, 0], // Hai: Ren Jia
];

const TEN_GOD_NAMES = {
  same: ["Friend (Bi Jian 比肩)", "Rob Wealth (Jie Cai 劫财)"],
  output: ["Eating God (Shi Shen 食神)", "Hurting Officer (Shang Guan 伤官)"],
  wealth: ["Indirect Wealth (Pian Cai 偏财)", "Direct Wealth (Zheng Cai 正财)"],
  officer: ["Seven Killings (Qi Sha 七杀)", "Direct Officer (Zheng Guan 正官)"],
  resource: ["Indirect Resource (Pian Yin 偏印)", "Direct Resource (Zheng Yin 正印)"],
};

export function tenGod(dayStem: number, other: number): string {
  const e = Math.floor(dayStem / 2);
  const o = Math.floor(other / 2);
  const samePol = dayStem % 2 === other % 2 ? 0 : 1;
  if (o === e) return TEN_GOD_NAMES.same[samePol];
  if (o === mod(e + 1, 5)) return TEN_GOD_NAMES.output[samePol];
  if (o === mod(e + 2, 5)) return TEN_GOD_NAMES.wealth[samePol];
  if (o === mod(e + 3, 5)) return TEN_GOD_NAMES.officer[samePol];
  return TEN_GOD_NAMES.resource[samePol];
}

const STEM_COMBOS: [number, number, Element][] = [
  [0, 5, "Earth"], [1, 6, "Metal"], [2, 7, "Water"], [3, 8, "Wood"], [4, 9, "Fire"],
];
const STEM_CLASHES: [number, number][] = [[0, 6], [1, 7], [2, 8], [3, 9]];
const SIX_HARMONIES: [number, number][] = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const HARMS: [number, number][] = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const THREE_HARMONIES: [number[], Element][] = [
  [[8, 0, 4], "Water"], [[11, 3, 7], "Wood"], [[2, 6, 10], "Fire"], [[5, 9, 1], "Metal"],
];

export interface PillarDetail extends Pillar {
  position: "Year" | "Month" | "Day" | "Hour";
  stemElement: Element;
  stemPolarity: string;
  branchElement: Element;
  animal: string;
  hiddenStems: { stem: string; element: Element; tenGod: string }[];
  stemTenGod: string | null;
}

export interface BaziData {
  pillars: PillarDetail[];
  dayMaster: { stem: string; element: Element; polarity: string };
  elementsVisible: Record<Element, number>;
  elementsWithHidden: Record<Element, number>;
  interactions: { kind: string; between: string; detail: string }[];
  luckPillars: { startAge: number; startYear: number; pillar: string; hanzi: string; tenGod: string }[] | null;
  luckDirection: "forward" | "backward" | null;
  luckStart: { years: number; months: number; fromJie: string; daysToJie: number } | null;
  annual: { year: number; pillar: string; hanzi: string; tenGod: string };
  conventions: { dayBoundary: string; solarTime: string; correctedLocalTime: string | null };
  yongShen: null;
}

const ANIMALS = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];

export const bazi: SystemDefinition<BaziData> = {
  id: "bazi",
  name: "BaZi (Empat Pilar)",
  family: "Metafisika Tionghoa",
  en: { name: "BaZi (Four Pillars)", family: "Chinese Metaphysics" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  optional: { time: true, location: true, sex: true },
  methodology: {
    summary:
      "Year and month pillars follow the solar-term (jie qi) calendar computed from the apparent solar longitude at the birth instant; the day pillar follows the continuous 60-day cycle; the hour pillar uses the Five Rats rule.",
    conventions: [
      "Year boundary: Li Chun (apparent solar longitude 315°), not Chinese New Year.",
      "Month boundaries: the 12 jie terms (solar longitude ≡ 15° mod 30°), never the lunar month.",
      "Day pillar: continuous sexagenary cycle anchored at JDN 2451545 (2000-01-01) = Wu-Wu.",
      "Day rollover: configurable — 'midnight' (default; 23:00–23:59 uses the following day's stem for the hour, 夜子时) or 'zi23' (new day starts at 23:00).",
      "Solar time: configurable — civil clock time (default) or local true solar time (longitude + equation of time).",
      "Luck pillars: forward for Yang-year male / Yin-year female, otherwise backward; start age = days to the adjacent jie ÷ 3.",
      "Yong Shen (useful god) is NOT declared: it requires a full strength analysis that is not automated.",
    ],
    formula: [
      "Year pillar index = (solar year − 4) mod 60",
      "Month stem of Yin month = (2 × yearStem + 2) mod 10 (Five Tigers)",
      "Day pillar index = (JDN + 49) mod 60",
      "Hour branch = floor(((h·60 + m + 60) mod 1440) / 120); hour stem = (2 × dayStem + branch) mod 10 (Five Rats)",
    ],
    references: [
      { title: "Hong Kong Observatory — 24 Solar Terms (official tables)", verification: "pending" },
      { title: "Astronomy Engine — SearchSunLongitude", url: "https://github.com/cosinekitty/astronomy", verification: "documented" },
    ],
    limitations: [
      "Births within ~1 hour of a jie term should be double-checked; the exact term instant is shown.",
      "Hidden-stem weighting used for the element chart (main 1.0, middle 0.5, residual 0.3) is one of several conventions.",
    ],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const en = isEn(ctx);
    const warnings: string[] = [];
    const missing: string[] = [];
    const { local } = ctx;

    let hour = local.hour;
    let minute = local.minute;
    let jdn = ctx.jdn;
    let corrected: string | null = null;

    if (ctx.hasTime && ctx.options.baziSolarTime === "true_solar") {
      if (!ctx.hasLocation) warnings.push(t("Waktu matahari sejati diminta tetapi bujur tidak ada; dipakai jam sipil.", "True solar time requested but no longitude given; civil time used."));
      else {
        const meridian = ctx.offsetMinutes / 4; // degrees
        const delta = (ctx.input.longitude! - meridian) * 4 + equationOfTimeMinutes(ctx.utc);
        let total = local.hour * 60 + local.minute + Math.round(delta);
        if (total < 0) { total += 1440; jdn -= 1; }
        if (total >= 1440) { total -= 1440; jdn += 1; }
        hour = Math.floor(total / 60);
        minute = total % 60;
        corrected = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} (Δ ${delta >= 0 ? "+" : ""}${delta.toFixed(1)} min)`;
      }
    }

    const sy = solarYear(ctx.utc, local.year);
    const yp = yearPillar(sy.year);
    const mIdx = solarMonthIndex(ctx.utc);
    const mp = monthPillar(yp.stem, mIdx);

    let dayJdn = jdn;
    if (ctx.hasTime && hour === 23 && ctx.options.baziDayBoundary === "zi23") dayJdn += 1;
    const dp = dayPillarFromJDN(dayJdn);

    let hp: Pillar | null = null;
    if (ctx.hasTime) {
      const hb = hourBranch(hour, minute);
      const stemSource = hour === 23 && ctx.options.baziDayBoundary === "midnight" ? dayPillarFromJDN(jdn + 1).stem : dp.stem;
      hp = hourPillar(stemSource, hb);
    } else missing.push(t("Pilar jam", "Hour pillar"));

    const dm = dp.stem;
    const detail = (p: Pillar, position: PillarDetail["position"]): PillarDetail => ({
      ...p,
      position,
      stemElement: stemElement(p.stem),
      stemPolarity: stemPolarity(p.stem),
      branchElement: BRANCH_ELEMENT[p.branch],
      animal: ANIMALS[p.branch],
      hiddenStems: HIDDEN_STEMS[p.branch].map((s) => ({ stem: STEMS[s], element: stemElement(s), tenGod: tenGod(dm, s) })),
      stemTenGod: position === "Day" ? null : tenGod(dm, p.stem),
    });
    const pillars = [detail(yp, "Year"), detail(mp, "Month"), detail(dp, "Day"), ...(hp ? [detail(hp, "Hour")] : [])];

    const zero = () => Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as Record<Element, number>;
    const visible = zero();
    const weighted = zero();
    for (const p of pillars) {
      visible[stemElement(p.stem)] += 1;
      visible[BRANCH_ELEMENT[p.branch]] += 1;
      weighted[stemElement(p.stem)] += 1;
      HIDDEN_STEMS[p.branch].forEach((s, i) => (weighted[stemElement(s)] += [1, 0.5, 0.3][i]));
    }

    const interactions: BaziData["interactions"] = [];
    const label = (i: number) => pillars[i].position;
    for (let i = 0; i < pillars.length; i++) {
      for (let j = i + 1; j < pillars.length; j++) {
        const a = pillars[i], b = pillars[j];
        for (const [x, y, el] of STEM_COMBOS)
          if ((a.stem === x && b.stem === y) || (a.stem === y && b.stem === x))
            interactions.push({ kind: "Stem combination", between: `${label(i)}–${label(j)}`, detail: `${STEMS[a.stem]} + ${STEMS[b.stem]} (→ ${el})` });
        for (const [x, y] of STEM_CLASHES)
          if ((a.stem === x && b.stem === y) || (a.stem === y && b.stem === x))
            interactions.push({ kind: "Stem clash", between: `${label(i)}–${label(j)}`, detail: `${STEMS[a.stem]} vs ${STEMS[b.stem]}` });
        if (mod(a.branch - b.branch, 12) === 6)
          interactions.push({ kind: "Branch clash", between: `${label(i)}–${label(j)}`, detail: `${BRANCHES[a.branch]} vs ${BRANCHES[b.branch]}` });
        for (const [x, y] of SIX_HARMONIES)
          if ((a.branch === x && b.branch === y) || (a.branch === y && b.branch === x))
            interactions.push({ kind: "Six harmony", between: `${label(i)}–${label(j)}`, detail: `${BRANCHES[a.branch]} + ${BRANCHES[b.branch]}` });
        for (const [x, y] of HARMS)
          if ((a.branch === x && b.branch === y) || (a.branch === y && b.branch === x))
            interactions.push({ kind: "Harm", between: `${label(i)}–${label(j)}`, detail: `${BRANCHES[a.branch]} – ${BRANCHES[b.branch]}` });
      }
    }
    const branchSet = new Set(pillars.map((p) => p.branch));
    for (const [trio, el] of THREE_HARMONIES) {
      const n = trio.filter((b) => branchSet.has(b)).length;
      if (n === 3) interactions.push({ kind: "Three harmony (full)", between: "Chart", detail: `${trio.map((b) => BRANCHES[b]).join("–")} → ${el}` });
      else if (n === 2 && branchSet.has(trio[1])) interactions.push({ kind: "Three harmony (half)", between: "Chart", detail: `${trio.filter((b) => branchSet.has(b)).map((b) => BRANCHES[b]).join("–")} → ${el}` });
    }

    // Luck pillars
    let luckPillars: BaziData["luckPillars"] = null;
    let luckDirection: BaziData["luckDirection"] = null;
    let luckStart: BaziData["luckStart"] = null;
    if (ctx.input.sex) {
      const yang = yp.stem % 2 === 0;
      const forward = (yang && ctx.input.sex === "male") || (!yang && ctx.input.sex === "female");
      luckDirection = forward ? "forward" : "backward";
      const jie = surroundingJie(ctx.utc);
      const ref = forward ? jie.next : jie.prev;
      const days = Math.abs(ref.at.getTime() - ctx.utc.getTime()) / 86400e3;
      const ageYears = days / 3;
      const years = Math.floor(ageYears);
      const months = Math.round((ageYears - years) * 12);
      luckStart = { years, months, fromJie: `${JIE_NAMES[ref.lon]} (${ref.at.toISOString().slice(0, 16).replace("T", " ")} UTC)`, daysToJie: Math.round(days * 100) / 100 };
      luckPillars = Array.from({ length: 8 }, (_, k) => {
        const p = pillarFromIndex(mp.index + (forward ? k + 1 : -(k + 1)));
        const startAge = Math.round((ageYears + k * 10) * 10) / 10;
        return { startAge, startYear: local.year + Math.floor(ageYears + k * 10), pillar: p.name, hanzi: p.hanzi, tenGod: tenGod(dm, p.stem) };
      });
      if (!ctx.hasTime) warnings.push(t("Usia awal pilar keberuntungan memakai pukul 12.00; tanpa jam lahir bisa bergeser hingga ±2 bulan.", "Luck pillar start age uses local noon; with an unknown birth time it can shift by up to ±2 months."));
    } else missing.push(t("Pilar keberuntungan (aturan arah tradisional membutuhkan jenis kelamin)", "Luck pillars (sex is required by the traditional direction rule)"));

    const ay = ctx.options.targetYear;
    const ap = yearPillar(ay);

    const jie = surroundingJie(ctx.utc);
    const hoursToTerm = Math.min(Math.abs(jie.prev.at.getTime() - ctx.utc.getTime()), Math.abs(jie.next.at.getTime() - ctx.utc.getTime())) / 3600e3;
    if (hoursToTerm < 2) warnings.push(t(`Kelahiran berjarak ${hoursToTerm.toFixed(1)} jam dari batas musim matahari; pilar bulan (mungkin juga tahun) sensitif terhadap waktu.`, `Birth is within ${hoursToTerm.toFixed(1)} h of a solar-term boundary; month (and possibly year) pillar is time-sensitive.`));

    return {
      status: hp ? "available" : "partial",
      data: {
        pillars,
        dayMaster: { stem: STEMS[dm], element: stemElement(dm), polarity: stemPolarity(dm) },
        elementsVisible: visible,
        elementsWithHidden: Object.fromEntries(Object.entries(weighted).map(([k, v]) => [k, Math.round(v * 10) / 10])) as Record<Element, number>,
        interactions,
        luckPillars,
        luckDirection,
        luckStart,
        annual: { year: ay, pillar: ap.name, hanzi: ap.hanzi, tenGod: tenGod(dm, ap.stem) },
        conventions: { dayBoundary: ctx.options.baziDayBoundary, solarTime: ctx.options.baziSolarTime, correctedLocalTime: corrected },
        yongShen: null,
      },
      summary: `${pillars.map((p) => p.hanzi).join(" ")} — Day Master ${STEMS[dm]} ${eL(en, stemElement(dm))}`,
      highlights: {
        [t("Tahun", "Year")]: `${yp.name} ${yp.hanzi}`,
        [t("Bulan", "Month")]: `${mp.name} ${mp.hanzi}`,
        [t("Hari", "Day")]: `${dp.name} ${dp.hanzi}`,
        [t("Jam", "Hour")]: hp ? `${hp.name} ${hp.hanzi}` : "—",
        "Day Master": `${stemPolarity(dm)} ${eL(en, stemElement(dm))} (${STEMS[dm]})`,
      },
      warnings,
      missing,
      arithmetic: [
        `Solar year = ${sy.year} (Li Chun ${sy.liChun.toISOString().slice(0, 16).replace("T", " ")} UTC)`,
        `Year index = (${sy.year} − 4) mod 60 = ${yp.index} → ${yp.name}`,
        `Solar month index = ${mIdx} (0 = Yin) → ${mp.name}`,
        `Day index = (JDN ${dayJdn} + 49) mod 60 = ${dp.index} → ${dp.name}`,
        ...(hp ? [`Hour branch ${BRANCHES[hp.branch]}, stem by Five Rats → ${hp.name}`] : []),
      ],
    };
  },
};
