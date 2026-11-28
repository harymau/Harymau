/**
 * Heuristic source classification. Category is a starting point that an admin
 * can override; it never upgrades a source to "verified" by itself.
 *
 * A Primary scientific/astronomical · B Official software/algorithm docs ·
 * C Academic/historical · D Established traditional reference ·
 * E General educational · F Community/informal
 */
export type SourceCategory = "A" | "B" | "C" | "D" | "E" | "F";

const RULES: { test: RegExp; category: SourceCategory; type: "primary" | "secondary"; note: string }[] = [
  { test: /(^|\.)(iau\.org|nasa\.gov|jpl\.nasa\.gov|usno\.navy\.mil|hko\.gov\.hk|pmo\.cas\.cn|nao\.ac\.jp|imcce\.fr)$/, category: "A", type: "primary", note: "Astronomical/governmental authority" },
  { test: /(^|\.)(github\.com|astro\.com|readthedocs\.io|npmjs\.com|pypi\.org)$/, category: "B", type: "primary", note: "Software or algorithm documentation" },
  { test: /(\.edu|\.ac\.[a-z]{2}|jstor\.org|doi\.org|springer\.com|cambridge\.org|oup\.com|brill\.com|archive\.org|persee\.fr|sciencedirect\.com)$/, category: "C", type: "secondary", note: "Academic or archival publisher" },
  { test: /(\.go\.id|kemdikbud|perpusnas|kebudayaan)/, category: "C", type: "secondary", note: "Government cultural institution" },
  { test: /(wikipedia\.org|britannica\.com)$/, category: "E", type: "secondary", note: "General reference (tertiary)" },
  { test: /(reddit\.com|quora\.com|facebook\.com|x\.com|twitter\.com|tiktok\.com|medium\.com|blogspot\.|wordpress\.com|kaskus)/, category: "F", type: "secondary", note: "Community or self-published" },
];

export interface SourceAssessment {
  category: SourceCategory;
  sourceType: "primary" | "secondary";
  score: number; // 0..100 heuristic, displayed with its factors
  factors: string[];
}

export function assessSource(url: string, meta: { publishedAt?: string | null; hasAuthor?: boolean; relevance?: number }): SourceAssessment {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const rule = RULES.find((r) => r.test.test(host));
  const category = rule?.category ?? "E";
  const factors: string[] = [rule ? rule.note : "Unclassified domain (defaults to E)"];
  let score = { A: 90, B: 80, C: 75, D: 65, E: 50, F: 20 }[category];
  if (meta.hasAuthor) { score += 5; factors.push("Named author"); }
  if (meta.publishedAt) {
    const age = (Date.now() - Date.parse(meta.publishedAt)) / (365.25 * 86400e3);
    factors.push(`Published ${meta.publishedAt.slice(0, 10)}`);
    if (age > 15 && category !== "C") { score -= 5; factors.push("Older than 15 years"); }
  } else factors.push("No publication date found");
  if (typeof meta.relevance === "number") { score += Math.round((meta.relevance - 0.5) * 10); factors.push(`Relevance ${meta.relevance.toFixed(2)}`); }
  if (url.startsWith("http://")) { score -= 5; factors.push("Not served over HTTPS"); }
  return { category, sourceType: rule?.type ?? "secondary", score: Math.max(0, Math.min(100, score)), factors };
}

/** Category F alone may never justify a calculation formula. */
export const canSupportFormula = (categories: SourceCategory[]) => categories.some((c) => c !== "F");
