import { pId } from "./core/i18n";
const ASPECT_ID: Record<string, string> = { conjunction: "konjungsi", square: "kuadratur", trine: "trigon", opposition: "oposisi" };
import type { BirthInput, CalcOptions } from "./core/types";
import { DEFAULT_OPTIONS } from "./core/types";
import { angDist, norm360 } from "./core/math";
import { buildContext } from "./engine";
import { eclipticLongitude, searchSunLongitude, type PlanetName } from "@/services/astronomy/ephemeris";
import { westernAstrology, type WesternData } from "./astrology-western";
import { jyotish, type JyotishData, type DashaPeriod } from "./jyotish";
import { bazi, type BaziData, tenGod } from "./bazi";
import { yearPillar, solarYear, JIE_NAMES } from "./chinese-calendar";
import { personalYear, reduce } from "./numerology";
import { yearStar, monthStar, STAR_NAMES } from "./nine-star-ki";

export interface TransitHit {
  transiting: string;
  aspect: string;
  natal: string;
  exactDate: string;
  window: { from: string; to: string };
  minOrb: number;
}

export interface YearlyAnalysis {
  year: number;
  bazi: { pillar: string; hanzi: string; tenGodStem: string; liChun: string } | null;
  numerology: { personalYear: number; months: { month: number; value: number }[] };
  nineStarKi: { star: number; name: string; months: { month: number; star: number }[] };
  dasha: { maha: string; antar: string; from: string; to: string }[];
  transits: TransitHit[];
  solarReturn: string | null;
  importantDates: { date: string; label: string; system: string }[];
  methodology: string[];
}

