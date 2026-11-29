import { tr } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { digitSum } from "@/modules/core/math";

export const MASTER = new Set([11, 22, 33]);

export function reduce(n: number, keepMaster = true): number {
  let x = Math.abs(n);
  while (x > 9 && !(keepMaster && MASTER.has(x))) x = digitSum(x);
  return x;
}

export const normalizeName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");

export const PYTHAGOREAN: Record<string, number> = Object.fromEntries(
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((c, i) => [c, (i % 9) + 1]),
);
export const CHALDEAN: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 8, G: 3, H: 5, I: 1, J: 1, K: 2, L: 3, M: 4,
  N: 5, O: 7, P: 8, Q: 1, R: 2, S: 3, T: 4, U: 6, V: 6, W: 6, X: 5, Y: 1, Z: 7,
};

const isVowel = (c: string, yMode: "consonant" | "vowel") => "AEIOU".includes(c) || (c === "Y" && yMode === "vowel");

export function nameNumber(name: string, table: Record<string, number>, filter?: (c: string) => boolean) {
  const letters = normalizeName(name).split("").filter((c) => (filter ? filter(c) : true));
  const total = letters.reduce((s, c) => s + table[c], 0);
  return { letters, total, steps: letters.map((c) => `${c}=${table[c]}`).join(" + ") };
}

export function lifePath(year: number, month: number, day: number) {
  const m = reduce(month);
  const d = reduce(day);
  const y = reduce(digitSum(year));
  const sum = m + d + y;
  return { value: reduce(sum), steps: `month ${month}→${m}, day ${day}→${d}, year ${year}→${y}; ${m}+${d}+${y}=${sum}→${reduce(sum)}` };
}

export function personalYear(month: number, day: number, year: number) {
  const s = reduce(month, false) + reduce(day, false) + reduce(digitSum(year), false);
  return reduce(s, false);
}

export interface NumerologyData {
  pythagorean: Record<string, { value: number; compound: number; steps: string }>;
  chaldean: { expression: { compound: number; value: number; steps: string } };
  cycles: { year: number; personalYear: number; personalMonths: { month: number; value: number }[] };
  yTreatment: string;
}

export const numerology: SystemDefinition<NumerologyData> = {
  id: "numerology",
  name: "Numerologi (Pythagoras & Kasdim)",
  family: "Numerologi",
  en: { name: "Numerology (Pythagorean & Chaldean)", family: "Numerology" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  methodology: {
    summary: "Western numerology from the full birth name and Gregorian birth date.",
    conventions: [
      "Pythagorean mapping A–I = 1–9, J–R = 1–9, S–Z = 1–8.",
      "Chaldean mapping (no letter has value 9); compound number shown before reduction.",
      "Master numbers 11, 22, 33 are kept in core numbers; Personal Year/Month/Day reduce fully to 1–9.",
      "Life Path: reduce month, day and year separately, then add and reduce.",
      "Diacritics are stripped (é → E); non-Latin letters are ignored.",
      "Y is treated as a consonant by default (configurable).",
    ],
    formula: ["Expression = Σ all letters", "Soul Urge = Σ vowels", "Personality = Σ consonants", "Maturity = Life Path + Expression"],
    references: [{ title: "Pythagorean & Chaldean letter tables (standard numerology references)", verification: "pending" }],
    limitations: ["Results depend on the exact spelling of the legal name; alternative spellings can be compared."],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const name = ctx.input.fullName;
    const yMode = ctx.options.numerologyY;
    const { year, month, day } = ctx.local;
    const lp = lifePath(year, month, day);
    const ex = nameNumber(name, PYTHAGOREAN);
    const su = nameNumber(name, PYTHAGOREAN, (c) => isVowel(c, yMode));
    const pe = nameNumber(name, PYTHAGOREAN, (c) => !isVowel(c, yMode));
    const bd = reduce(day);
    const exV = reduce(ex.total);
    const maturity = reduce(lp.value + exV);
    const ch = nameNumber(name, CHALDEAN);
    const ty = ctx.options.targetYear;
    const py = personalYear(month, day, ty);
    const warnings: string[] = [];
    if (ex.letters.length === 0) warnings.push(t("Tidak ada huruf Latin pada nama; angka nama tidak dihitung.", "No Latin letters found in the name; name numbers are not computed."));
    return {
      status: ex.letters.length ? "available" : "partial",
      data: {
        pythagorean: {
          "Life Path": { value: lp.value, compound: lp.value, steps: lp.steps },
          Expression: { value: exV, compound: ex.total, steps: ex.steps },
          "Soul Urge": { value: reduce(su.total), compound: su.total, steps: su.steps },
          Personality: { value: reduce(pe.total), compound: pe.total, steps: pe.steps },
          Birthday: { value: bd, compound: day, steps: `${day}→${bd}` },
          Maturity: { value: maturity, compound: lp.value + exV, steps: `${lp.value}+${exV}` },
        },
        chaldean: { expression: { compound: ch.total, value: reduce(ch.total), steps: ch.steps } },
        cycles: {
          year: ty,
          personalYear: py,
          personalMonths: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, value: reduce(py + reduce(i + 1, false), false) })),
        },
        yTreatment: yMode,
      },
      summary: `Life Path ${lp.value}, Expression ${exV}`,
      highlights: { "Life Path": lp.value, Expression: exV, "Soul Urge": reduce(su.total), Personality: reduce(pe.total), [t(`Tahun Pribadi ${ty}`, `Personal Year ${ty}`)]: py, [t("Nama (Kasdim)", "Chaldean name")]: `${ch.total}/${reduce(ch.total)}` },
      warnings,
      arithmetic: [lp.steps, `Expression: ${ex.steps} = ${ex.total} → ${exV}`],
    };
  },
};
