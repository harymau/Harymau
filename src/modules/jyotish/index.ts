import { pId, tr } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { fmtDMS, norm360 } from "@/modules/core/math";
import { RASHIS, SIGNS, degInSign, signIndex } from "@/modules/core/zodiac";
import {
  PLANETS,
  eclipticLongitude,
  gastDegrees,
  julianCenturiesTT,
  longitudeSpeed,
  meanNorthNode,
  obliquityAndNutation,
} from "@/services/astronomy/ephemeris";
import { ascendant } from "@/modules/astrology-western/houses";

export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati",
];

export const DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"] as const;
export const DASHA_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};
const YEAR_DAYS = 365.25;
const NAK_SPAN = 360 / 27;

/** Lahiri (Chitrapaksha) ayanamsa: 23°15'00.658" at 1956-03-21 0h TT, advanced by IAU 2006 general precession in longitude. */
export function lahiriAyanamsa(date: Date): { mean: number; true: number } {
  const pA = (T: number) => 5028.796195 * T + 1.1054348 * T * T; // arcsec
  const T = julianCenturiesTT(date);
  const T0 = (2435553.5 - 2451545.0) / 36525;
  const mean = 23.250182778 + (pA(T) - pA(T0)) / 3600;
  const { dpsiDeg } = obliquityAndNutation(date);
  return { mean, true: mean + dpsiDeg };
}

export interface GrahaPosition {
  name: string;
  siderealLongitude: number;
  rashi: string;
  sign: string;
  degree: number;
  formatted: string;
  nakshatra: string;
  pada: number;
  house: number | null;
  navamsa: string;
  retrograde: boolean;
}

export interface DashaPeriod {
  lord: string;
  start: string;
  end: string;
  children?: DashaPeriod[];
}

export interface JyotishData {
  ayanamsa: { name: string; value: number; formatted: string };
  lagna: GrahaPosition | null;
  grahas: GrahaPosition[];
  moonNakshatra: { name: string; pada: number; lord: string; fractionElapsed: number };
  dasha: { balanceYears: number; mahadashas: DashaPeriod[]; current: { maha: string; antar: string; pratyantar: string } | null };
  houseSystem: "whole_sign";
}

const nakOf = (lon: number) => {
  const i = Math.floor(norm360(lon) / NAK_SPAN);
  const within = norm360(lon) - i * NAK_SPAN;
  return { index: i, name: NAKSHATRAS[i], pada: Math.floor(within / (NAK_SPAN / 4)) + 1, fraction: within / NAK_SPAN };
};

const navamsaSign = (lon: number) => SIGNS[Math.floor((norm360(lon) * 9) / 30) % 12];

const addYears = (d: Date, years: number) => new Date(d.getTime() + years * YEAR_DAYS * 86400000);
const iso = (d: Date) => d.toISOString().slice(0, 10);

function subPeriods(lord: string, start: Date, totalYears: number, depth: number): DashaPeriod[] {
  const startIdx = DASHA_ORDER.indexOf(lord as (typeof DASHA_ORDER)[number]);
  const out: DashaPeriod[] = [];
  let cursor = start;
  for (let k = 0; k < 9; k++) {
    const l = DASHA_ORDER[(startIdx + k) % 9];
    const yrs = (totalYears * DASHA_YEARS[l]) / 120;
    const end = addYears(cursor, yrs);
    out.push({ lord: l, start: iso(cursor), end: iso(end), children: depth > 1 ? subPeriods(l, cursor, yrs, depth - 1) : undefined });
    cursor = end;
  }
  return out;
}

export function vimshottari(moonSidereal: number, birth: Date) {
  const n = nakOf(moonSidereal);
  const lord = DASHA_ORDER[n.index % 9];
  const balanceYears = DASHA_YEARS[lord] * (1 - n.fraction);
  // The first mahadasha started before birth: back-date it so sub-periods are aligned.
  const firstStart = addYears(birth, -(DASHA_YEARS[lord] - balanceYears));
  const mahadashas: DashaPeriod[] = [];
  let cursor = firstStart;
  const lordIdx = DASHA_ORDER.indexOf(lord);
  for (let k = 0; k < 9; k++) {
    const l = DASHA_ORDER[(lordIdx + k) % 9];
    const end = addYears(cursor, DASHA_YEARS[l]);
    mahadashas.push({ lord: l, start: iso(cursor), end: iso(end), children: subPeriods(l, cursor, DASHA_YEARS[l], 2) });
    cursor = end;
  }
  return { lord, balanceYears, mahadashas, nak: n };
}

export function dashaAt(mahadashas: DashaPeriod[], when: Date) {
  const day = iso(when);
  const find = (ps?: DashaPeriod[]) => ps?.find((p) => p.start <= day && day < p.end);
  const m = find(mahadashas);
  const a = find(m?.children);
  const p = find(a?.children);
  return m && a && p ? { maha: m.lord, antar: a.lord, pratyantar: p.lord } : null;
}

