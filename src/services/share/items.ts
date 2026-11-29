import type { CalculationRun } from "@/modules/core/types";
import { characterProfile } from "@/services/character";

export const SHARE_FORMATS = {
  story: { width: 1080, height: 1920, label: "Story 9:16", labelEn: "Story 9:16" },
  portrait: { width: 1080, height: 1350, label: "Post 4:5", labelEn: "Post 4:5" },
  square: { width: 1080, height: 1080, label: "Persegi 1:1", labelEn: "Square 1:1" },
} as const;
export type ShareFormat = keyof typeof SHARE_FORMATS;

export interface ShareCardData {
  title: string; // nickname or generic
  archetype: string;
  tagline: string;
  traits: { label: string; score: number }[];
  keywords: string[];
  strength: string;
  strengths: string[];
  elements: string | null;
  systemsCount: number;
}

/**
 * Privacy-safe content for a social card. Deliberately excludes anything that
 * could reveal the birth date: no zodiac/sidereal signs, Chinese animal, weton,
 * numbers tied to the date, names (unless a nickname is opted in) or places.
 */
export function shareCardData(run: CalculationRun, nickname?: string | null, lang: "id" | "en" = run.options.lang ?? "id"): ShareCardData {
  const c = characterProfile(run, lang);
  const en = lang === "en";
  const els = [c.dominantElement.western, c.dominantElement.bazi].filter(Boolean);
  return {
    title: nickname?.trim() ? (en ? `${nickname.trim().split(/\s+/)[0]}'s Character` : `Karakter ${nickname.trim().split(/\s+/)[0]}`) : en ? "My Character Portrait" : "Gambaran Karakterku",
    archetype: c.archetype,
    tagline: c.tagline,
    traits: c.scores.map((s) => ({ label: s.label, score: s.score })),
    keywords: c.keywords.slice(0, 4),
    strength: c.strengths[0],
    strengths: c.strengths,
    elements: els.length ? `${en ? "Dominant elements" : "Unsur dominan"}: ${[...new Set(els)].join(" · ")}` : null,
    systemsCount: new Set(c.contributions.map((x) => x.systemId)).size,
  };
}
