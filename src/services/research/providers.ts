import "server-only";
import { env } from "@/config/env";

export interface SearchHit {
  title: string;
  url: string;
  snippet: string;
  publishedAt?: string | null;
  provider: string;
}

export interface SearchProvider {
  id: string;
  configured: boolean;
  docs: string;
  search(query: string, limit: number): Promise<SearchHit[]>;
}

async function getJSON(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return res.json();
}

export const braveProvider: SearchProvider = {
  id: "brave",
  configured: !!env.braveKey,
  docs: "https://api-dashboard.search.brave.com/app/documentation/web-search/get-started",
  async search(q, limit) {
    const d = await getJSON(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=${limit}`, {
      headers: { accept: "application/json", "x-subscription-token": env.braveKey! },
    });
    return (d.web?.results ?? []).map((r: { title: string; url: string; description?: string; page_age?: string }) => ({ title: r.title, url: r.url, snippet: r.description ?? "", publishedAt: r.page_age ?? null, provider: "brave" }));
  },
};

export const tavilyProvider: SearchProvider = {
  id: "tavily",
  configured: !!env.tavilyKey,
  docs: "https://docs.tavily.com/documentation/api-reference/endpoint/search",
  async search(q, limit) {
    const d = await getJSON("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.tavilyKey}` },
      body: JSON.stringify({ query: q, max_results: limit, search_depth: "basic" }),
    });
    return (d.results ?? []).map((r: { title: string; url: string; content?: string; published_date?: string }) => ({ title: r.title, url: r.url, snippet: r.content ?? "", publishedAt: r.published_date ?? null, provider: "tavily" }));
  },
};

/** Google Programmable Search Engine (Custom Search JSON API) — requires an engine id (cx) and billing for >100 queries/day. */
export const googleCseProvider: SearchProvider = {
  id: "google_cse",
  configured: !!(env.googleCseKey && env.googleCseId),
  docs: "https://developers.google.com/custom-search/v1/overview",
  async search(q, limit) {
    const d = await getJSON(`https://www.googleapis.com/customsearch/v1?key=${env.googleCseKey}&cx=${env.googleCseId}&num=${Math.min(limit, 10)}&q=${encodeURIComponent(q)}`);
    return (d.items ?? []).map((r: { title: string; link: string; snippet?: string }) => ({ title: r.title, url: r.link, snippet: r.snippet ?? "", provider: "google_cse" }));
  },
};

export const serpApiProvider: SearchProvider = {
  id: "serpapi",
  configured: !!env.serpApiKey,
  docs: "https://serpapi.com/search-api",
  async search(q, limit) {
    const d = await getJSON(`https://serpapi.com/search.json?engine=google&num=${limit}&q=${encodeURIComponent(q)}&api_key=${env.serpApiKey}`);
    return (d.organic_results ?? []).map((r: { title: string; link: string; snippet?: string; date?: string }) => ({ title: r.title, url: r.link, snippet: r.snippet ?? "", publishedAt: r.date ?? null, provider: "serpapi" }));
  },
};

export const SEARCH_PROVIDERS = [braveProvider, tavilyProvider, googleCseProvider, serpApiProvider];

/** Primary provider first, then configured fallbacks. */
export function providerChain(): SearchProvider[] {
  const primary = SEARCH_PROVIDERS.find((p) => p.id === env.researchPrimary);
  return [primary, ...SEARCH_PROVIDERS.filter((p) => p !== primary)].filter((p): p is SearchProvider => !!p && p.configured);
}
