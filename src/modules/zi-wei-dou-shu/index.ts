import { eId, eL, tr, isEn } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { mod } from "@/modules/core/math";
import {
  BRANCHES,
  BRANCHES_HANZI,
  STEMS,
  STEMS_HANZI,
  hourBranch,
  lunarDate,
  pillarFromIndex,
  sexagenaryIndex,
} from "@/modules/chinese-calendar";

const PALACES = ["Life (命宫)", "Siblings (兄弟)", "Spouse (夫妻)", "Children (子女)", "Wealth (财帛)", "Health (疾厄)", "Travel (迁移)", "Friends (交友)", "Career (官禄)", "Property (田宅)", "Fortune (福德)", "Parents (父母)"];

/** Na Yin element per sexagenary pair (index / 2). */
const NAYIN = ["Metal", "Fire", "Wood", "Earth", "Metal", "Fire", "Water", "Earth", "Metal", "Wood", "Water", "Earth", "Fire", "Wood", "Water", "Metal", "Fire", "Wood", "Earth", "Metal", "Fire", "Water", "Earth", "Metal", "Wood", "Water", "Earth", "Fire", "Wood", "Water"];
const BUREAU: Record<string, number> = { Water: 2, Wood: 3, Metal: 4, Earth: 5, Fire: 6 };

const TRANSFORMATIONS: Record<number, [string, string, string, string]> = {
  0: ["Lian Zhen", "Po Jun", "Wu Qu", "Tai Yang"],
  1: ["Tian Ji", "Tian Liang", "Zi Wei", "Tai Yin"],
  2: ["Tian Tong", "Tian Ji", "Wen Chang", "Lian Zhen"],
  3: ["Tai Yin", "Tian Tong", "Tian Ji", "Ju Men"],
  4: ["Tan Lang", "Tai Yin", "You Bi", "Tian Ji"],
  5: ["Wu Qu", "Tan Lang", "Tian Liang", "Wen Qu"],
  6: ["Tai Yang", "Wu Qu", "Tai Yin", "Tian Tong"],
  7: ["Ju Men", "Tai Yang", "Wen Qu", "Wen Chang"],
  8: ["Tian Liang", "Zi Wei", "Zuo Fu", "Wu Qu"],
  9: ["Po Jun", "Ju Men", "Tai Yin", "Tan Lang"],
};
const LU_CUN = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]; // by year stem

export function ziWeiPosition(bureau: number, lunarDay: number): number {
  let x = 0;
  while ((lunarDay + x) % bureau !== 0) x++;
  const q = (lunarDay + x) / bureau;
  let p = 2 + q - 1;
  p = x % 2 === 1 ? p - x : p + x;
  return mod(p, 12);
}

export interface ZiWeiPalace {
  branch: string;
  hanzi: string;
  stem: string;
  palace: string;
  isBody: boolean;
  mainStars: string[];
  auxStars: string[];
  transformations: string[];
  decade: { from: number; to: number } | null;
}

export interface ZiWeiData {
  lunar: { year: number; month: number; day: number; leap: boolean };
  yearPillar: string;
  hourBranch: string;
  lifePalace: string;
  bodyPalace: string;
  bureau: { element: string; number: number };
  palaces: ZiWeiPalace[];
  transformations: { star: string; type: string }[];
  completeness: string[];
}

