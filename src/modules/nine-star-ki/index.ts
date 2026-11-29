import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { mod } from "@/modules/core/math";
import { solarMonthIndex, solarYear } from "@/modules/chinese-calendar";

export const STAR_NAMES: Record<number, { name: string; element: string; trigram: string }> = {
  1: { name: "1 White Water", element: "Water", trigram: "Kan" },
  2: { name: "2 Black Earth", element: "Earth", trigram: "Kun" },
  3: { name: "3 Jade Wood", element: "Wood", trigram: "Zhen" },
  4: { name: "4 Green Wood", element: "Wood", trigram: "Xun" },
  5: { name: "5 Yellow Earth", element: "Earth", trigram: "Center" },
  6: { name: "6 White Metal", element: "Metal", trigram: "Qian" },
  7: { name: "7 Red Metal", element: "Metal", trigram: "Dui" },
  8: { name: "8 White Earth", element: "Earth", trigram: "Gen" },
  9: { name: "9 Purple Fire", element: "Fire", trigram: "Li" },
};

export const yearStar = (solarYearNumber: number) => mod(11 - mod(solarYearNumber, 9), 9) || 9;

/** Month star: Yin month starts at 8 (years 1/4/7), 5 (3/6/9) or 2 (2/5/8) and descends. */
export function monthStar(yStar: number, monthIdx: number): number {
  const start = [1, 4, 7].includes(yStar) ? 8 : [3, 6, 9].includes(yStar) ? 5 : 2;
  return mod(start - 1 - monthIdx, 9) + 1;
}

export interface NineStarData {
  mainStar: number;
  characterStar: number;
  energyStar: null;
  solarYear: number;
  annual: { year: number; star: number; name: string };
  monthly: { monthIndex: number; star: number }[];
}

export const nineStarKi: SystemDefinition<NineStarData> = {
  id: "nine-star-ki",
  name: "Nine Star Ki",
  family: "Metafisika Jepang/Tionghoa",
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  methodology: {
    summary: "Main (year) star and Character (month) star from the solar calendar (Risshun ≈ Li Chun boundary).",
    conventions: [
      "Year boundary: Risshun / Li Chun (solar longitude 315°).",
      "Main star = (11 − year mod 9) mod 9, 0 → 9. Unlike Feng Shui Kua, 5 is kept and the formula does not depend on sex.",
      "Character star = month star; Yin month starts at 8, 5 or 2 depending on the year star group, then descends monthly at each jie term.",
      "Energy (tendency) star: not implemented — conventions differ between schools (research required).",
    ],
    formula: ["main = (11 − Y mod 9) mod 9 || 9", "month = ((start − 1 − monthIdx) mod 9) + 1"],
    references: [{ title: "Nine Star Ki (Kyusei Kigaku) classical tables", verification: "pending" }],
    limitations: ["Energy star omitted until a convention is verified."],
  },
  calculate(ctx: CalcContext) {
    const sy = solarYear(ctx.utc, ctx.local.year).year;
    const main = yearStar(sy);
    const mIdx = solarMonthIndex(ctx.utc);
    const character = monthStar(main, mIdx);
    const ty = ctx.options.targetYear;
    const ann = yearStar(ty);
    return {
      status: "partial",
      data: {
        mainStar: main,
        characterStar: character,
        energyStar: null,
        solarYear: sy,
        annual: { year: ty, star: ann, name: STAR_NAMES[ann].name },
        monthly: Array.from({ length: 12 }, (_, i) => ({ monthIndex: i, star: monthStar(ann, i) })),
      },
      summary: `${STAR_NAMES[main].name} / ${STAR_NAMES[character].name}`,
      highlights: { "Bintang utama": STAR_NAMES[main].name, "Bintang karakter": STAR_NAMES[character].name, [`Tahun ${ty}`]: STAR_NAMES[ann].name },
      warnings: [],
      missing: ["Bintang energi (konvensi belum terverifikasi)"],
      arithmetic: [`Solar year ${sy}: (11 − ${mod(sy, 9)}) mod 9 = ${main}`, `Solar month index ${mIdx} → character star ${character}`],
    };
  },
};
