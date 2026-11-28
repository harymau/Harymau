/**
 * Shared Chinese calendrical primitives: stems, branches, sexagenary cycle,
 * solar terms (from the apparent solar longitude) and the lunisolar calendar
 * (new moons and principal terms evaluated in China Standard Time, UTC+8).
 */
import { mod } from "@/modules/core/math";
import { eclipticLongitude, searchNewMoon, searchSunLongitude } from "@/services/astronomy/ephemeris";

export const STEMS = ["Jia", "Yi", "Bing", "Ding", "Wu", "Ji", "Geng", "Xin", "Ren", "Gui"] as const;
export const STEMS_HANZI = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const BRANCHES = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"] as const;
export const BRANCHES_HANZI = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
export const ANIMALS = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
export const ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"] as const;
export type Element = (typeof ELEMENTS)[number];

export const stemElement = (s: number): Element => ELEMENTS[Math.floor(s / 2)];
export const stemPolarity = (s: number): "Yang" | "Yin" => (s % 2 === 0 ? "Yang" : "Yin");
export const BRANCH_ELEMENT: Element[] = ["Water", "Earth", "Wood", "Wood", "Earth", "Fire", "Fire", "Earth", "Metal", "Metal", "Earth", "Water"];
export const branchPolarity = (b: number): "Yang" | "Yin" => (b % 2 === 0 ? "Yang" : "Yin");

/** Sexagenary index (0 = Jia-Zi) from stem/branch indices. */
export const sexagenaryIndex = (stem: number, branch: number) => mod(6 * stem - 5 * branch, 60);

export interface Pillar {
  stem: number;
  branch: number;
  index: number;
  name: string;
  hanzi: string;
}
export const pillarFromIndex = (i: number): Pillar => {
  const idx = mod(i, 60);
  const stem = idx % 10;
  const branch = idx % 12;
  return { stem, branch, index: idx, name: `${STEMS[stem]} ${BRANCHES[branch]}`, hanzi: `${STEMS_HANZI[stem]}${BRANCHES_HANZI[branch]}` };
};

/** Day pillar from a chronological JDN. 2000-01-01 (JDN 2451545) = Wu-Wu (index 54). */
export const dayPillarFromJDN = (jdn: number) => pillarFromIndex(jdn + 49);

/** Year number in the solar (Li Chun) convention for a given instant. */
export function solarYear(utc: Date, civilYear: number): { year: number; liChun: Date } {
  // Li Chun = apparent solar longitude 315°, around Feb 3-5.
  const liChun = searchSunLongitude(315, new Date(Date.UTC(civilYear, 0, 1)), 60)!;
  return { year: utc < liChun ? civilYear - 1 : civilYear, liChun };
}

export const yearPillar = (solarYearNumber: number) => pillarFromIndex(solarYearNumber - 4);

/** Solar month index 0..11 (0 = Yin month starting at Li Chun, 315°). */
export function solarMonthIndex(utc: Date): number {
  const lon = eclipticLongitude("Sun", utc);
  return Math.floor(mod(lon - 315, 360) / 30);
}

/** Month pillar via the "Five Tigers" rule (五虎遁). */
export function monthPillar(yearStem: number, monthIdx: number): Pillar {
  const stemOfYin = mod(yearStem * 2 + 2, 10);
  const stem = mod(stemOfYin + monthIdx, 10);
  const branch = mod(2 + monthIdx, 12);
  return pillarFromIndex(sexagenaryIndex(stem, branch));
}

/** Hour branch: Zi = 23:00–00:59, Chou = 01:00–02:59, ... */
export const hourBranch = (hour: number, minute = 0) => Math.floor(mod(hour * 60 + minute + 60, 1440) / 120);

/** Hour pillar via the "Five Rats" rule (五鼠遁). */
export function hourPillar(dayStem: number, branch: number): Pillar {
  const stem = mod(dayStem * 2 + branch, 10);
  return pillarFromIndex(sexagenaryIndex(stem, branch));
}

/** The 12 "jie" (sectional) terms that open solar months: λ ≡ 15° (mod 30°). */
export const JIE_NAMES: Record<number, string> = {
  315: "Li Chun", 345: "Jing Zhe", 15: "Qing Ming", 45: "Li Xia", 75: "Mang Zhong", 105: "Xiao Shu",
  135: "Li Qiu", 165: "Bai Lu", 195: "Han Lu", 225: "Li Dong", 255: "Da Xue", 285: "Xiao Han",
};

/** Previous and next jie terms around an instant. */
export function surroundingJie(utc: Date): { prev: { at: Date; lon: number }; next: { at: Date; lon: number } } {
  const lon = eclipticLongitude("Sun", utc);
  const prevLon = mod(Math.floor((lon - 15) / 30) * 30 + 15, 360);
  const nextLon = mod(prevLon + 30, 360);
  const prev = searchSunLongitude(prevLon, new Date(utc.getTime() - 40 * 86400e3), 45)!;
  const next = searchSunLongitude(nextLon, utc, 45)!;
  return { prev: { at: prev, lon: prevLon }, next: { at: next, lon: nextLon } };
}