const ASPECTS = [
  { name: "conjunction", angle: 0 },
  { name: "square", angle: 90 },
  { name: "trine", angle: 120 },
  { name: "opposition", angle: 180 },
];
const SLOW: PlanetName[] = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export function yearlyAnalysis(input: BirthInput, year: number, opts: Partial<CalcOptions> = {}): YearlyAnalysis {
  const options = { ...DEFAULT_OPTIONS, ...opts, targetYear: year };
  const ctx = buildContext(input, options);
  const en = options.lang === "en";
  const t = (id: string, e: string) => (en ? e : id);
  const pn = (x: string) => (en ? x : pId(x));
  const w = westernAstrology.calculate(ctx).data as WesternData;
  const natal: { name: string; lon: number }[] = [
    { name: "Sun", lon: w.points[0].longitude },
    { name: "Moon", lon: w.points[1].longitude },
    ...(w.angles ? [{ name: "Ascendant", lon: w.angles.ascendant.longitude }, { name: "Midheaven", lon: w.angles.midheaven.longitude }] : []),
  ];

  // Transits: daily sampling, orb 1°, exact date = day of minimum orb.
  const transits: TransitHit[] = [];
  const start = Date.UTC(year, 0, 1, 12);
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  for (const p of SLOW) {
    const lons = Array.from({ length: days }, (_, d) => eclipticLongitude(p, new Date(start + d * 86400000)));
    for (const n of natal) {
      if (!ctx.hasTime && n.name === "Moon") continue;
      for (const a of ASPECTS) {
        let inHit = false;
        let hit: TransitHit | null = null;
        lons.forEach((lon, d) => {
          const orb = Math.abs(angDist(lon, n.lon) - a.angle);
          const iso = new Date(start + d * 86400000).toISOString().slice(0, 10);
          if (orb <= 1) {
            if (!inHit) {
              hit = { transiting: p, aspect: a.name, natal: n.name, exactDate: iso, window: { from: iso, to: iso }, minOrb: orb };
              inHit = true;
            }
            hit!.window.to = iso;
            if (orb < hit!.minOrb) { hit!.minOrb = orb; hit!.exactDate = iso; }
          } else if (inHit) {
            transits.push(hit!);
            inHit = false;
          }
        });
        if (inHit && hit) transits.push(hit);
      }
    }
  }
  transits.sort((a, b) => a.exactDate.localeCompare(b.exactDate));
  transits.forEach((t) => (t.minOrb = Math.round(t.minOrb * 100) / 100));

  const sr = searchSunLongitude(norm360(w.points[0].longitude), new Date(Date.UTC(year, 0, 1)), 370);
  const solarReturn = sr && sr.getUTCFullYear() === year ? sr.toISOString() : null;

  const bz = bazi.calculate(ctx).data as BaziData;
  const ap = yearPillar(year);
  const lc = solarYear(new Date(Date.UTC(year, 6, 1)), year).liChun;

  const py = personalYear(ctx.local.month, ctx.local.day, year);
  const ys = yearStar(year);

  const jy = jyotish.calculate(ctx).data as JyotishData;
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const dasha: YearlyAnalysis["dasha"] = [];
  jy.dasha.mahadashas.forEach((m: DashaPeriod) =>
    m.children?.forEach((a) => {
      if (a.start <= to && a.end >= from) dasha.push({ maha: m.lord, antar: a.lord, from: a.start, to: a.end });
    }),
  );

  const importantDates: YearlyAnalysis["importantDates"] = [
    { date: lc.toISOString().slice(0, 10), label: t(`Li Chun — awal tahun BaZi/Nine Star Ki ${year}`, `Li Chun — start of the BaZi/Nine Star Ki year ${year}`), system: "bazi" },
    ...(solarReturn ? [{ date: solarReturn.slice(0, 10), label: t("Solar return (Matahari kembali ke posisi kelahiran)", "Solar return (Sun returns to its natal position)"), system: "western" }] : []),
    ...dasha.filter((d) => d.from >= from).map((d) => ({ date: d.from, label: t(`Mulai antardasha Vimshottari ${d.maha}/${d.antar}`, `Vimshottari antardasha begins ${d.maha}/${d.antar}`), system: "jyotish" })),
    ...transits.map((tr) => ({ date: tr.exactDate, label: `Transit ${pn(tr.transiting)} ${en ? tr.aspect.toLowerCase() : ASPECT_ID[tr.aspect] ?? tr.aspect} ${pn(tr.natal)} natal (orb ${tr.minOrb}°)`, system: "western" })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return {
    year,
    bazi: bz ? { pillar: ap.name, hanzi: ap.hanzi, tenGodStem: tenGod(bz.pillars[2].stem, ap.stem), liChun: lc.toISOString() } : null,
    numerology: { personalYear: py, months: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, value: reduce(py + reduce(i + 1, false), false) })) },
    nineStarKi: { star: ys, name: STAR_NAMES[ys].name, months: Array.from({ length: 12 }, (_, i) => ({ month: i, star: monthStar(ys, i) })) },
    dasha,
    transits,
    solarReturn,
    importantDates,
    methodology: en ? [
      "Transits: Jupiter–Pluto sampled daily at 12:00 UTC against natal Sun, Moon (if birth time is known), Ascendant and Midheaven; orb ≤ 1°; exact date = day of smallest orb.",
      "BaZi annual pillar from (year − 4) mod 60, valid from Li Chun.",
      "Personal Year = reduce(birth month) + reduce(birth day) + reduce(year), reduced to 1–9.",
      "Nine Star Ki annual star = (11 − year mod 9) mod 9; months counted from the Yin (Tiger) solar month.",
      `Solar months begin at the jie terms (${Object.values(JIE_NAMES).slice(0, 3).join(", ")} …).`,
      "Cycles describe symbolic timing within each tradition; they are not predictions of events.",
    ] : [
      "Transit: Yupiter–Pluto diambil sampel harian pukul 12.00 UTC terhadap Matahari, Bulan (jika jam lahir diketahui), Ascendant dan Midheaven natal; orb ≤ 1°; tanggal eksak = hari dengan orb terkecil.",
      "Pilar tahunan BaZi dari (tahun − 4) mod 60, berlaku sejak Li Chun.",
      "Tahun Pribadi = reduksi(bulan lahir) + reduksi(tanggal lahir) + reduksi(tahun), direduksi menjadi 1–9.",
      "Bintang tahunan Nine Star Ki = (11 − tahun mod 9) mod 9; bulan dihitung dari bulan matahari Yin (Macan).",
      `Bulan matahari dimulai pada musim jie (${Object.values(JIE_NAMES).slice(0, 3).join(", ")} …).`,
      "Siklus menggambarkan waktu simbolis dalam tiap tradisi; bukan ramalan peristiwa.",
    ],
  };
}
