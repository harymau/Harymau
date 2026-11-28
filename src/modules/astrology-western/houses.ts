import { acosD, asinD, atan2D, cosD, norm360, sinD, tanD } from "@/modules/core/math";

/** Ecliptic longitude of the point with right ascension `ra` (on the ecliptic). */
const raToEcliptic = (ra: number, eps: number) => norm360(atan2D(sinD(ra), cosD(ra) * cosD(eps)));

export function midheaven(ramc: number, eps: number): number {
  return norm360(atan2D(sinD(ramc), cosD(ramc) * cosD(eps)));
}

export function ascendant(ramc: number, eps: number, lat: number): number {
  return norm360(atan2D(-cosD(ramc), sinD(ramc) * cosD(eps) + tanD(lat) * sinD(eps)) + 180);
}

/**
 * Placidus cusps by iterative semi-arc trisection.
 * Returns null above the polar circles where Placidus is undefined.
 */
export function placidusCusps(ramc: number, eps: number, lat: number): number[] | null {
  if (Math.abs(lat) >= 90 - eps) return null;
  const asc = ascendant(ramc, eps, lat);
  const mc = midheaven(ramc, eps);

  const solve = (fraction: number, below: boolean): number | null => {
    // initial guess: proportional between MC/IC and ASC
    let lon = below ? norm360(mc + 180 - fraction * 60) : norm360(mc + fraction * 60);
    for (let i = 0; i < 60; i++) {
      const dec = asinD(sinD(eps) * sinD(lon));
      const x = -tanD(lat) * tanD(dec);
      if (x < -1 || x > 1) return null;
      const dsa = acosD(x); // diurnal semi-arc
      const nsa = 180 - dsa;
      const ra = below ? ramc + 180 - fraction * nsa : ramc + fraction * dsa;
      const next = raToEcliptic(ra, eps);
      if (Math.abs(next - lon) < 1e-9) return next;
      lon = next;
    }
    return lon;
  };

  const c11 = solve(1 / 3, false);
  const c12 = solve(2 / 3, false);
  const c2 = solve(2 / 3, true);
  const c3 = solve(1 / 3, true);
  if ([c11, c12, c2, c3].some((c) => c === null)) return null;
  const firstSix = [asc, c2!, c3!, norm360(mc + 180), norm360(c11! + 180), norm360(c12! + 180)];
  return [...firstSix, ...firstSix.map((c) => norm360(c + 180))];
}

export function wholeSignCusps(asc: number): number[] {
  const start = Math.floor(norm360(asc) / 30) * 30;
  return Array.from({ length: 12 }, (_, i) => norm360(start + i * 30));
}

/** 1-based house number of `lon` given 12 cusps (cusps[0] = house 1). */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const a = cusps[i];
    const b = cusps[(i + 1) % 12];
    const span = norm360(b - a);
    if (norm360(lon - a) < span) return i + 1;
  }
  return 1;
}
