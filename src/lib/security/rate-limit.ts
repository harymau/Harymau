import { ApiError } from "./http";

/**
 * Fixed-window in-memory limiter. Serverless instances do not share memory, so
 * this is a best-effort first line of defence; for strict global limits use a
 * shared store (e.g. Upstash Redis / Vercel KV) behind the same function.
 */
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  b.count++;
  if (b.count > limit) throw new ApiError(429, "rate_limited", `Terlalu banyak permintaan. Coba lagi dalam ${Math.ceil((b.reset - now) / 1000)} detik.`);
}

export const clientKey = (req: Request, userId?: string | null) =>
  userId ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
