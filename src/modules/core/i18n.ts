import type { CalcContext } from "./types";
/** Indonesian display terms for calculated values. */
export const SIGN_ID: Record<string, string> = {
  Aries: "Aries", Taurus: "Taurus", Gemini: "Gemini", Cancer: "Cancer", Leo: "Leo", Virgo: "Virgo",
  Libra: "Libra", Scorpio: "Scorpio", Sagittarius: "Sagitarius", Capricorn: "Kaprikornus", Aquarius: "Akuarius", Pisces: "Pisces",
};
export const ELEMENT_ID: Record<string, string> = { Fire: "Api", Earth: "Tanah", Air: "Udara", Water: "Air", Wood: "Kayu", Metal: "Logam" };
export const ANIMAL_ID: Record<string, string> = {
  Rat: "Tikus", Ox: "Kerbau", Tiger: "Macan", Rabbit: "Kelinci", Dragon: "Naga", Snake: "Ular",
  Horse: "Kuda", Goat: "Kambing", Monkey: "Monyet", Rooster: "Ayam", Dog: "Anjing", Pig: "Babi",
};
export const PLANET_ID: Record<string, string> = {
  Sun: "Matahari", Moon: "Bulan", Mercury: "Merkurius", Venus: "Venus", Mars: "Mars", Jupiter: "Yupiter", Saturn: "Saturnus",
  Uranus: "Uranus", Neptune: "Neptunus", Pluto: "Pluto", "North Node": "Titik Simpul Utara", Ascendant: "Ascendant", Midheaven: "Midheaven",
};
export const sId = (s: string) => SIGN_ID[s] ?? s;

/** Bilingual string picker for modules: tr(ctx)("Indonesia", "English"). */
export const tr = (ctx: { options: { lang?: "id" | "en" } }) => (id: string, en: string) => (ctx.options.lang === "en" ? en : id);
export const isEn = (ctx: CalcContext) => ctx.options.lang === "en";
/** Localised value helpers that fall back to English source terms. */
export const sL = (en: boolean, s: string) => (en ? s : sId(s));
export const eL = (en: boolean, e: string) => (en ? e : eId(e));
export const aL = (en: boolean, a: string) => (en ? a : aId(a));
export const pL = (en: boolean, p: string) => (en ? p : pId(p));
export const eId = (e: string) => ELEMENT_ID[e] ?? e;
export const aId = (a: string) => ANIMAL_ID[a] ?? a;
export const pId = (p: string) => PLANET_ID[p] ?? p;
