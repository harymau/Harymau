import { tr } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";

/** Abjad (Mashriqi / eastern order) values. */
export const ABJAD: Record<string, number> = {
  "ا": 1, "أ": 1, "إ": 1, "آ": 1, "ء": 1, "ب": 2, "ج": 3, "د": 4, "ه": 5, "ة": 5, "و": 6, "ؤ": 6, "ز": 7, "ح": 8, "ط": 9,
  "ي": 10, "ى": 10, "ئ": 10, "ك": 20, "ل": 30, "م": 40, "ن": 50, "س": 60, "ع": 70, "ف": 80, "ص": 90, "ق": 100,
  "ر": 200, "ش": 300, "ت": 400, "ث": 500, "خ": 600, "ذ": 700, "ض": 800, "ظ": 900, "غ": 1000,
};

/** Hebrew Mispar Hechrachi (standard); final forms take the same value. */
export const GEMATRIA: Record<string, number> = {
  "א": 1, "ב": 2, "ג": 3, "ד": 4, "ה": 5, "ו": 6, "ז": 7, "ח": 8, "ט": 9, "י": 10, "כ": 20, "ך": 20, "ל": 30,
  "מ": 40, "ם": 40, "נ": 50, "ן": 50, "ס": 60, "ע": 70, "פ": 80, "ף": 80, "צ": 90, "ץ": 90, "ק": 100, "ר": 200, "ש": 300, "ת": 400,
};

export function scriptValue(text: string, table: Record<string, number>) {
  const chars = [...text].filter((c) => table[c] !== undefined);
  const ignored = [...text].filter((c) => table[c] === undefined && c.trim() && !/[ً-ٟ֑-ׇ]/.test(c));
  return { total: chars.reduce((s, c) => s + table[c], 0), steps: chars.map((c) => `${c}=${table[c]}`).join(" + "), ignored };
}

export interface NameAnalysisData {
  abjad: { input: string; total: number; steps: string } | null;
  gematria: { input: string; total: number; steps: string } | null;
}

export const nameAnalysis: SystemDefinition<NameAnalysisData> = {
  id: "name-analysis",
  name: "Analisis Nama (Abjad & Gematria)",
  family: "Numerologi",
  en: { name: "Name Analysis (Abjad & Gematria)", family: "Numerology" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  methodology: {
    summary: "Letter-value sums computed only from a name the user writes in Arabic or Hebrew script. Latin names are never auto-transliterated.",
    conventions: [
      "Abjad: Mashriqi (eastern) values; ة counted as ه (5); hamza seats counted with their carrier letter value; diacritics ignored.",
      "Gematria: Mispar Hechrachi; final letters (ך ם ן ף ץ) take the same value as normal forms.",
      "Latin → Hebrew/Arabic transliteration is not canonical and is therefore not performed.",
    ],
    formula: ["total = Σ letter values"],
    references: [{ title: "Abjad numerals & Hebrew numerals — standard letter-value tables", verification: "pending" }],
    limitations: ["Name etymology is not generated (requires credible linguistic sources)."],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const ar = ctx.input.arabicName?.trim();
    const he = ctx.input.hebrewName?.trim();
    if (!ar && !he)
      return {
        status: "requires_data",
        data: null,
        summary: t("Isi nama dalam aksara Arab atau Ibrani untuk mengaktifkan", "Provide a name in Arabic or Hebrew script to enable"),
        highlights: {},
        warnings: [],
        missing: [t("Nama beraksara Arab", "Arabic-script name"), t("Nama beraksara Ibrani", "Hebrew-script name")],
      };
    const warnings: string[] = [];
    const abjad = ar ? { input: ar, ...scriptValue(ar, ABJAD) } : null;
    const gematria = he ? { input: he, ...scriptValue(he, GEMATRIA) } : null;
    if (abjad?.ignored.length) warnings.push(t(`Karakter non-Arab diabaikan: ${abjad.ignored.join(" ")}`, `Ignored non-Arabic characters: ${abjad.ignored.join(" ")}`));
    if (gematria?.ignored.length) warnings.push(t(`Karakter non-Ibrani diabaikan: ${gematria.ignored.join(" ")}`, `Ignored non-Hebrew characters: ${gematria.ignored.join(" ")}`));
    return {
      status: "available",
      data: {
        abjad: abjad && { input: abjad.input, total: abjad.total, steps: abjad.steps },
        gematria: gematria && { input: gematria.input, total: gematria.total, steps: gematria.steps },
      },
      summary: [abjad && `Abjad ${abjad.total}`, gematria && `Gematria ${gematria.total}`].filter(Boolean).join(", "),
      highlights: { ...(abjad ? { Abjad: abjad.total } : {}), ...(gematria ? { Gematria: gematria.total } : {}) },
      warnings,
      arithmetic: [abjad?.steps, gematria?.steps].filter((x): x is string => !!x),
    };
  },
};
