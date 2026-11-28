import "server-only";
import { providerChain, type SearchHit } from "./providers";
import { assessSource } from "./evaluate";
import { fetchSource } from "./fetch-source";
import type { CalculationRun } from "@/modules/core/types";

export interface ResearchQuery {
  systemId: string;
  query: string;
  purpose: "methodology" | "interpretation";
}

/** Which references are needed for a calculation run. */
export function planQueries(run: CalculationRun, language: "en" | "id"): ResearchQuery[] {
  const q: ResearchQuery[] = [];
  const r = (id: string) => run.results.find((x) => x.systemId === id && (x.status === "available" || x.status === "partial"));
  const w = r("western");
  if (w) q.push({ systemId: "western", query: `${w.highlights.Sun?.toString().split(" ").pop()} Sun sign traditional meaning astrology history`, purpose: "interpretation" });
  const b = r("bazi");
  if (b) {
    q.push({ systemId: "bazi", query: "BaZi four pillars solar terms Li Chun month boundary methodology", purpose: "methodology" });
    q.push({ systemId: "bazi", query: `${String(b.highlights["Day Master"])} day master BaZi characteristics`, purpose: "interpretation" });
  }
  if (r("jyotish")) q.push({ systemId: "jyotish", query: "Lahiri ayanamsa definition Calendar Reform Committee 1955", purpose: "methodology" });
  if (r("primbon")) q.push({ systemId: "primbon", query: language === "id" ? "weton neptu primbon arti" : "Javanese weton neptu primbon meaning", purpose: "interpretation" });
  if (r("mayan")) q.push({ systemId: "mayan", query: "Maya calendar GMT correlation constant 584283", purpose: "methodology" });
  if (r("human-design")) q.push({ systemId: "human-design", query: "Human Design design date 88 degrees solar arc", purpose: "methodology" });
  return q;
}

export interface ResearchedSource {
  url: string;
  domain: string;
  title: string;
  author: string | null;
  publishedAt: string | null;
  excerpt: string;
  contentHash: string | null;
  httpStatus: number;
  category: string;
  sourceType: string;
  reliability: { score: number; factors: string[] };
  systemId: string;
  query: string;
  provider: string;
}

export async function runResearch(queries: ResearchQuery[], perQuery = 3): Promise<{ sources: ResearchedSource[]; log: string[] }> {
  const chain = providerChain();
  const log: string[] = [];
  if (!chain.length) return { sources: [], log: ["No search provider configured — research skipped; all interpretive claims remain UNVERIFIED."] };
  const seen = new Set<string>();
  const sources: ResearchedSource[] = [];
  for (const q of queries) {
    let hits: SearchHit[] = [];
    for (const p of chain) {
      try {
        hits = await p.search(q.query, perQuery + 2);
        log.push(`${p.id}: "${q.query}" → ${hits.length} hits`);
        break;
      } catch (e) {
        log.push(`${p.id} failed: ${(e as Error).message}; trying next provider`);
      }
    }
    for (const h of hits.slice(0, perQuery)) {
      const canonical = h.url.split("#")[0];
      if (seen.has(canonical)) continue; // duplicate detection
      seen.add(canonical);
      try {
        const f = await fetchSource(canonical, q.query);
        if ("blocked" in f) { log.push(`robots.txt disallows ${canonical}; skipped`); continue; }
        const a = assessSource(canonical, { publishedAt: f.publishedAt ?? h.publishedAt, hasAuthor: !!f.author });
        sources.push({
          url: canonical,
          domain: new URL(canonical).hostname.replace(/^www\./, ""),
          title: f.title ?? h.title,
          author: f.author,
          publishedAt: f.publishedAt ?? h.publishedAt ?? null,
          excerpt: f.excerpt || h.snippet.slice(0, 600),
          contentHash: f.contentHash,
          httpStatus: f.status,
          category: a.category,
          sourceType: a.sourceType,
          reliability: { score: a.score, factors: a.factors },
          systemId: q.systemId,
          query: q.query,
          provider: h.provider,
        });
      } catch (e) {
        log.push(`fetch failed for ${canonical}: ${(e as Error).message}`);
      }
    }
  }
  return { sources, log };
}

/** HEAD/GET check used by the scheduled broken-link job. */
export async function checkLink(url: string): Promise<{ status: number; broken: boolean }> {
  try {
    let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(10000) });
    if (res.status === 405 || res.status === 403) res = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10000) });
    return { status: res.status, broken: res.status >= 400 };
  } catch {
    return { status: 0, broken: true };
  }
}
