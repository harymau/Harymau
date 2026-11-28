import "server-only";
import { createHash } from "node:crypto";

const UA = "BirthIntelligenceResearchBot/1.0 (+reference verification)";

/** Minimal robots.txt check for our user agent and "*". */
export async function robotsAllows(url: string): Promise<boolean> {
  const u = new URL(url);
  try {
    const res = await fetch(`${u.origin}/robots.txt`, { signal: AbortSignal.timeout(8000), headers: { "user-agent": UA } });
    if (!res.ok) return true;
    const lines = (await res.text()).split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim());
    let applies = false;
    const disallow: string[] = [];
    for (const l of lines) {
      const [k, ...rest] = l.split(":");
      const v = rest.join(":").trim();
      if (/^user-agent$/i.test(k)) applies = v === "*" || UA.toLowerCase().startsWith(v.toLowerCase());
      else if (applies && /^disallow$/i.test(k) && v) disallow.push(v);
    }
    return !disallow.some((p) => u.pathname.startsWith(p));
  } catch {
    return true;
  }
}

export interface FetchedSource {
  status: number;
  title: string | null;
  author: string | null;
  publishedAt: string | null;
  excerpt: string; // <= 600 chars of plain text, never the full article
  contentHash: string;
}

const meta = (html: string, name: string) =>
  new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i").exec(html)?.[1] ?? null;

export async function fetchSource(url: string, query: string): Promise<FetchedSource | { status: number; blocked: true }> {
  if (!(await robotsAllows(url))) return { status: 0, blocked: true };
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "user-agent": UA, accept: "text/html" }, redirect: "follow" });
  const html = (await res.text()).slice(0, 2_000_000);
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
  // choose the sentence window with most query-term overlap
  const terms = query.toLowerCase().split(/\W+/).filter((t) => t.length > 3);
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 40 && s.length < 400);
  let best = sentences[0] ?? "";
  let bestScore = -1;
  for (const s of sentences) {
    const lc = s.toLowerCase();
    const sc = terms.reduce((n, t) => n + (lc.includes(t) ? 1 : 0), 0);
    if (sc > bestScore) { best = s; bestScore = sc; }
  }
  return {
    status: res.status,
    title: /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? null,
    author: meta(html, "author"),
    publishedAt: meta(html, "article:published_time") ?? meta(html, "date"),
    excerpt: best.slice(0, 600),
    contentHash: createHash("sha256").update(text).digest("hex"),
  };
}
