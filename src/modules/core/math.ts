export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const norm360 = (x: number): number => ((x % 360) + 360) % 360;
export const mod = (a: number, n: number): number => ((a % n) + n) % n;

export const sinD = (x: number) => Math.sin(x * DEG);
export const cosD = (x: number) => Math.cos(x * DEG);
export const tanD = (x: number) => Math.tan(x * DEG);
export const atan2D = (y: number, x: number) => Math.atan2(y, x) * RAD;
export const asinD = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) * RAD;
export const acosD = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) * RAD;

/** Smallest angular distance between two longitudes (0..180). */
export const angDist = (a: number, b: number): number => {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
};

/** Format decimal degrees within a sign: 5°34'12" */
export const fmtDMS = (deg: number): string => {
  const d = Math.floor(deg);
  const mFloat = (deg - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  const [mm, ss] = s === 60 ? [m + 1, 0] : [m, s];
  return `${d}°${String(mm).padStart(2, "0")}'${String(ss).padStart(2, "0")}"`;
};

/**
 * Chronological Julian Day Number for a proleptic Gregorian civil date.
 * Fliegel & Van Flandern (1968) style integer algorithm.
 * 2000-01-01 -> 2451545.
 */
export function gregorianToJDN(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    day: e - Math.floor((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * Math.floor(m / 10),
    year: 100 * b + d - 4800 + Math.floor(m / 10),
  };
}

export const dateToJD = (d: Date): number => d.getTime() / 86400000 + 2440587.5;
export const jdToDate = (jd: number): Date => new Date((jd - 2440587.5) * 86400000);

/** Day of week for a JDN: 0 = Sunday ... 6 = Saturday */
export const weekdayFromJDN = (jdn: number): number => mod(jdn + 1, 7);

export const digitSum = (n: number): number =>
  String(Math.abs(n))
    .split("")
    .reduce((s, c) => s + Number(c), 0);
