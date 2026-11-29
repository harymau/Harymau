// Small helpers shared by the engine and UI. No DOM access here.

/** Seeded PRNG (mulberry32) so tests can replay a life exactly. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const rint = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const chance = (rng, p) => rng() < p;

export function weightedPick(rng, items, weightOf) {
  const total = items.reduce((s, x) => s + Math.max(0, weightOf(x)), 0);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const x of items) {
    r -= Math.max(0, weightOf(x));
    if (r <= 0) return x;
  }
  return items[items.length - 1];
}

/** Rupiah formatting: Rp 850 rb, Rp 4,5 jt, Rp 1,2 M. */
export function rupiah(n) {
  const neg = n < 0;
  const v = Math.abs(n);
  let s;
  if (v >= 1e12) s = `${(v / 1e12).toFixed(1).replace(".", ",")} T`;
  else if (v >= 1e9) s = `${(v / 1e9).toFixed(1).replace(".", ",")} M`;
  else if (v >= 1e6) s = `${(v / 1e6).toFixed(1).replace(".", ",")} jt`;
  else if (v >= 1e3) s = `${Math.round(v / 1e3)} rb`;
  else s = `${Math.round(v)}`;
  return `${neg ? "-" : ""}Rp ${s.replace(",0 ", " ")}`;
}

let counter = 0;
export const uid = (prefix = "id") => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;