export const jyotish: SystemDefinition<JyotishData> = {
  id: "jyotish",
  name: "Astrologi Weda (Jyotish)",
  family: "Astrologi",
  en: { name: "Vedic Astrology (Jyotish)", family: "Astrology" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  optional: { time: true, location: true },
  methodology: {
    summary:
      "Sidereal positions = tropical apparent positions minus the Lahiri (Chitrapaksha) ayanamsa. Nakshatra-based Vimshottari Dasha from the Moon's sidereal longitude.",
    conventions: [
      "Ayanamsa: Lahiri / Chitrapaksha, anchored at 23°15'00.658\" on 1956-03-21 (Indian Calendar Reform Committee), propagated with IAU 2006 precession; true (nutation-corrected) value applied to apparent positions.",
      "Houses: Whole Sign from Lagna (bhava = rashi).",
      "Rahu: mean node; Ketu = Rahu + 180°.",
      "Vimshottari Dasha year = 365.25 days (some schools use 360-day savana years).",
      "Navamsa (D9): sign = floor(λ × 9 / 30) mod 12 (Parashari).",
    ],
    formula: [
      "λ_sidereal = λ_tropical − ayanamsa",
      "Nakshatra = floor(λ_sid / 13°20'), Pada = floor(remainder / 3°20') + 1",
      "Dasha balance = (1 − fraction of nakshatra traversed) × years(lord)",
      "Antardasha(L, K) = years(L) × years(K) / 120",
    ],
    references: [
      { title: "Report of the Calendar Reform Committee, Government of India (1955)", note: "Origin of the Lahiri ayanamsa definition", verification: "pending" },
      { title: "Brihat Parashara Hora Shastra (classical text; Vimshottari Dasha, Navamsa)", verification: "pending" },
    ],
    limitations: [
      "Ayanamsa implementation differs from Swiss Ephemeris' Lahiri by a few arcseconds; nakshatra/pada boundaries within 0.05° are flagged.",
      "Without birth time, Lagna and houses are not computed and the Moon nakshatra may be ambiguous.",
    ],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const warnings: string[] = [];
    const missing: string[] = [];
    const ayan = lahiriAyanamsa(ctx.utc).true;
    const sid = (lon: number) => norm360(lon - ayan);

    let lagnaLon: number | null = null;
    if (ctx.hasTime && ctx.hasLocation) {
      const { trueObliquity } = obliquityAndNutation(ctx.utc);
      const lst = norm360(gastDegrees(ctx.utc) + ctx.input.longitude!);
      lagnaLon = sid(ascendant(lst, trueObliquity, ctx.input.latitude!));
    } else missing.push("Lagna", t("Bhava (rumah)", "Bhava (houses)"));

    const make = (name: string, lon: number, retro: boolean): GrahaPosition => {
      const n = nakOf(lon);
      const within = n.fraction * NAK_SPAN;
      if (within < 0.05 || NAK_SPAN - within < 0.05) warnings.push(t(`${pId(name)} berada dalam 0,05° dari batas nakshatra.`, `${name} is within 0.05° of a nakshatra boundary.`));
      return {
        name,
        siderealLongitude: lon,
        rashi: RASHIS[signIndex(lon)],
        sign: SIGNS[signIndex(lon)],
        degree: degInSign(lon),
        formatted: `${fmtDMS(degInSign(lon))} ${RASHIS[signIndex(lon)]}`,
        nakshatra: n.name,
        pada: n.pada,
        house: lagnaLon === null ? null : ((signIndex(lon) - signIndex(lagnaLon) + 12) % 12) + 1,
        navamsa: navamsaSign(lon),
        retrograde: retro,
      };
    };

    const grahaNames = PLANETS.filter((p) => !["Uranus", "Neptune", "Pluto"].includes(p));
    const grahas = grahaNames.map((p) => make(p, sid(eclipticLongitude(p, ctx.utc)), p !== "Sun" && p !== "Moon" && longitudeSpeed(p, ctx.utc) < 0));
    const rahu = sid(meanNorthNode(ctx.utc));
    grahas.push(make("Rahu", rahu, true), make("Ketu", norm360(rahu + 180), true));

    const moonSid = grahas[1].siderealLongitude;
    const v = vimshottari(moonSid, ctx.utc);
    const refDate = new Date(Date.UTC(ctx.options.targetYear, 6, 1));
    const current = dashaAt(v.mahadashas, refDate);
    if (!ctx.hasTime) warnings.push(t("Jam lahir tidak diketahui: posisi Bulan (dan saldo Dasha) memakai pukul 12.00 dan bisa meleset hingga ±6,5°.", "Birth time unknown: Moon position (and therefore Dasha balance) uses local noon and may be off by up to ±6.5°."));

    const lagna = lagnaLon === null ? null : make("Lagna", lagnaLon, false);
    return {
      status: lagna ? "available" : "partial",
      data: {
        ayanamsa: { name: "Lahiri (Chitrapaksha)", value: ayan, formatted: fmtDMS(ayan) },
        lagna,
        grahas,
        moonNakshatra: { name: v.nak.name, pada: v.nak.pada, lord: v.lord, fractionElapsed: v.nak.fraction },
        dasha: { balanceYears: v.balanceYears, mahadashas: v.mahadashas, current },
        houseSystem: "whole_sign",
      },
      summary: t(`Bulan ${grahas[1].rashi} di ${v.nak.name} pada ${v.nak.pada}${lagna ? `, Lagna ${lagna.rashi}` : ""}`, `Moon ${grahas[1].rashi} in ${v.nak.name} pada ${v.nak.pada}${lagna ? `, Lagna ${lagna.rashi}` : ""}`),
      highlights: {
        Lagna: lagna ? lagna.formatted : "—",
        Rashi: grahas[1].rashi,
        Nakshatra: `${v.nak.name} (pada ${v.nak.pada})`,
        [t("Dasha lahir", "Birth dasha")]: t(`${v.lord} (sisa ${v.balanceYears.toFixed(2)} th)`, `${v.lord} (balance ${v.balanceYears.toFixed(2)} y)`),
        ...(current ? { [t(`Periode 1 Jul ${ctx.options.targetYear}`, `Period on 1 Jul ${ctx.options.targetYear}`)]: `${current.maha} / ${current.antar} / ${current.pratyantar}` } : {}),
      },
      warnings,
      missing,
    };
  },
};
