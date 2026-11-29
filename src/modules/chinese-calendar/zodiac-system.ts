import { aId, eId, tr, isEn } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import {
  ANIMALS,
  BRANCHES_HANZI,
  STEMS,
  STEMS_HANZI,
  lunarDate,
  pillarFromIndex,
  solarYear,
  stemElement,
  stemPolarity,
} from ".";

export interface ChineseZodiacData {
  lunarNewYearConvention: { year: number; animal: string; element: string; polarity: string; newYearDay: string };
  liChunConvention: { year: number; animal: string; element: string };
  lunarDate: { year: number; month: number; day: number; leap: boolean };
  conventionsDiffer: boolean;
}

export const chineseZodiac: SystemDefinition<ChineseZodiacData> = {
  id: "chinese-zodiac",
  name: "Shio & Kalender Imlek",
  family: "Metafisika Tionghoa",
  en: { name: "Chinese Zodiac & Lunar Calendar", family: "Chinese Metaphysics" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  methodology: {
    summary: "Animal year by two documented conventions: Chinese New Year (lunisolar, popular usage) and Li Chun (solar, used in BaZi).",
    conventions: [
      "Lunisolar calendar computed astronomically in China Standard Time (UTC+8): month 11 contains the winter solstice; in 13-month years the first month without a principal term is the leap month.",
      "Birth civil date is looked up in the Chinese calendar without converting to UTC+8 (common practice; documented).",
    ],
    formula: ["Animal = branch of (lunarYear − 4) mod 60", "Element = stem element of the same index"],
    references: [
      { title: "Helmer Aslaksen — The Mathematics of the Chinese Calendar", verification: "pending" },
    ],
    limitations: ["Pre-1645 calendars used mean-term rules; results before 1645 follow modern rules and are not historical."],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const en = isEn(ctx);
    const ld = lunarDate(ctx.local.year, ctx.local.month, ctx.local.day);
    const lp = pillarFromIndex(ld.lunarYear - 4);
    const sy = solarYear(ctx.utc, ctx.local.year).year;
    const sp = pillarFromIndex(sy - 4);
    const warnings: string[] = [];
    if (sy !== ld.lunarYear) warnings.push(t(`Konvensi berbeda: Imlek menghasilkan shio ${aId(ANIMALS[lp.branch])}, Li Chun menghasilkan shio ${aId(ANIMALS[sp.branch])}.`, `Conventions differ: Chinese New Year gives the ${ANIMALS[lp.branch]}, Li Chun gives the ${ANIMALS[sp.branch]}.`));
    if (ctx.local.year < 1645) warnings.push(t("Tanggal sebelum 1645 memakai aturan kalender modern (proleptik).", "Dates before 1645 use a proleptic modern calendar."));
    return {
      status: "available",
      data: {
        lunarNewYearConvention: { year: ld.lunarYear, animal: ANIMALS[lp.branch], element: stemElement(lp.stem), polarity: stemPolarity(lp.stem), newYearDay: ld.newYearDay },
        liChunConvention: { year: sy, animal: ANIMALS[sp.branch], element: stemElement(sp.stem) },
        lunarDate: { year: ld.lunarYear, month: ld.month, day: ld.day, leap: ld.leap },
        conventionsDiffer: sy !== ld.lunarYear,
      },
      summary: en ? `${stemElement(lp.stem)} ${ANIMALS[lp.branch]} (${STEMS_HANZI[lp.stem]}${BRANCHES_HANZI[lp.branch]})` : `${aId(ANIMALS[lp.branch])} ${eId(stemElement(lp.stem))} (${STEMS_HANZI[lp.stem]}${BRANCHES_HANZI[lp.branch]})`,
      highlights: {
        [t("Shio", "Animal")]: en ? `${stemPolarity(lp.stem)} ${stemElement(lp.stem)} ${ANIMALS[lp.branch]}` : `${aId(ANIMALS[lp.branch])} ${eId(stemElement(lp.stem))} (${stemPolarity(lp.stem)})`,
        [t("Tahun (batang-cabang)", "Year (stem-branch)")]: `${STEMS[lp.stem]} ${STEMS_HANZI[lp.stem]}${BRANCHES_HANZI[lp.branch]}`,
        [t("Tanggal Imlek", "Lunar date")]: t(`${ld.leap ? "Kabisat " : ""}bulan ${ld.month}, hari ${ld.day}`, `${ld.leap ? "Leap " : ""}month ${ld.month}, day ${ld.day}`),
        [t("Tahun Baru Imlek", "Chinese New Year")]: ld.newYearDay,
      },

      warnings,
    };
  },
};