export const ziWeiDouShu: SystemDefinition<ZiWeiData> = {
  id: "zi-wei",
  name: "Zi Wei Dou Shu",
  family: "Metafisika Tionghoa",
  en: { name: "Zi Wei Dou Shu", family: "Chinese Metaphysics" },
  version: "0.9.0",
  requires: { time: true, location: false, sex: false },
  optional: { sex: true },
  methodology: {
    summary: "Purple Star chart from the lunar birth month/day, lunar year stem and birth hour branch, following the common San He (三合) placement rules.",
    conventions: [
      "Lunar date from the astronomically computed Chinese calendar (UTC+8 tables, civil birth date).",
      "Leap month is treated as the same numbered month (one of several conventions).",
      "Year stem from the lunar year (Chinese New Year boundary), as in most Zi Wei schools.",
      "Life Palace = Yin + (month − 1) − hour branch; Body Palace = Yin + (month − 1) + hour branch.",
      "Five Element Bureau from the Na Yin of the Life Palace stem-branch (Five Tigers palace stems).",
      "Four Transformations for Geng year: Tai Yang, Wu Qu, Tai Yin, Tian Tong (variant: Tian Tong/Tai Yin swapped).",
      "Decade periods: start age = bureau number; forward for Yang-male / Yin-female.",
    ],
    formula: ["Zi Wei: smallest x with (day + x) divisible by bureau; q = (day + x)/bureau; position = Yin + q − 1 ± x (odd x backward)", "Tian Fu = (4 − ZiWei) mod 12"],
    references: [{ title: "Zi Wei Dou Shu Quan Shu (紫微斗数全书) — classical placement rules", verification: "pending" }],
    limitations: [
      "Partial chart: 14 main stars, Lu Cun, Qing Yang, Tuo Luo, Wen Chang, Wen Qu, Zuo Fu, You Bi and Four Transformations. Star brightness, Huo/Ling, Tian Kui/Yue and minor stars are not yet implemented.",
    ],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const en = isEn(ctx);
    const ld = lunarDate(ctx.local.year, ctx.local.month, ctx.local.day);
    const yp = pillarFromIndex(ld.lunarYear - 4);
    const h = hourBranch(ctx.local.hour, ctx.local.minute);
    const warnings: string[] = [];
    if (ld.leap) warnings.push(t("Lahir di bulan kabisat Imlek; diperlakukan sebagai bulan bernomor sama. Sebagian aliran membaginya di hari ke-15.", "Born in a leap lunar month; treated as the same numbered month. Some schools split at day 15."));
    if (ctx.local.hour === 23) warnings.push(t("Lahir di jam Zi akhir (23.00–23.59): sebagian aliran memajukan hari Imlek.", "Born in the late Zi hour (23:00–23:59): some schools advance the lunar day."));

    const m = ld.month;
    const ming = mod(2 + (m - 1) - h, 12);
    const shen = mod(2 + (m - 1) + h, 12);
    const stemOfYin = mod(yp.stem * 2 + 2, 10);
    const stemAt = (b: number) => mod(stemOfYin + mod(b - 2, 12), 10);
    const nayin = NAYIN[Math.floor(sexagenaryIndex(stemAt(ming), ming) / 2)];
    const bureau = BUREAU[nayin];

    const stars: string[][] = Array.from({ length: 12 }, () => []);
    const aux: string[][] = Array.from({ length: 12 }, () => []);
    const zw = ziWeiPosition(bureau, ld.day);
    [["Zi Wei", 0], ["Tian Ji", -1], ["Tai Yang", -3], ["Wu Qu", -4], ["Tian Tong", -5], ["Lian Zhen", -8]].forEach(([n, o]) => stars[mod(zw + (o as number), 12)].push(n as string));
    const tf = mod(4 - zw, 12);
    [["Tian Fu", 0], ["Tai Yin", 1], ["Tan Lang", 2], ["Ju Men", 3], ["Tian Xiang", 4], ["Tian Liang", 5], ["Qi Sha", 6], ["Po Jun", 10]].forEach(([n, o]) => stars[mod(tf + (o as number), 12)].push(n as string));

    const lc = LU_CUN[yp.stem];
    aux[lc].push("Lu Cun");
    aux[mod(lc + 1, 12)].push("Qing Yang");
    aux[mod(lc - 1, 12)].push("Tuo Luo");
    aux[mod(10 - h, 12)].push("Wen Chang");
    aux[mod(4 + h, 12)].push("Wen Qu");
    aux[mod(4 + (m - 1), 12)].push("Zuo Fu");
    aux[mod(10 - (m - 1), 12)].push("You Bi");

    const trans = TRANSFORMATIONS[yp.stem];
    const tNames = ["Hua Lu (化禄)", "Hua Quan (化权)", "Hua Ke (化科)", "Hua Ji (化忌)"];

    let direction: number | null = null;
    if (ctx.input.sex) {
      const yang = yp.stem % 2 === 0;
      direction = (yang && ctx.input.sex === "male") || (!yang && ctx.input.sex === "female") ? 1 : -1;
    }

    const palaces: ZiWeiPalace[] = Array.from({ length: 12 }, (_, b) => {
      const order = mod(ming - b, 12); // palaces run counter-clockwise from Life
      let decade: ZiWeiPalace["decade"] = null;
      if (direction !== null) {
        const steps = mod((b - ming) * direction, 12);
        decade = { from: bureau + steps * 10, to: bureau + steps * 10 + 9 };
      }
      const all = [...stars[b], ...aux[b]];
      return {
        branch: BRANCHES[b],
        hanzi: `${STEMS_HANZI[stemAt(b)]}${BRANCHES_HANZI[b]}`,
        stem: STEMS[stemAt(b)],
        palace: PALACES[order],
        isBody: b === shen,
        mainStars: stars[b],
        auxStars: aux[b],
        transformations: trans.map((s, i) => (all.includes(s) ? `${s} ${tNames[i]}` : "")).filter(Boolean),
        decade,
      };
    });

    return {
      status: "partial",
      data: {
        lunar: { year: ld.lunarYear, month: ld.month, day: ld.day, leap: ld.leap },
        yearPillar: `${yp.name} ${yp.hanzi}`,
        hourBranch: BRANCHES[h],
        lifePalace: BRANCHES[ming],
        bodyPalace: BRANCHES[shen],
        bureau: { element: nayin, number: bureau },
        palaces,
        transformations: trans.map((s, i) => ({ star: s, type: tNames[i] })),
        completeness: ["14 main stars", "7 auxiliary stars", "Four Transformations", direction !== null ? "Decade periods" : "Decade periods need sex"],
      },
      summary: t(`Istana Hidup ${BRANCHES[ming]} dengan ${stars[ming].join(", ") || "tanpa bintang utama (pinjam seberang)"}; Biro ${eId(nayin)} ${bureau}`, `Life Palace ${BRANCHES[ming]} with ${stars[ming].join(", ") || "no main star (borrow opposite)"}; ${nayin} ${bureau} Bureau`),
      highlights: {
        [t("Istana Hidup", "Life Palace")]: `${BRANCHES[ming]} — ${stars[ming].join(", ") || t("kosong", "empty")}`,
        [t("Istana Tubuh", "Body Palace")]: BRANCHES[shen],
        [t("Biro", "Bureau")]: `${eL(en, nayin)} ${bureau}`,
        [t("Lahir (Imlek)", "Lunar birth")]: `${ld.month}/${ld.day}${ld.leap ? t(" (kabisat)", " (leap)") : ""}, ${yp.name}`,
      },

      warnings,
      missing: [t("Kecerahan bintang", "Star brightness"), t("Bintang minor", "Minor stars"), t("Chart tahunan (流年)", "Annual (流年) chart"), ...(direction === null ? [t("Periode dekade (butuh jenis kelamin)", "Decade periods (sex required)")] : [])],
    };
  },
};
