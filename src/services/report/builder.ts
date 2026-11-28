import type { BirthInput, CalculationRun, SystemResult } from "@/modules/core/types";
import { SYSTEMS } from "@/modules/registry";
import { formatOffset } from "@/services/timezone";
import { SIGN_ELEMENT, SIGNS } from "@/modules/core/zodiac";
import type { WesternData } from "@/modules/astrology-western";
import type { BaziData } from "@/modules/bazi";
import type { JyotishData } from "@/modules/jyotish";
import type { NumerologyData } from "@/modules/numerology";
import type { ChineseZodiacData } from "@/modules/chinese-calendar/zodiac-system";
import type { YearlyAnalysis } from "@/modules/yearly";
import { ELEMENT_KEYWORDS, LIFE_PATH_KEYWORDS, SIGN_KEYWORDS, TEN_GOD_THEME } from "./glossary";
import { DISCLAIMER, SECTION_DEFS, type Report, type ReportCitation, type ReportSection, type ReportStatement } from "./types";

const calc = (text: string, systems: string[]): ReportStatement => ({ text, label: "CALCULATED", systems, citations: systems.map((s) => `method:${s}`) });
const unverified = (text: string, systems: string[]): ReportStatement => ({ text, label: "UNVERIFIED", systems, citations: [] });

export function methodologyCitations(): ReportCitation[] {
  const out: ReportCitation[] = [];
  for (const s of SYSTEMS) {
    out.push({ id: `method:${s.id}`, kind: "methodology", label: `${s.name} — methodology v${s.version}: ${s.methodology.summary}`, systemId: s.id, verification: "documented" });
    s.methodology.references.forEach((r, i) =>
      out.push({ id: `ref:${s.id}:${i}`, kind: "methodology", label: r.title + (r.note ? ` (${r.note})` : ""), url: r.url, systemId: s.id, verification: r.verification }),
    );
  }
  return out;
}

export interface BuildOptions {
  input: BirthInput;
  run: CalculationRun;
  yearly?: YearlyAnalysis | null;
  sources?: ReportCitation[];
  language?: "en" | "id";
}

