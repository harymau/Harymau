import type { BirthInput, CalculationRun, SystemResult } from "@/modules/core/types";
import { SYSTEMS } from "@/modules/registry";
import { formatOffset } from "@/services/timezone";
import { SIGN_ELEMENT, SIGNS } from "@/modules/core/zodiac";
import { eL, sL, pL, aL } from "@/modules/core/i18n";
import type { WesternData } from "@/modules/astrology-western";
import type { BaziData } from "@/modules/bazi";
import type { JyotishData } from "@/modules/jyotish";
import type { NumerologyData } from "@/modules/numerology";
import type { ChineseZodiacData } from "@/modules/chinese-calendar/zodiac-system";
import type { YearlyAnalysis } from "@/modules/yearly";
import { characterProfile } from "@/services/character";
import { glossary } from "./glossary";
import { disclaimerFor, sectionTitle, SECTION_DEFS, type Report, type ReportCitation, type ReportSection, type ReportStatement } from "./types";

const calc = (text: string, systems: string[]): ReportStatement => ({ text, label: "CALCULATED", systems, citations: systems.map((s) => `method:${s}`) });
const unverified = (text: string, systems: string[]): ReportStatement => ({ text, label: "UNVERIFIED", systems, citations: [] });
const synth = (text: string, systems: string[]): ReportStatement => ({ text, label: "SYNTHESIS", systems, citations: systems.map((s) => `method:${s}`) });
const ELEMENT_ORDER = ["Fire", "Earth", "Air", "Water"];
const STATUS_ID: Record<string, string> = { available: "tersedia", partial: "sebagian", requires_data: "perlu data tambahan", research_required: "perlu riset", not_supported: "belum didukung" };
const STATUS_EN: Record<string, string> = { available: "available", partial: "partial", requires_data: "requires more data", research_required: "research required", not_supported: "not supported" };

