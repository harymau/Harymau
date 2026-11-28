/**
 * Compact keyword glossary used ONLY when no AI provider is configured.
 * These are commonly published keywords; until the research engine links a
 * verified source they are labelled UNVERIFIED in reports.
 */
export const SIGN_KEYWORDS: Record<string, string> = {
  Aries: "initiative, directness, courage",
  Taurus: "steadiness, sensuality, persistence",
  Gemini: "curiosity, communication, versatility",
  Cancer: "care, belonging, emotional memory",
  Leo: "self-expression, warmth, leadership",
  Virgo: "analysis, service, craft",
  Libra: "balance, partnership, aesthetics",
  Scorpio: "intensity, depth, transformation",
  Sagittarius: "exploration, meaning, candour",
  Capricorn: "structure, ambition, responsibility",
  Aquarius: "independence, ideas, community",
  Pisces: "imagination, empathy, permeability",
};

export const ELEMENT_KEYWORDS: Record<string, string> = {
  Wood: "growth, planning, benevolence",
  Fire: "visibility, enthusiasm, propriety",
  Earth: "stability, reliability, nurturing",
  Metal: "definition, discipline, righteousness",
  Water: "adaptability, insight, wisdom",
};

export const LIFE_PATH_KEYWORDS: Record<number, string> = {
  1: "independence, initiative",
  2: "cooperation, sensitivity",
  3: "expression, creativity, communication",
  4: "structure, diligence",
  5: "freedom, change, experience",
  6: "responsibility, care, harmony",
  7: "analysis, introspection",
  8: "authority, material mastery",
  9: "compassion, completion",
  11: "intuition, inspiration (master number)",
  22: "large-scale building (master number)",
  33: "teaching, service (master number)",
};

export const TEN_GOD_THEME: Record<string, string> = {
  Friend: "peers and self-reliance",
  "Rob Wealth": "competition and shared resources",
  "Eating God": "creativity and enjoyment",
  "Hurting Officer": "unconventional expression",
  "Indirect Wealth": "opportunistic resources",
  "Direct Wealth": "steady earned resources",
  "Seven Killings": "pressure and challenge",
  "Direct Officer": "rules, status, responsibility",
  "Indirect Resource": "unconventional learning",
  "Direct Resource": "support, learning, protection",
};