/** Deterministic report skeleton built only from calculation results. */
export function buildBaseReport({ input, run, yearly, sources = [], language = "en" }: BuildOptions): Report {
  const r = (id: string) => run.results.find((x) => x.systemId === id) as SystemResult | undefined;
  const ok = (x?: SystemResult) => x && (x.status === "available" || x.status === "partial") && x.data;
  const S: Record<string, ReportStatement[]> = Object.fromEntries(SECTION_DEFS.map((d) => [d.key, []]));
  const tables: Record<string, ReportSection["table"]> = {};

  const w = r("western"), j = r("jyotish"), b = r("bazi"), n = r("numerology"), cz = r("chinese-zodiac");
  const wd = ok(w) ? (w!.data as WesternData) : null;
  const bd = ok(b) ? (b!.data as BaziData) : null;
  const jd = ok(j) ? (j!.data as JyotishData) : null;
  const nd = ok(n) ? (n!.data as NumerologyData) : null;
  const czd = ok(cz) ? (cz!.data as ChineseZodiacData) : null;

  // 1. Executive summary
  const available = run.results.filter((x) => x.status === "available" || x.status === "partial");
  S.executive_summary.push(calc(`${available.length} of ${run.results.length} systems could be calculated from the supplied data (data completeness ${run.completeness.score}/100 — a measure of coverage, not accuracy).`, []));
  for (const x of available.slice(0, 8)) S.executive_summary.push(calc(`${x.name}: ${x.summary}.`, [x.systemId]));

  // 2. Birth data
  S.birth_data.push(calc(`Local birth time ${input.date} ${input.time ?? "(time unknown)"} in ${input.timezone} (${formatOffset(run.context.offsetMinutes)} on that date, from the IANA historical time-zone database) = ${run.context.utcISO.replace("T", " ").slice(0, 16)} UTC.`, []));
  S.birth_data.push(calc(`Birth time accuracy: ${input.timeAccuracy}. Coordinates: ${input.latitude != null ? `${input.latitude.toFixed(4)}, ${input.longitude!.toFixed(4)}` : "not provided"}. Julian Day (UT) ${run.context.jdUT.toFixed(5)}.`, []));
  tables.birth_data = { columns: ["Field", "Present", "Why it matters"], rows: run.completeness.items.map((i) => [i.field, i.present ? "yes" : "no", i.why]) };

  // 3. Core identity
  if (wd) {
    S.core_identity.push(calc(`Western (tropical): Sun ${wd.points[0].formatted}, Moon ${wd.points[1].formatted}${wd.angles ? `, Ascendant ${wd.angles.ascendant.formatted}` : ""}.`, ["western"]));
    S.core_identity.push(unverified(`Commonly published keywords for a ${wd.points[0].sign} Sun: ${SIGN_KEYWORDS[wd.points[0].sign]}.`, ["western"]));
  }
  if (bd) {
    S.core_identity.push(calc(`BaZi Day Master: ${bd.dayMaster.polarity} ${bd.dayMaster.element} (${bd.dayMaster.stem}).`, ["bazi"]));
    S.core_identity.push(unverified(`Commonly published keywords for ${bd.dayMaster.element}: ${ELEMENT_KEYWORDS[bd.dayMaster.element]}.`, ["bazi"]));
  }
  if (jd) S.core_identity.push(calc(`Jyotish: Moon in ${jd.grahas[1].rashi}, nakshatra ${jd.moonNakshatra.name} pada ${jd.moonNakshatra.pada}${jd.lagna ? `, Lagna ${jd.lagna.rashi}` : ""}.`, ["jyotish"]));
  if (nd) {
    const lp = nd.pythagorean["Life Path"].value;
    S.core_identity.push(calc(`Pythagorean Life Path ${lp}, Expression ${nd.pythagorean.Expression.value}.`, ["numerology"]));
    S.core_identity.push(unverified(`Commonly published keywords for Life Path ${lp}: ${LIFE_PATH_KEYWORDS[lp] ?? "—"}.`, ["numerology"]));
  }
  const pr = r("primbon");
  if (ok(pr)) S.core_identity.push(calc(`Javanese weton: ${pr!.summary}.`, ["primbon"]));

  // 4–5. Personality & emotional
  if (wd) {
    const elems: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    wd.points.filter((p) => p.name !== "North Node").forEach((p) => (elems[SIGN_ELEMENT[SIGNS.indexOf(p.sign) % 4]] += 1));
    S.personality.push(calc(`Western element balance of the ten planets: ${Object.entries(elems).map(([k, v]) => `${k} ${v}`).join(", ")}.`, ["western"]));
    const tight = wd.aspects.filter((a) => a.orb < 3).slice(0, 6);
    if (tight.length) S.personality.push(calc(`Tightest aspects: ${tight.map((a) => `${a.a} ${a.type.toLowerCase()} ${a.b} (${a.orb}°)`).join("; ")}.`, ["western"]));
    S.emotional.push(calc(`Moon ${wd.points[1].formatted}${wd.points[1].house ? ` in house ${wd.points[1].house}` : ""}.`, ["western"]));
    S.emotional.push(unverified(`Commonly published keywords for a ${wd.points[1].sign} Moon: ${SIGN_KEYWORDS[wd.points[1].sign]}.`, ["western"]));
  }
  if (bd) S.personality.push(calc(`BaZi element count (stems + branches): ${Object.entries(bd.elementsVisible).map(([k, v]) => `${k} ${v}`).join(", ")}; with hidden stems weighted: ${Object.entries(bd.elementsWithHidden).map(([k, v]) => `${k} ${v}`).join(", ")}. No Yong Shen is declared.`, ["bazi"]));
  if (nd) S.emotional.push(calc(`Soul Urge ${nd.pythagorean["Soul Urge"].value}, Personality number ${nd.pythagorean.Personality.value}.`, ["numerology"]));
  const hd = r("human-design");
  if (ok(hd)) S.personality.push(calc(`Human Design (experimental, unvalidated): ${hd!.summary}.`, ["human-design"]));

  // 6–7. Career & finance
  if (wd?.angles) {
    S.career.push(calc(`Midheaven ${wd.angles.midheaven.formatted}; planets in the 10th house: ${wd.points.filter((p) => p.house === 10).map((p) => p.name).join(", ") || "none"}.`, ["western"]));
    S.finance.push(calc(`Planets in the 2nd house: ${wd.points.filter((p) => p.house === 2).map((p) => p.name).join(", ") || "none"}; 8th house: ${wd.points.filter((p) => p.house === 8).map((p) => p.name).join(", ") || "none"}.`, ["western"]));
  }
  if (bd) {
    const month = bd.pillars[1];
    S.career.push(calc(`BaZi month pillar ${month.name} (${month.hanzi}): stem Ten God ${month.stemTenGod}.`, ["bazi"]));
    const short = (s: string | null) => (s ?? "").split(" (")[0];
    S.career.push(unverified(`Ten God ${short(month.stemTenGod)} is commonly associated with ${TEN_GOD_THEME[short(month.stemTenGod)] ?? "—"}.`, ["bazi"]));
    const wealth = bd.pillars.flatMap((p) => [p.stemTenGod, ...p.hiddenStems.map((h) => h.tenGod)]).filter((t) => t && t.includes("Wealth")).length;
    S.finance.push(calc(`Wealth-star occurrences (Direct/Indirect Wealth, visible + hidden): ${wealth}.`, ["bazi"]));
  }
  const kua = r("kua");
  if (ok(kua)) S.career.push(calc(`Feng Shui Kua: ${kua!.summary}; favourable direction ${kua!.highlights["Best direction"]}.`, ["kua"]));

  // 8–9. Relationships, family
  if (wd?.angles) S.relationships.push(calc(`Descendant ${SIGNS[(SIGNS.indexOf(wd.angles.ascendant.sign) + 6) % 12]}; Venus ${wd.points[3].formatted}${wd.points[3].house ? ` (house ${wd.points[3].house})` : ""}.`, ["western"]));
  else if (wd) S.relationships.push(calc(`Venus ${wd.points[3].formatted}, Mars ${wd.points[4].formatted}.`, ["western"]));
  if (bd) S.relationships.push(calc(`BaZi spouse palace (day branch): ${bd.pillars[2].animal} (${bd.pillars[2].hanzi.slice(1)}).`, ["bazi"]));
  const zw = r("zi-wei");
  if (ok(zw)) {
    const pal = (zw!.data as { palaces: { palace: string; mainStars: string[] }[] }).palaces;
    const find = (k: string) => pal.find((p) => p.palace.startsWith(k));
    S.relationships.push(calc(`Zi Wei Spouse palace stars: ${find("Spouse")?.mainStars.join(", ") || "none (borrow opposite)"}.`, ["zi-wei"]));
    S.family_social.push(calc(`Zi Wei Parents palace: ${find("Parents")?.mainStars.join(", ") || "none"}; Siblings: ${find("Siblings")?.mainStars.join(", ") || "none"}; Friends: ${find("Friends")?.mainStars.join(", ") || "none"}.`, ["zi-wei"]));
  }
  if (bd) S.family_social.push(calc(`BaZi year pillar (ancestry/early environment in the tradition): ${bd.pillars[0].name} ${bd.pillars[0].hanzi}.`, ["bazi"]));

  // 10. Spiritual
  if (jd) S.spiritual.push(calc(`Ketu (south node) in ${jd.grahas.find((g) => g.name === "Ketu")!.rashi}; Jupiter in ${jd.grahas.find((g) => g.name === "Jupiter")!.rashi} (sidereal).`, ["jyotish"]));
  const my = r("mayan"), ta = r("tarot"), mp = r("moon-phase");
  if (ok(my)) S.spiritual.push(calc(`Maya Tzolk'in day: ${my!.highlights["Tzolk'in"]}.`, ["mayan"]));
  if (ok(ta)) S.spiritual.push(calc(`Tarot birth cards: ${ta!.summary}.`, ["tarot"]));
  if (ok(mp)) S.spiritual.push(calc(`Moon phase at birth: ${mp!.summary}.`, ["moon-phase"]));

  // 11–12
  if (bd) {
    const counts = bd.elementsWithHidden;
    const sorted = Object.entries(counts).sort((a, c) => c[1] - a[1]);
    S.strengths_challenges.push(calc(`Most represented BaZi element: ${sorted[0][0]} (${sorted[0][1]}); least: ${sorted[4][0]} (${sorted[4][1]}). Representation is not the same as strength analysis.`, ["bazi"]));
    if (bd.interactions.length) S.strengths_challenges.push(calc(`Chart interactions: ${bd.interactions.map((i) => `${i.kind} ${i.between} (${i.detail})`).join("; ")}.`, ["bazi"]));
  }
  if (nd) S.personal_development.push(calc(`Maturity number ${nd.pythagorean.Maturity.value}; Personal Year ${nd.cycles.year}: ${nd.cycles.personalYear}.`, ["numerology"]));
  if (jd?.dasha.current) S.personal_development.push(calc(`Vimshottari period in mid-${run.options.targetYear}: ${jd.dasha.current.maha} mahadasha / ${jd.dasha.current.antar} antardasha.`, ["jyotish"]));

  // 13. Yearly
  if (yearly) {
    S.yearly_cycles.push(calc(`Year ${yearly.year}: BaZi annual pillar ${yearly.bazi?.pillar} ${yearly.bazi?.hanzi} (${yearly.bazi?.tenGodStem} relative to the Day Master), Personal Year ${yearly.numerology.personalYear}, Nine Star Ki annual star ${yearly.nineStarKi.name}.`, ["bazi", "numerology", "nine-star-ki"]));
    if (yearly.transits.length) S.yearly_cycles.push(calc(`${yearly.transits.length} slow-planet transits within 1° this year, e.g. ${yearly.transits.slice(0, 4).map((t) => `${t.transiting} ${t.aspect} ${t.natal} (${t.exactDate})`).join("; ")}.`, ["western"]));
    tables.yearly_cycles = { columns: ["Date", "Event", "System"], rows: yearly.importantDates.slice(0, 25).map((d) => [d.date, d.label, d.system]) };
  }

  // 14. Cross-system
  tables.cross_system = { columns: ["System", "Status", "Key result"], rows: run.results.map((x) => [x.name, x.status, x.summary]) };
  if (wd && bd) S.cross_system.push(calc(`Western elements (Fire/Earth/Air/Water) and Chinese Five Phases (Wood/Fire/Earth/Metal/Water) are different classification schemes; overlapping names (Fire, Earth, Water) do not denote the same concept and are not merged.`, ["western", "bazi"]));
  if (wd && jd) S.cross_system.push(calc(`Tropical Sun ${wd.points[0].sign} vs sidereal Sun ${jd.grahas[0].sign}: the difference is the ayanamsa (${jd.ayanamsa.formatted}), a definitional choice, not a disagreement about the sky.`, ["western", "jyotish"]));

  // 15. Contradictions
  if (czd?.conventionsDiffer) S.contradictions.push(calc(`Chinese zodiac: Chinese New Year convention gives ${czd.lunarNewYearConvention.animal}, Li Chun convention gives ${czd.liChunConvention.animal}. Both are documented; BaZi uses Li Chun.`, ["chinese-zodiac", "bazi"]));
  if (wd && jd && wd.points[1].sign !== jd.grahas[1].sign) S.contradictions.push(calc(`Moon sign differs between tropical (${wd.points[1].sign}) and sidereal (${jd.grahas[1].sign}) zodiacs.`, ["western", "jyotish"]));
  const nsk = r("nine-star-ki");
  if (ok(kua) && ok(nsk) && kua!.highlights.Kua !== Number(String(nsk!.highlights["Main star"]).charAt(0))) S.contradictions.push(calc(`Feng Shui Kua (${kua!.highlights.Kua}) and Nine Star Ki main star (${nsk!.highlights["Main star"]}) differ because the formulas differ (sex-dependence and the 5 substitution).`, ["kua", "nine-star-ki"]));
  if (!S.contradictions.length) S.contradictions.push(calc("No convention conflicts were detected among the calculated systems.", []));

  // 16. Limitations
  for (const x of run.results) {
    if (x.status !== "available") S.limitations.push(calc(`${x.name}: status ${x.status.replace("_", " ")}${x.missing?.length ? ` — missing: ${x.missing.join(", ")}` : ""}.`, [x.systemId]));
    x.warnings.forEach((wn) => S.limitations.push(calc(`${x.name}: ${wn}`, [x.systemId])));
  }
  S.limitations.push(calc("Statements labelled UNVERIFIED are commonly published keywords that have not yet been linked to a verified source by the research engine.", []));

  // 17. References
  const citations = [...methodologyCitations(), ...sources];
  S.references.push(calc(`Engine v${run.engineVersion}; input hash ${run.inputHash.slice(0, 16)}…; ephemeris ${wd?.ephemeris.name ?? "Astronomy Engine"} ${wd?.ephemeris.version ?? ""}.`, []));

  const sections: ReportSection[] = SECTION_DEFS.map((d) => ({ ...d, statements: S[d.key], table: tables[d.key] }));
  return {
    title: `Birth Intelligence Report — ${input.preferredName || input.fullName}`,
    subject: input.fullName,
    generatedAt: new Date().toISOString(),
    engineVersion: run.engineVersion,
    inputHash: run.inputHash,
    language,
    ai: null,
    sections,
    citations,
    disclaimer: DISCLAIMER,
  };
}

/** Removes premium sections' content for unpaid viewers. */
export function redactPremium(report: Report): Report {
  return {
    ...report,
    sections: report.sections.map((s) => (s.premium ? { ...s, statements: s.statements.slice(0, 1), table: undefined } : s)),
  };
}
