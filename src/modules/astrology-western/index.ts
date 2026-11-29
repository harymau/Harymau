import { sId, pId, tr, isEn } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { angDist, fmtDMS, norm360 } from "@/modules/core/math";
import { degInSign, RULERS, signOf, type SignName } from "@/modules/core/zodiac";
import {
  EPHEMERIS,
  PLANETS,
  eclipticLongitude,
  gastDegrees,
  longitudeSpeed,
  meanNorthNode,
  obliquityAndNutation,
  type PlanetName,
} from "@/services/astronomy/ephemeris";
import { ascendant, houseOf, midheaven, placidusCusps, wholeSignCusps } from "./houses";

export interface WesternPoint {
  name: string;
  longitude: number;
  sign: SignName;
  degree: number;
  formatted: string;
  speed?: number;
  retrograde?: boolean;
  house?: number;
}

export interface WesternAspect {
  a: string;
  b: string;
  type: string;
  exact: number;
  orb: number;
}

export interface WesternData {
  zodiac: "tropical";
  houseSystem: "placidus" | "whole_sign" | null;
  houseSystemRequested: string;
  points: WesternPoint[];
  angles: { ascendant: WesternPoint; midheaven: WesternPoint } | null;
  cusps: number[] | null;
  aspects: WesternAspect[];
  chartRuler: { traditional: string; modern?: string } | null;
  ephemeris: typeof EPHEMERIS;
  obliquity: number;
  localSiderealTime: number | null;
}

const ASPECTS = [
  { type: "Conjunction", angle: 0, orb: 8 },
  { type: "Sextile", angle: 60, orb: 5 },
  { type: "Square", angle: 90, orb: 7 },
  { type: "Trine", angle: 120, orb: 7 },
  { type: "Opposition", angle: 180, orb: 8 },
];

const point = (name: string, lon: number): WesternPoint => ({
  name,
  longitude: norm360(lon),
  sign: signOf(lon),
  degree: degInSign(lon),
  formatted: `${fmtDMS(degInSign(lon))} ${signOf(lon)}`,
});

