import { norm360 } from "./math";

export const SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;
export type SignName = (typeof SIGNS)[number];

export const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export const SIGN_ELEMENT = ["Fire", "Earth", "Air", "Water"] as const;
export const SIGN_MODALITY = ["Cardinal", "Fixed", "Mutable"] as const;

export const signIndex = (lon: number) => Math.floor(norm360(lon) / 30);
export const signOf = (lon: number): SignName => SIGNS[signIndex(lon)];
export const degInSign = (lon: number) => norm360(lon) - signIndex(lon) * 30;

/** Traditional (and modern, where different) rulers. */
export const RULERS: Record<SignName, { traditional: string; modern?: string }> = {
  Aries: { traditional: "Mars" },
  Taurus: { traditional: "Venus" },
  Gemini: { traditional: "Mercury" },
  Cancer: { traditional: "Moon" },
  Leo: { traditional: "Sun" },
  Virgo: { traditional: "Mercury" },
  Libra: { traditional: "Venus" },
  Scorpio: { traditional: "Mars", modern: "Pluto" },
  Sagittarius: { traditional: "Jupiter" },
  Capricorn: { traditional: "Saturn" },
  Aquarius: { traditional: "Saturn", modern: "Uranus" },
  Pisces: { traditional: "Jupiter", modern: "Neptune" },
};

/** Sanskrit rashi names in the same order as SIGNS. */
export const RASHIS = [
  "Mesha",
  "Vrishabha",
  "Mithuna",
  "Karka",
  "Simha",
  "Kanya",
  "Tula",
  "Vrischika",
  "Dhanu",
  "Makara",
  "Kumbha",
  "Meena",
];
