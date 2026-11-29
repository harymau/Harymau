import { eId, eL, tr, isEn } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition, SystemOutput } from "@/modules/core/types";
import { mod } from "@/modules/core/math";
import { solarYear } from "@/modules/chinese-calendar";

const TRIGRAM: Record<number, { name: string; element: string; group: "East" | "West" }> = {
  1: { name: "Kan ☵", element: "Water", group: "East" },
  2: { name: "Kun ☷", element: "Earth", group: "West" },
  3: { name: "Zhen ☳", element: "Wood", group: "East" },
  4: { name: "Xun ☴", element: "Wood", group: "East" },
  6: { name: "Qian ☰", element: "Metal", group: "West" },
  7: { name: "Dui ☱", element: "Metal", group: "West" },
  8: { name: "Gen ☶", element: "Earth", group: "West" },
  9: { name: "Li ☲", element: "Fire", group: "East" },
};

// [Sheng Qi, Tian Yi, Yan Nian, Fu Wei] | [Huo Hai, Wu Gui, Liu Sha, Jue Ming]
const DIRECTIONS: Record<number, [string[], string[]]> = {
  1: [["SE", "E", "S", "N"], ["W", "NE", "NW", "SW"]],
  2: [["NE", "W", "NW", "SW"], ["E", "SE", "S", "N"]],
  3: [["S", "N", "SE", "E"], ["SW", "NW", "NE", "W"]],
  4: [["N", "S", "E", "SE"], ["NW", "SW", "W", "NE"]],
  6: [["W", "NE", "SW", "NW"], ["SE", "E", "N", "S"]],
  7: [["NW", "SW", "NE", "W"], ["N", "S", "SE", "E"]],
  8: [["SW", "NW", "W", "NE"], ["S", "N", "E", "SE"]],
  9: [["E", "SE", "N", "S"], ["NE", "W", "SW", "NW"]],
};
const GOOD = ["Sheng Qi (生气)", "Tian Yi (天医)", "Yan Nian (延年)", "Fu Wei (伏位)"];
const BAD = ["Huo Hai (祸害)", "Wu Gui (五鬼)", "Liu Sha (六煞)", "Jue Ming (绝命)"];

export function kuaNumber(year: number, sex: "male" | "female"): { raw: number; kua: number } {
  const r = mod(year, 9);
  const raw = sex === "male" ? mod(11 - r, 9) || 9 : mod(r + 4, 9) || 9;
  const kua = raw === 5 ? (sex === "male" ? 2 : 8) : raw;
  return { raw, kua };
}

export interface KuaData {
  solarYear: number;
  kua: number;
  raw: number;
  trigram: string;
  element: string;
  group: string;
  favorable: { name: string; direction: string }[];
  unfavorable: { name: string; direction: string }[];
}

export const fengShuiKua: SystemDefinition<KuaData> = {
  id: "kua",
  name: "Kua Feng Shui (Delapan Rumah)",
  family: "Metafisika Tionghoa",
  en: { name: "Feng Shui Kua (Eight Mansions)", family: "Chinese Metaphysics" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: true },
  methodology: {
    summary: "Personal Gua (Ming Gua) of the Eight Mansions (Ba Zhai) school, derived from the solar year and the traditional sex-dependent formula.",
    conventions: [
      "Year boundary: Li Chun (solar longitude 315°).",
      "Male: (11 − year mod 9) mod 9 (0 → 9); Female: (year mod 9 + 4) mod 9 (0 → 9).",
      "Kua 5 is replaced by 2 (male) and 8 (female).",
      "This formula is traditional and binary by sex; the app does not infer sex and disables Kua when it is not provided.",
    ],
    formula: ["r = solarYear mod 9", "male = (11 − r) mod 9, female = (r + 4) mod 9"],
    references: [{ title: "Eight Mansions (Ba Zhai) Ming Gua tables — classical Feng Shui literature", verification: "pending" }],
    limitations: ["Different from Nine Star Ki (which keeps 5 and does not depend on sex)."],
  },
  calculate(ctx: CalcContext): SystemOutput<KuaData> {
    const t = tr(ctx);
    const en = isEn(ctx);
    if (!ctx.input.sex)
      return { status: "requires_data", data: null, summary: t("Rumus tradisional membutuhkan jenis kelamin", "Requires sex for the traditional formula"), highlights: {}, warnings: [], missing: [t("Jenis kelamin", "Sex")] };
    const sy = solarYear(ctx.utc, ctx.local.year).year;
    const { raw, kua } = kuaNumber(sy, ctx.input.sex);
    const tg = TRIGRAM[kua];
    const [good, bad] = DIRECTIONS[kua];
    return {
      status: "available",
      data: {
        solarYear: sy,
        kua,
        raw,
        trigram: tg.name,
        element: tg.element,
        group: `${tg.group} Group`,
        favorable: good.map((d, i) => ({ name: GOOD[i], direction: d })),
        unfavorable: bad.map((d, i) => ({ name: BAD[i], direction: d })),
      },
      summary: en ? `Kua ${kua} (${tg.name}, ${tg.element}, ${tg.group} group)` : `Kua ${kua} (${tg.name}, ${eId(tg.element)}, kelompok ${tg.group === "East" ? "Timur" : "Barat"})`,
      highlights: { Kua: kua, Trigram: tg.name, [t("Unsur", "Element")]: eL(en, tg.element), [t("Kelompok", "Group")]: en ? tg.group : tg.group === "East" ? "Timur" : "Barat", [t("Arah terbaik", "Best direction")]: `${good[0]} (Sheng Qi)` },
      warnings: [],
      arithmetic: [`Solar year ${sy}; ${sy} mod 9 = ${mod(sy, 9)}`, `${ctx.input.sex} formula → ${raw}${raw === 5 ? ` → ${kua} (5 substitution)` : ""}`],
    };
  },
};