export function methodologyCitations(lang: "id" | "en" = "id"): ReportCitation[] {
  const out: ReportCitation[] = [];
  for (const s of SYSTEMS) {
    out.push({ id: `method:${s.id}`, kind: "methodology", label: `${lang === "en" && s.en ? s.en.name : s.name} — ${lang === "en" ? "methodology" : "metodologi"} v${s.version}: ${s.methodology.summary}`, systemId: s.id, verification: "documented" });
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

/** Kerangka laporan deterministik yang hanya dibangun dari hasil perhitungan. */
export function buildBaseReport({ input, run, yearly, sources = [], language = "id" }: BuildOptions): Report {
  const r = (id: string) => run.results.find((x) => x.systemId === id) as SystemResult | undefined;
  const ok = (x?: SystemResult) => x && (x.status === "available" || x.status === "partial") && x.data;
  const en = language === "en";
  const t = (id: string, e: string) => (en ? e : id);
  const sId = (x: string) => sL(en, x), eId = (x: string) => eL(en, x), pId = (x: string) => pL(en, x), aId = (x: string) => aL(en, x);
  const G = glossary(language);
  const STATUS = en ? STATUS_EN : STATUS_ID;
  const none = t("tidak ada", "none");
  const S: Record<string, ReportStatement[]> = Object.fromEntries(SECTION_DEFS.map((d) => [d.key, []]));
  const tables: Record<string, ReportSection["table"]> = {};

  const w = r("western"), j = r("jyotish"), b = r("bazi"), n = r("numerology"), cz = r("chinese-zodiac");
  const wd = ok(w) ? (w!.data as WesternData) : null;
  const bd = ok(b) ? (b!.data as BaziData) : null;
  const jd = ok(j) ? (j!.data as JyotishData) : null;
  const nd = ok(n) ? (n!.data as NumerologyData) : null;
  const czd = ok(cz) ? (cz!.data as ChineseZodiacData) : null;

  // 0. Kesimpulan & gambaran karakter
  const ch = characterProfile(run, language);
  const chSystems = [...new Set(ch.contributions.map((c) => c.systemId))];
  S.conclusion.push(synth(`${t("Arketipe", "Archetype")}: ${ch.archetype} — ${ch.tagline}.`, chSystems));
  S.conclusion.push(synth(ch.summary, chSystems));
  S.conclusion.push(synth(`${t("Kekuatan yang menonjol", "Key strengths")}: ${ch.strengths.join("; ")}.`, chSystems));
  S.conclusion.push(synth(`${t("Ruang bertumbuh", "Room to grow")}: ${ch.growth.join("; ")}.`, chSystems));
  S.conclusion.push(calc(`${t("Dasar sintesis", "Basis of the synthesis")}: ${ch.contributions.map((c) => c.factor).join("; ")}.`, chSystems));
  tables.conclusion = { columns: [t("Dimensi", "Dimension"), t("Skor relatif", "Relative score")], rows: ch.scores.map((s) => [s.label, `${s.score}/100`]) };

  // 1. Ringkasan
  const available = run.results.filter((x) => x.status === "available" || x.status === "partial");
  S.executive_summary.push(calc(t(`${available.length} dari ${run.results.length} sistem dapat dihitung dari data yang diberikan (kelengkapan data ${run.completeness.score}/100 — ukuran cakupan, bukan akurasi).`, `${available.length} of ${run.results.length} systems could be calculated from the data provided (data completeness ${run.completeness.score}/100 — a coverage measure, not accuracy).`), []));
  for (const x of available.slice(0, 8)) S.executive_summary.push(calc(`${x.name}: ${x.summary}.`, [x.systemId]));

  // 2. Data kelahiran
  S.birth_data.push(calc(t(`Waktu lahir lokal ${input.date} ${input.time ?? "(jam tidak diketahui)"} di zona ${input.timezone} (${formatOffset(run.context.offsetMinutes)} pada tanggal itu, dari basis data zona waktu historis IANA) = ${run.context.utcISO.replace("T", " ").slice(0, 16)} UTC.`, `Local birth time ${input.date} ${input.time ?? "(time unknown)"} in zone ${input.timezone} (${formatOffset(run.context.offsetMinutes)} on that date, from the IANA historical time-zone database) = ${run.context.utcISO.replace("T", " ").slice(0, 16)} UTC.`), []));
  S.birth_data.push(calc(`${t("Akurasi jam lahir", "Birth-time accuracy")}: ${(en ? { exact: "exact", estimated: "estimated", unknown: "unknown" } : { exact: "pasti", estimated: "perkiraan", unknown: "tidak diketahui" })[input.timeAccuracy]}. ${t("Koordinat", "Coordinates")}: ${input.latitude != null ? `${input.latitude.toFixed(4)}, ${input.longitude!.toFixed(4)}` : t("tidak diisi", "not provided")}. ${t("Hari Julian", "Julian Day")} (UT) ${run.context.jdUT.toFixed(5)}.`, []));
  tables.birth_data = { columns: [t("Data", "Field"), t("Ada", "Present"), t("Mengapa penting", "Why it matters")], rows: run.completeness.items.map((i) => [i.field, i.present ? t("ya", "yes") : t("tidak", "no"), i.why]) };

  // 3. Identitas inti
  if (wd) {
    S.core_identity.push(calc(`${t("Astrologi Barat (tropis): Matahari", "Western astrology (tropical): Sun")} ${wd.points[0].formatted}, ${t("Bulan", "Moon")} ${wd.points[1].formatted}${wd.angles ? `, Ascendant ${wd.angles.ascendant.formatted}` : ""}.`, ["western"]));
    S.core_identity.push(unverified(`${t("Kata kunci umum untuk Matahari di", "Common keywords for the Sun in")} ${sId(wd.points[0].sign)}: ${G.SIGN[wd.points[0].sign]}.`, ["western"]));
  }
  if (bd) {
    S.core_identity.push(calc(`Day Master BaZi: ${bd.dayMaster.polarity} ${eId(bd.dayMaster.element)} (${bd.dayMaster.stem}).`, ["bazi"]));
    S.core_identity.push(unverified(`${t("Kata kunci umum untuk unsur", "Common keywords for the element")} ${eId(bd.dayMaster.element)}: ${G.ELEMENT[bd.dayMaster.element]}.`, ["bazi"]));
  }
  if (jd) S.core_identity.push(calc(`Jyotish: ${t("Bulan di", "Moon in")} ${jd.grahas[1].rashi}, nakshatra ${jd.moonNakshatra.name} ${t("pada", "in")} ${jd.moonNakshatra.pada}${jd.lagna ? `, Lagna ${jd.lagna.rashi}` : ""}.`, ["jyotish"]));
  if (nd) {
    const lp = nd.pythagorean["Life Path"].value;
    S.core_identity.push(calc(`Life Path (Pythagoras) ${lp}, Expression ${nd.pythagorean.Expression.value}.`, ["numerology"]));
    S.core_identity.push(unverified(`${t("Kata kunci umum untuk Life Path", "Common keywords for Life Path")} ${lp}: ${G.LIFE_PATH[lp] ?? "—"}.`, ["numerology"]));
  }
  const pr = r("primbon");
  if (ok(pr)) S.core_identity.push(calc(`${t("Weton Jawa", "Javanese weton")}: ${pr!.summary}.`, ["primbon"]));

  // 4–5. Kepribadian & emosi
  if (wd) {
    const elems: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    wd.points.filter((p) => p.name !== "North Node").forEach((p) => (elems[SIGN_ELEMENT[SIGNS.indexOf(p.sign) % 4]] += 1));
    S.personality.push(calc(`${t("Sebaran unsur dari sepuluh planet (astrologi Barat)", "Element spread of the ten planets (Western astrology)")}: ${ELEMENT_ORDER.map((k) => `${eId(k)} ${elems[k]}`).join(", ")}.`, ["western"]));
    const tight = wd.aspects.filter((a) => a.orb < 3).slice(0, 6);
    if (tight.length) S.personality.push(calc(`${t("Aspek paling rapat", "Tightest aspects")}: ${tight.map((a) => `${pId(a.a)} ${a.type.toLowerCase()} ${pId(a.b)} (${a.orb}°)`).join("; ")}.`, ["western"]));
    S.emotional.push(calc(`${t("Bulan", "Moon")} ${wd.points[1].formatted}${wd.points[1].house ? ` ${t("di rumah", "in house")} ${wd.points[1].house}` : ""}.`, ["western"]));
    S.emotional.push(unverified(`${t("Kata kunci umum untuk Bulan di", "Common keywords for the Moon in")} ${sId(wd.points[1].sign)}: ${G.SIGN[wd.points[1].sign]}.`, ["western"]));
  }
  if (bd) S.personality.push(calc(`${t("Jumlah unsur BaZi (batang + cabang)", "BaZi element count (stems + branches)")}: ${Object.entries(bd.elementsVisible).map(([k, v]) => `${eId(k)} ${v}`).join(", ")}; ${t("dengan batang tersembunyi", "with hidden stems")}: ${Object.entries(bd.elementsWithHidden).map(([k, v]) => `${eId(k)} ${v}`).join(", ")}. ${t("Yong Shen tidak ditetapkan.", "Yong Shen is not determined.")}`, ["bazi"]));
  if (nd) S.emotional.push(calc(`Soul Urge ${nd.pythagorean["Soul Urge"].value}, ${t("angka", "")} Personality ${nd.pythagorean.Personality.value}.`, ["numerology"]));
  const hd = r("human-design");
  if (ok(hd)) S.personality.push(calc(`Human Design (${t("eksperimental, belum divalidasi", "experimental, not validated")}): ${hd!.summary}.`, ["human-design"]));

  // 6–7. Karier & keuangan
  if (wd?.angles) {
    S.career.push(calc(`Midheaven ${wd.angles.midheaven.formatted}; ${t("planet di rumah 10", "planets in house 10")}: ${wd.points.filter((p) => p.house === 10).map((p) => pId(p.name)).join(", ") || none}.`, ["western"]));
    S.finance.push(calc(`${t("Planet di rumah 2", "Planets in house 2")}: ${wd.points.filter((p) => p.house === 2).map((p) => pId(p.name)).join(", ") || none}; ${t("rumah 8", "house 8")}: ${wd.points.filter((p) => p.house === 8).map((p) => pId(p.name)).join(", ") || none}.`, ["western"]));
  }
  if (bd) {
    const month = bd.pillars[1];
    S.career.push(calc(`${t("Pilar bulan BaZi", "BaZi month pillar")} ${month.name} (${month.hanzi}): ${t("Ten God batang", "stem Ten God")} ${month.stemTenGod}.`, ["bazi"]));
    const short = (s: string | null) => (s ?? "").split(" (")[0];
    S.career.push(unverified(`Ten God ${short(month.stemTenGod)} ${t("umumnya dikaitkan dengan", "is commonly associated with")} ${G.TEN_GOD[short(month.stemTenGod)] ?? "—"}.`, ["bazi"]));
    const wealth = bd.pillars.flatMap((p) => [p.stemTenGod, ...p.hiddenStems.map((h) => h.tenGod)]).filter((t) => t && t.includes("Wealth")).length;
    S.finance.push(calc(`${t("Kemunculan bintang kekayaan (Direct/Indirect Wealth, terlihat + tersembunyi)", "Wealth-star occurrences (Direct/Indirect Wealth, visible + hidden)")}: ${wealth}.`, ["bazi"]));
  }
  const kua = r("kua");
  if (ok(kua)) S.career.push(calc(`Kua Feng Shui: ${kua!.summary}; ${t("arah terbaik", "best direction")} ${kua!.highlights[t("Arah terbaik", "Best direction")]}.`, ["kua"]));

  // 8–9. Hubungan & keluarga
  if (wd?.angles) S.relationships.push(calc(`Descendant ${sId(SIGNS[(SIGNS.indexOf(wd.angles.ascendant.sign) + 6) % 12])}; Venus ${wd.points[3].formatted}${wd.points[3].house ? ` (${t("rumah", "house")} ${wd.points[3].house})` : ""}.`, ["western"]));
  else if (wd) S.relationships.push(calc(`Venus ${wd.points[3].formatted}, Mars ${wd.points[4].formatted}.`, ["western"]));
  if (bd) S.relationships.push(calc(`${t("Istana pasangan BaZi (cabang hari)", "BaZi spouse palace (day branch)")}: ${aId(bd.pillars[2].animal)} (${bd.pillars[2].hanzi.slice(1)}).`, ["bazi"]));
  const zw = r("zi-wei");
  if (ok(zw)) {
    const pal = (zw!.data as { palaces: { palace: string; mainStars: string[] }[] }).palaces;
    const find = (k: string) => pal.find((p) => p.palace.startsWith(k));
    S.relationships.push(calc(`${t("Bintang di Istana Pasangan Zi Wei", "Stars in the Zi Wei Spouse Palace")}: ${find("Spouse")?.mainStars.join(", ") || t("tidak ada (pinjam seberang)", "none (borrow opposite)")}.`, ["zi-wei"]));
    S.family_social.push(calc(`${t("Istana Orang Tua Zi Wei", "Zi Wei Parents Palace")}: ${find("Parents")?.mainStars.join(", ") || none}; ${t("Saudara", "Siblings")}: ${find("Siblings")?.mainStars.join(", ") || none}; ${t("Teman", "Friends")}: ${find("Friends")?.mainStars.join(", ") || none}.`, ["zi-wei"]));
  }
  if (bd) S.family_social.push(calc(`${t("Pilar tahun BaZi (leluhur/lingkungan awal dalam tradisi)", "BaZi year pillar (ancestry/early environment in the tradition)")}: ${bd.pillars[0].name} ${bd.pillars[0].hanzi}.`, ["bazi"]));

  // 10. Spiritual
  if (jd) S.spiritual.push(calc(`Ketu (${t("titik simpul selatan", "south node")}) ${t("di", "in")} ${jd.grahas.find((g) => g.name === "Ketu")!.rashi}; ${t("Yupiter di", "Jupiter in")} ${jd.grahas.find((g) => g.name === "Jupiter")!.rashi} (sidereal).`, ["jyotish"]));
  const my = r("mayan"), ta = r("tarot"), mp = r("moon-phase");
  if (ok(my)) S.spiritual.push(calc(`${t("Hari Tzolk'in Maya", "Maya Tzolk'in day")}: ${my!.highlights["Tzolk'in"]}.`, ["mayan"]));
  if (ok(ta)) S.spiritual.push(calc(`${t("Kartu tarot kelahiran", "Tarot birth card")}: ${ta!.summary}.`, ["tarot"]));
  if (ok(mp)) S.spiritual.push(calc(`${t("Fase Bulan saat lahir", "Moon phase at birth")}: ${mp!.summary}.`, ["moon-phase"]));

  // 11–12
  if (bd) {
    const sorted = Object.entries(bd.elementsWithHidden).sort((a, c) => c[1] - a[1]);
    S.strengths_challenges.push(calc(`${t("Unsur BaZi paling banyak", "Most frequent BaZi element")}: ${eId(sorted[0][0])} (${sorted[0][1]}); ${t("paling sedikit", "least frequent")}: ${eId(sorted[4][0])} (${sorted[4][1]}). ${t("Banyaknya unsur tidak sama dengan analisis kekuatan.", "Element count is not the same as a strength analysis.")}`, ["bazi"]));
    if (bd.interactions.length) S.strengths_challenges.push(calc(`${t("Interaksi dalam chart", "Interactions in the chart")}: ${bd.interactions.map((i) => `${i.kind} ${i.between} (${i.detail})`).join("; ")}.`, ["bazi"]));
  }
  S.strengths_challenges.push(synth(`${t("Kekuatan menurut sintesis", "Strengths according to the synthesis")}: ${ch.strengths.join("; ")}. ${t("Tantangan", "Challenges")}: ${ch.growth.join("; ")}.`, chSystems));
  if (nd) S.personal_development.push(calc(`Maturity ${nd.pythagorean.Maturity.value}; ${t("Tahun Pribadi", "Personal Year")} ${nd.cycles.year}: ${nd.cycles.personalYear}.`, ["numerology"]));
  if (jd?.dasha.current) S.personal_development.push(calc(`${t("Periode Vimshottari pertengahan", "Vimshottari period mid-")}${en ? "" : " "}${run.options.targetYear}: mahadasha ${jd.dasha.current.maha} / antardasha ${jd.dasha.current.antar}.`, ["jyotish"]));

  // 13. Tahunan
  if (yearly) {
    S.yearly_cycles.push(calc(t(`Tahun ${yearly.year}: pilar tahunan BaZi ${yearly.bazi?.pillar} ${yearly.bazi?.hanzi} (${yearly.bazi?.tenGodStem} terhadap Day Master), Tahun Pribadi ${yearly.numerology.personalYear}, bintang tahunan Nine Star Ki ${yearly.nineStarKi.name}.`, `Year ${yearly.year}: BaZi annual pillar ${yearly.bazi?.pillar} ${yearly.bazi?.hanzi} (${yearly.bazi?.tenGodStem} to the Day Master), Personal Year ${yearly.numerology.personalYear}, Nine Star Ki annual star ${yearly.nineStarKi.name}.`), ["bazi", "numerology", "nine-star-ki"]));
    if (yearly.transits.length) S.yearly_cycles.push(calc(`${yearly.transits.length} ${t("transit planet lambat dalam orb 1° tahun ini, misalnya", "slow-planet transits within a 1° orb this year, e.g.")} ${yearly.transits.slice(0, 4).map((t) => `${pId(t.transiting)} ${t.aspect} ${pId(t.natal)} (${t.exactDate})`).join("; ")}.`, ["western"]));
    tables.yearly_cycles = { columns: [t("Tanggal", "Date"), t("Peristiwa", "Event"), t("Sistem", "System")], rows: yearly.importantDates.slice(0, 25).map((d) => [d.date, d.label, d.system]) };
  }

  // 14. Antar-sistem
  tables.cross_system = { columns: [t("Sistem", "System"), "Status", t("Hasil utama", "Main result")], rows: run.results.map((x) => [x.name, STATUS[x.status], x.summary]) };
  if (wd && bd) S.cross_system.push(calc(t("Unsur astrologi Barat (Api/Tanah/Udara/Air) dan Lima Unsur Tionghoa (Kayu/Api/Tanah/Logam/Air) adalah skema klasifikasi yang berbeda; nama yang sama (Api, Tanah, Air) tidak berarti konsep yang sama dan tidak digabungkan.", "Western elements (Fire/Earth/Air/Water) and the Chinese Five Phases (Wood/Fire/Earth/Metal/Water) are different classification schemes; shared names (Fire, Earth, Water) do not mean the same concept and are not merged."), ["western", "bazi"]));
  if (wd && jd) S.cross_system.push(calc(t(`Matahari tropis ${sId(wd.points[0].sign)} vs Matahari sidereal ${sId(jd.grahas[0].sign)}: perbedaannya adalah ayanamsa (${jd.ayanamsa.formatted}), sebuah pilihan definisi — bukan perbedaan pendapat tentang langit.`, `Tropical Sun ${wd.points[0].sign} vs sidereal Sun ${jd.grahas[0].sign}: the difference is the ayanamsa (${jd.ayanamsa.formatted}), a definitional choice — not a disagreement about the sky.`), ["western", "jyotish"]));

  // 15. Perbedaan
  if (czd?.conventionsDiffer) S.contradictions.push(calc(t(`Shio: konvensi Imlek menghasilkan ${aId(czd.lunarNewYearConvention.animal)}, konvensi Li Chun menghasilkan ${aId(czd.liChunConvention.animal)}. Keduanya terdokumentasi; BaZi memakai Li Chun.`, `Chinese zodiac: the Lunar New Year convention gives ${czd.lunarNewYearConvention.animal}, the Li Chun convention gives ${czd.liChunConvention.animal}. Both are documented; BaZi uses Li Chun.`), ["chinese-zodiac", "bazi"]));
  if (wd && jd && wd.points[1].sign !== jd.grahas[1].sign) S.contradictions.push(calc(t(`Zodiak Bulan berbeda antara zodiak tropis (${sId(wd.points[1].sign)}) dan sidereal (${sId(jd.grahas[1].sign)}).`, `The Moon sign differs between the tropical (${wd.points[1].sign}) and sidereal (${jd.grahas[1].sign}) zodiacs.`), ["western", "jyotish"]));
  const nsk = r("nine-star-ki");
  if (ok(kua) && ok(nsk) && kua!.highlights.Kua !== Number(String(nsk!.highlights[t("Bintang utama", "Main star")]).charAt(0))) S.contradictions.push(calc(t(`Kua Feng Shui (${kua!.highlights.Kua}) dan bintang utama Nine Star Ki (${nsk!.highlights["Bintang utama"]}) berbeda karena rumusnya berbeda (ketergantungan jenis kelamin dan substitusi angka 5).`, `Feng Shui Kua (${kua!.highlights.Kua}) and the Nine Star Ki main star (${nsk!.highlights["Main star"]}) differ because the formulas differ (sex dependence and substitution of 5).`), ["kua", "nine-star-ki"]));
  if (!S.contradictions.length) S.contradictions.push(calc(t("Tidak ditemukan pertentangan konvensi di antara sistem yang dihitung.", "No convention conflicts were found among the calculated systems."), []));

  // 16. Batasan
  for (const x of run.results) {
    if (x.status !== "available") S.limitations.push(calc(`${x.name}: status ${STATUS[x.status]}${x.missing?.length ? ` — ${t("belum ada", "missing")}: ${x.missing.join(", ")}` : ""}.`, [x.systemId]));
    x.warnings.forEach((wn) => S.limitations.push(calc(`${x.name}: ${wn}`, [x.systemId])));
  }
  S.limitations.push(calc(t("Pernyataan berlabel BELUM TERVERIFIKASI adalah kata kunci umum yang belum ditautkan ke sumber terverifikasi oleh mesin riset. Kesimpulan karakter berlabel SINTESIS: disusun dengan aturan transparan, bukan tes psikologi.", "Statements labelled UNVERIFIED are common keywords not yet linked to a verified source by the research engine. The character conclusion is labelled SYNTHESIS: built with transparent rules, not a psychological test."), []));

  // 17. Referensi
  const citations = [...methodologyCitations(language), ...sources];
  S.references.push(calc(`${t("Mesin", "Engine")} v${run.engineVersion}; ${t("hash input", "input hash")} ${run.inputHash.slice(0, 16)}…; ${t("efemeris", "ephemeris")} ${wd?.ephemeris.name ?? "Astronomy Engine"} ${wd?.ephemeris.version ?? ""}.`, []));

  const sections: ReportSection[] = SECTION_DEFS.map((d) => ({ key: d.key, title: sectionTitle(d, language), statements: S[d.key], table: tables[d.key] }));
  return {
    title: `${t("Laporan Birth Intelligence", "Birth Intelligence Report")} — ${input.preferredName || input.fullName}`,
    subject: input.fullName,
    generatedAt: new Date().toISOString(),
    engineVersion: run.engineVersion,
    inputHash: run.inputHash,
    language,
    ai: null,
    sections,
    citations,
    disclaimer: disclaimerFor(language),
  };
}
