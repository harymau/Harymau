import { tr } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { gregorianToJDN, mod, weekdayFromJDN } from "@/modules/core/math";

export const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
export const PASARAN_NEPTU = [5, 9, 7, 4, 8];
export const SAPTAWARA = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const SAPTAWARA_NEPTU = [5, 4, 3, 7, 8, 6, 9];
export const WUKU = [
  "Sinta", "Landep", "Wukir", "Kurantil", "Tolu", "Gumbreg", "Warigalit", "Warigagung", "Julungwangi", "Sungsang",
  "Galungan", "Kuningan", "Langkir", "Mandasiya", "Julungpujut", "Pahang", "Kuruwelut", "Marakeh", "Tambir",
  "Medangkungan", "Maktal", "Wuye", "Manahil", "Prangbakat", "Bala", "Wugu", "Wayang", "Kulawu", "Dukut", "Watugunung",
];

/** Anchors (validated in tests): 1945-08-17 = Jumat Legi; 2024-07-14 = Minggu Pahing, first day of Wuku Sinta. */
const PASARAN_ANCHOR_JDN = gregorianToJDN(1945, 8, 17); // Legi
const WUKU_ANCHOR_JDN = gregorianToJDN(2024, 7, 14); // Sinta day 1 (Sunday)

export const pasaranIndex = (jdn: number) => mod(jdn - PASARAN_ANCHOR_JDN, 5);
export const wukuIndex = (jdn: number) => Math.floor(mod(jdn - WUKU_ANCHOR_JDN, 210) / 7);

export interface PrimbonData {
  weton: string;
  saptawara: { name: string; neptu: number };
  pasaran: { name: string; neptu: number };
  neptu: number;
  wuku: { name: string; index: number };
  dayBoundary: string;
  civilDateUsed: string;
}

export const primbon: SystemDefinition<PrimbonData> = {
  id: "primbon",
  name: "Weton Jawa (Primbon)",
  family: "Kalender Jawa",
  en: { name: "Javanese Weton (Primbon)", family: "Javanese Calendar" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  optional: { time: true },
  methodology: {
    summary: "Weton = Saptawara (7-day week) + Pancawara (5-day market week); Neptu = sum of their urip values; Wuku = 30 seven-day weeks of the 210-day Pawukon cycle.",
    conventions: [
      "Day boundary: civil midnight (default). Traditional reckoning starts the Javanese day at sunset; for births between sunset and midnight the following day's weton is shown as an alternative.",
      "Urip/neptu values: days Minggu 5, Senin 4, Selasa 3, Rabu 7, Kamis 8, Jumat 6, Sabtu 9; pasaran Legi 5, Pahing 9, Pon 7, Wage 4, Kliwon 8 (common Primbon Betaljemur Adammakna tradition).",
      "Different Primbon traditions attach different interpretations; interpretations are not mixed between traditions.",
    ],
    formula: ["pasaran = (JDN − JDN(1945-08-17)) mod 5, Legi = 0", "wuku = floor(((JDN − JDN(2024-07-14)) mod 210) / 7), Sinta = 0"],
    references: [
      { title: "Kitab Primbon Betaljemur Adammakna (Soemodidjojo)", note: "Neptu values", verification: "pending" },
      { title: "Calendar anchor: 17 Aug 1945 = Jumat Legi (widely documented)", verification: "pending" },
    ],
    limitations: ["Javanese lunar (Sultan Agung) year/month and Windu are not yet implemented."],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const jdn = ctx.jdn;
    const p = pasaranIndex(jdn);
    const d = weekdayFromJDN(jdn);
    const w = wukuIndex(jdn);
    const warnings: string[] = [];
    if (ctx.hasTime && ctx.local.hour >= 18) {
      const p2 = pasaranIndex(jdn + 1);
      const d2 = weekdayFromJDN(jdn + 1);
      warnings.push(t(`Lahir setelah ±18.00: menurut konvensi pergantian hari saat matahari terbenam, wetonnya ${SAPTAWARA[d2]} ${PASARAN[p2]} (neptu ${SAPTAWARA_NEPTU[d2] + PASARAN_NEPTU[p2]}).`, `Born after ~18:00: under the sunset day-boundary convention the weton would be ${SAPTAWARA[d2]} ${PASARAN[p2]} (neptu ${SAPTAWARA_NEPTU[d2] + PASARAN_NEPTU[p2]}).`));
    }
    const neptu = SAPTAWARA_NEPTU[d] + PASARAN_NEPTU[p];
    return {
      status: "available",
      data: {
        weton: `${SAPTAWARA[d]} ${PASARAN[p]}`,
        saptawara: { name: SAPTAWARA[d], neptu: SAPTAWARA_NEPTU[d] },
        pasaran: { name: PASARAN[p], neptu: PASARAN_NEPTU[p] },
        neptu,
        wuku: { name: WUKU[w], index: w + 1 },
        dayBoundary: "civil midnight",
        civilDateUsed: ctx.input.date,
      },
      summary: `${SAPTAWARA[d]} ${PASARAN[p]}, neptu ${neptu}, wuku ${WUKU[w]}`,
      highlights: { Weton: `${SAPTAWARA[d]} ${PASARAN[p]}`, Neptu: `${SAPTAWARA_NEPTU[d]} + ${PASARAN_NEPTU[p]} = ${neptu}`, Wuku: WUKU[w] },
      warnings,
      arithmetic: [`JDN ${jdn}; pasaran index ${p}; weekday ${d}; wuku index ${w}`],
    };
  },
};