export function computeAspects(points: { name: string; longitude: number }[]): WesternAspect[] {
  const out: WesternAspect[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = angDist(points[i].longitude, points[j].longitude);
      for (const a of ASPECTS) {
        const orb = Math.abs(d - a.angle);
        if (orb <= a.orb) {
          out.push({ a: points[i].name, b: points[j].name, type: a.type, exact: a.angle, orb: Math.round(orb * 100) / 100 });
        }
      }
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

export function planetaryPositions(date: Date): WesternPoint[] {
  const pts: WesternPoint[] = PLANETS.map((p: PlanetName) => {
    const lon = eclipticLongitude(p, date);
    const speed = longitudeSpeed(p, date);
    return { ...point(p, lon), speed, retrograde: p !== "Sun" && p !== "Moon" && speed < 0 };
  });
  const node = meanNorthNode(date);
  pts.push({ ...point("North Node", node), retrograde: true });
  return pts;
}

export const westernAstrology: SystemDefinition<WesternData> = {
  id: "western",
  name: "Astrologi Barat",
  family: "Astrologi",
  en: { name: "Western Astrology", family: "Astrology" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  optional: { time: true, location: true },
  methodology: {
    summary:
      "Tropical zodiac positions computed from an astronomical ephemeris for the birth instant (UTC), with houses from local sidereal time and geographic latitude.",
    conventions: [
      "Tropical zodiac (0° Aries = true vernal equinox of date).",
      "Geocentric apparent positions (light-time and aberration corrected).",
      "North Node: mean lunar node (Meeus eq. 47.7). True node not yet implemented.",
      "House systems: Placidus (default) and Whole Sign. Placidus falls back to Whole Sign above polar circles.",
      "Aspect orbs: conjunction/opposition 8°, square/trine 7°, sextile 5°.",
      "Chart ruler: traditional ruler of the Ascendant sign (modern co-ruler shown).",
    ],
    formula: [
      "LST = GAST + geographic longitude (east positive)",
      "MC = atan2(sin RAMC, cos RAMC · cos ε)",
      "ASC = atan2(−cos RAMC, sin RAMC · cos ε + tan φ · sin ε) + 180°",
      "Placidus: iterate RA = RAMC + f·DSA(δ) for 11th/12th and RA = RAMC + 180° − f·NSA(δ) for 2nd/3rd (f = 1/3, 2/3)",
    ],
    references: [
      { title: "Astronomy Engine (Don Cross) — source & documentation", url: EPHEMERIS.url, verification: "documented" },
      { title: "Meeus, J. Astronomical Algorithms, 2nd ed. (Willmann-Bell, 1998)", note: "Lunar node, obliquity, sidereal time", verification: "documented" },
    ],
    limitations: [
      "Ephemeris accuracy ≈ 1 arcminute; positions within 0°02' of a sign cusp are flagged.",
      "Without birth time, Moon sign may be ambiguous and angles/houses are not computed.",
    ],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const en = isEn(ctx);
    const warnings: string[] = [];
    const missing: string[] = [];
    const points = planetaryPositions(ctx.utc);
    const { trueObliquity } = obliquityAndNutation(ctx.utc);

    if (!ctx.hasTime) {
      missing.push("Ascendant", "Midheaven", t("Rumah (houses)", "Houses"), t("Penguasa chart", "Chart ruler"));
      // Moon moves ~13°/day: check whether its sign is constant across the day
      const start = new Date(ctx.utc.getTime() - 12 * 3600e3);
      const end = new Date(ctx.utc.getTime() + 12 * 3600e3);
      const s1 = signOf(eclipticLongitude("Moon", start));
      const s2 = signOf(eclipticLongitude("Moon", end));
      if (s1 !== s2) warnings.push(t(`Bulan berpindah zodiak pada tanggal ini (${sId(s1)} → ${sId(s2)}); zodiak Bulan tidak bisa dipastikan tanpa jam lahir.`, `Moon changes sign on this date (${s1} → ${s2}); the Moon sign cannot be determined without a birth time.`));
    }
    for (const p of points) {
      if (p.degree < 0.034 || p.degree > 29.966) warnings.push(t(`${pId(p.name)} berada kurang dari 2 menit busur dari batas zodiak; penentuan zodiaknya sensitif.`, `${p.name} is within 2 arcminutes of a sign boundary; sign assignment is sensitive.`));
    }

    let angles: WesternData["angles"] = null;
    let cusps: number[] | null = null;
    let houseSystem: WesternData["houseSystem"] = null;
    let lst: number | null = null;
    let chartRuler: WesternData["chartRuler"] = null;

    if (ctx.hasTime && ctx.hasLocation) {
      const lat = ctx.input.latitude!;
      const lon = ctx.input.longitude!;
      lst = norm360(gastDegrees(ctx.utc) + lon);
      const asc = ascendant(lst, trueObliquity, lat);
      const mc = midheaven(lst, trueObliquity);
      angles = { ascendant: point("Ascendant", asc), midheaven: point("Midheaven", mc) };
      if (ctx.options.houseSystem === "placidus") {
        cusps = placidusCusps(lst, trueObliquity, lat);
        houseSystem = "placidus";
        if (!cusps) {
          warnings.push(t("Placidus tidak terdefinisi di lintang ini; dipakai sistem Whole Sign.", "Placidus is undefined at this latitude; Whole Sign houses were used instead."));
          cusps = wholeSignCusps(asc);
          houseSystem = "whole_sign";
        }
      } else {
        cusps = wholeSignCusps(asc);
        houseSystem = "whole_sign";
      }
      for (const p of points) p.house = houseOf(p.longitude, cusps);
      chartRuler = RULERS[angles.ascendant.sign];
    } else if (ctx.hasTime && !ctx.hasLocation) {
      missing.push("Ascendant", "Midheaven", t("Rumah (butuh koordinat lahir)", "Houses (birth coordinates required)"));
    }

    const aspectPoints = [...points.filter((p) => p.name !== "North Node"), ...(angles ? [angles.ascendant, angles.midheaven] : [])];
    const aspects = computeAspects(aspectPoints);
    const sun = points[0];
    const moon = points[1];

    return {
      status: angles ? "available" : "partial",
      data: {
        zodiac: "tropical",
        houseSystem,
        houseSystemRequested: ctx.options.houseSystem,
        points,
        angles,
        cusps,
        aspects,
        chartRuler,
        ephemeris: EPHEMERIS,
        obliquity: trueObliquity,
        localSiderealTime: lst,
      },
      summary: en ? `Sun ${sun.sign}, Moon ${moon.sign}${angles ? `, Ascendant ${angles.ascendant.sign}` : ""}` : `Matahari ${sId(sun.sign)}, Bulan ${sId(moon.sign)}${angles ? `, Ascendant ${sId(angles.ascendant.sign)}` : ""}`,
      highlights: {
        [t("Matahari", "Sun")]: sun.formatted,
        [t("Bulan", "Moon")]: moon.formatted,
        ...(angles ? { Ascendant: angles.ascendant.formatted, Midheaven: angles.midheaven.formatted } : {}),
        ...(chartRuler ? { [t("Penguasa chart", "Chart ruler")]: chartRuler.traditional } : {}),
      },
      warnings,
      missing,
    };
  },
};
