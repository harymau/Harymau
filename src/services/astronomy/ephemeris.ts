/**
 * Thin, documented wrapper over Astronomy Engine (MIT, Don Cross).
 * https://github.com/cosinekitty/astronomy
 *
 * Accuracy: Astronomy Engine is based on VSOP87 / NOVAS-derived models and
 * documents ~1 arcminute accuracy for planets, which is adequate for sign,
 * degree, house and gate placement except at boundaries (flagged by modules).
 * Swiss Ephemeris was not used because of its AGPL / commercial licence; a
 * licensed adapter can be added behind the same functions.
 */
import * as A from "astronomy-engine";
import { norm360 } from "@/modules/core/math";

export const EPHEMERIS = {
  name: "Astronomy Engine",
  version: "2.1.19",
  frame: "Geocentric, apparent, true ecliptic & equinox of date",
  url: "https://github.com/cosinekitty/astronomy",
};

export type PlanetName =
  | "Sun"
  | "Moon"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto";

export const PLANETS: PlanetName[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

const bodyOf = (p: PlanetName): A.Body => A.Body[p];

/** Apparent geocentric ecliptic longitude (true equinox of date), degrees. */
export function eclipticLongitude(p: PlanetName, date: Date): number {
  if (p === "Sun") return norm360(A.SunPosition(date).elon);
  if (p === "Moon") return norm360(A.EclipticGeoMoon(date).lon);
  const vec = A.GeoVector(bodyOf(p), date, true);
  return norm360(A.Ecliptic(vec).elon);
}

export function eclipticLatitude(p: PlanetName, date: Date): number {
  if (p === "Sun") return A.SunPosition(date).elat;
  if (p === "Moon") return A.EclipticGeoMoon(date).lat;
  return A.Ecliptic(A.GeoVector(bodyOf(p), date, true)).elat;
}

/** Daily motion in degrees/day (central difference over ±12h). Negative = retrograde. */
export function longitudeSpeed(p: PlanetName, date: Date): number {
  const h = 12 * 3600 * 1000;
  const a = eclipticLongitude(p, new Date(date.getTime() - h));
  const b = eclipticLongitude(p, new Date(date.getTime() + h));
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** Julian centuries of TT since J2000 */
export function julianCenturiesTT(date: Date): number {
  return A.MakeTime(date).tt / 36525;
}

/** True obliquity of the ecliptic (degrees) and nutation in longitude (degrees). */
export function obliquityAndNutation(date: Date): { trueObliquity: number; meanObliquity: number; dpsiDeg: number } {
  const t = A.e_tilt(A.MakeTime(date));
  return { trueObliquity: t.tobl, meanObliquity: t.mobl, dpsiDeg: t.dpsi / 3600 };
}

/** Greenwich apparent sidereal time in degrees. */
export function gastDegrees(date: Date): number {
  return norm360(A.SiderealTime(date) * 15);
}

/**
 * Mean lunar ascending node (Meeus, Astronomical Algorithms, 2nd ed., eq. 47.7).
 */
export function meanNorthNode(date: Date): number {
  const T = julianCenturiesTT(date);
  return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
}

/** Next time (after `start`) the apparent Sun reaches `lon`. */
export function searchSunLongitude(lon: number, start: Date, limitDays = 400): Date | null {
  const r = A.SearchSunLongitude(norm360(lon), start, limitDays);
  return r ? r.date : null;
}

/** Moon phase angle (0 = new, 90 = first quarter, 180 = full). */
export function moonPhaseAngle(date: Date): number {
  return A.MoonPhase(date);
}

/** Next new moon at/after `start`. */
export function searchNewMoon(start: Date, limitDays = 40): Date | null {
  const r = A.SearchMoonPhase(0, start, limitDays);
  return r ? r.date : null;
}

/** Equation of time in minutes (apparent − mean solar time), via the Sun's RA. */
export function equationOfTimeMinutes(date: Date): number {
  const T = julianCenturiesTT(date);
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const eq = A.Equator(A.Body.Sun, date, new A.Observer(0, 0, 0), true, true);
  const ra = eq.ra * 15;
  const { dpsiDeg, trueObliquity } = obliquityAndNutation(date);
  let e = L0 - 0.0057183 - ra + dpsiDeg * Math.cos((trueObliquity * Math.PI) / 180);
  e = ((e + 180) % 360 + 360) % 360 - 180;
  return e * 4;
}