// ---------------------------------------------------------------------------
// Lunisolar calendar (农历), computed in UTC+8.
// ---------------------------------------------------------------------------
const CST = 8 * 60;
const cstDay = (d: Date) => Math.floor((d.getTime() + CST * 60000) / 86400000);

interface LunarMonth {
  startDay: number; // CST day number
  number: number; // 1..12
  leap: boolean;
}

/** New moon whose CST date is on or before the CST date of `d`. */
function newMoonOnOrBefore(d: Date): Date {
  let nm = searchNewMoon(new Date(d.getTime() - 31 * 86400e3), 40)!;
  let next = searchNewMoon(new Date(nm.getTime() + 86400e3), 40)!;
  while (cstDay(next) <= cstDay(d)) {
    nm = next;
    next = searchNewMoon(new Date(nm.getTime() + 86400e3), 40)!;
  }
  return nm;
}

const monthCache = new Map<number, LunarMonth[]>();

/** Months from the 11th month containing the winter solstice of y-1 up to (excluding) that of year y. */
function lunarMonthsBetweenSolstices(y: number): LunarMonth[] {
  const cached = monthCache.get(y);
  if (cached) return cached;
  const ws1 = searchSunLongitude(270, new Date(Date.UTC(y - 1, 11, 1)), 40)!;
  const ws2 = searchSunLongitude(270, new Date(Date.UTC(y, 11, 1)), 40)!;
  const m11a = newMoonOnOrBefore(ws1);
  const m11b = newMoonOnOrBefore(ws2);
  const starts: Date[] = [m11a];
  let cur = m11a;
  while (cstDay(cur) < cstDay(m11b)) {
    cur = searchNewMoon(new Date(cur.getTime() + 86400e3), 40)!;
    starts.push(cur);
  }
  // starts includes m11b as last element
  const monthCount = starts.length - 1;
  const leapYear = monthCount === 13;
  // principal terms (zhongqi) at multiples of 30°
  const hasZhongqi = (i: number): boolean => {
    const a = cstDay(starts[i]);
    const b = cstDay(starts[i + 1]);
    // find zhongqi after start
    const lonStart = eclipticLongitude("Sun", starts[i]);
    const target = mod(Math.ceil(lonStart / 30) * 30, 360);
    const z = searchSunLongitude(target, new Date(starts[i].getTime() - 2 * 86400e3), 40)!;
    const zd = cstDay(z);
    return zd >= a && zd < b;
  };
  const months: LunarMonth[] = [];
  let num = 11;
  let leapAssigned = false;
  for (let i = 0; i < monthCount; i++) {
    if (i === 0) {
      months.push({ startDay: cstDay(starts[0]), number: 11, leap: false });
      continue;
    }
    if (leapYear && !leapAssigned && !hasZhongqi(i)) {
      months.push({ startDay: cstDay(starts[i]), number: num, leap: true });
      leapAssigned = true;
      continue;
    }
    num = num === 12 ? 1 : num + 1;
    months.push({ startDay: cstDay(starts[i]), number: num, leap: false });
  }
  monthCache.set(y, months);
  return months;
}

export interface LunarDate {
  lunarYear: number; // Gregorian year in which this lunar year began
  month: number;
  leap: boolean;
  day: number;
  newYearDay: string; // ISO date of Chinese New Year starting lunarYear
}

/** Lunar date for a civil date (y, m, d) interpreted as a calendar date in the Chinese (UTC+8) calendar. */
export function lunarDate(year: number, month: number, day: number): LunarDate {
  const target = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  for (const y of [year, year + 1]) {
    const months = lunarMonthsBetweenSolstices(y);
    const nextStart = lunarMonthsBetweenSolstices(y + 1)[0].startDay;
    for (let i = 0; i < months.length; i++) {
      const s = months[i].startDay;
      const e = i + 1 < months.length ? months[i + 1].startDay : nextStart;
      if (target >= s && target < e) {
        const m = months[i];
        // Months 11 & 12 at the start of the list belong to lunar year y-1.
        const firstOne = months.findIndex((x) => x.number === 1 && !x.leap);
        const lunarYear = i < firstOne ? y - 1 : y;
        const nyIdx = lunarYear === y ? firstOne : -1;
        const nyDay =
          nyIdx >= 0
            ? months[nyIdx].startDay
            : (() => {
                const prev = lunarMonthsBetweenSolstices(y - 1);
                return prev[prev.findIndex((x) => x.number === 1 && !x.leap)].startDay;
              })();
        return {
          lunarYear,
          month: m.number,
          leap: m.leap,
          day: target - s + 1,
          newYearDay: new Date(nyDay * 86400000).toISOString().slice(0, 10),
        };
      }
    }
  }
  throw new Error("Lunar date not found");
}

/** Chinese New Year (CST date) of a Gregorian year. */
export function chineseNewYear(year: number): string {
  const months = lunarMonthsBetweenSolstices(year);
  const one = months.find((x) => x.number === 1 && !x.leap)!;
  return new Date(one.startDay * 86400000).toISOString().slice(0, 10);
}
