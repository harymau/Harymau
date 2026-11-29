import type { BirthInput, CalculationRun, SystemResult } from "@/modules/core/types";
import { SYSTEMS } from "@/modules/registry";
import { formatOffset } from "@/services/timezone";
import { SIGN_ELEMENT, SIGNS } from "@/modules/core/zodiac";
import { eId, sId, pId, aId } from "@/modules/core/i18n";
import type { WesternData } from "@/modules/astrology-western";
import type { BaziData } from "@/modules/bazi";
import type { JyotishData } from "@/modules/jyotish";
import type { NumerologyData } from "@/modules/numerology";
import type { ChineseZodiacData } from "@/modules/chinese-calendar/zodiac-system";
import type { YearlyAnalysis } from "@/modules/yearly";
import { characterProfile } from "@/services/character";
import { ELEMENT_KEYWORDS, LIFE_PATH_KEYWORDS, SIGN_KEYWORDS, TEN_GOD_THEME } from "./glossary";
import { DISCLAIMER, SECTION_DEFS, type Report, type ReportCitation, type ReportSection, type ReportStatement } from "./types";

const calc = (text: string, systems: string[]): ReportStatement => ({ text, label: "CALCULATED", systems, citations: systems.map((s) => `method:${s}`) });
const unverified = (text: string, systems: string[]): ReportStatement => ({ text, label: "UNVERIFIED", systems, citations: [] });
const synth = (text: string, systems: string[]): ReportStatement => ({ text, label: "SYNTHESIS", systems, citations: systems.map((s) => `method:${s}`) });
const ELEMENT_ORDER = ["Fire", "Earth", "Air", "Water"];
const STATUS_ID: Record<string, string> = { available: "tersedia", partial: "sebagian", requires_data: "perlu data tambahan", research_required: "perlu riset", not_supported: "belum didukung" };

export function methodologyCitations(): ReportCitation[] {
  const out: ReportCitation[] = [];
  for (const s of SYSTEMS) {
    out.push({ id: `method:${s.id}`, kind: "methodology", label: `${s.name} — metodologi v${s.version}: ${s.methodology.summary}`, systemId: s.id, verification: "documented" });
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
  const S: Record<string, ReportStatement[]> = Object.fromEntries(SECTION_DEFS.map((d) => [d.key, []]));
  const tables: Record<string, ReportSection["table"]> = {};

  const w = r("western"), j = r("jyotish"), b = r("bazi"), n = r("numerology"), cz = r("chinese-zodiac");
  const wd = ok(w) ? (w!.data as WesternData) : null;
  const bd = ok(b) ? (b!.data as BaziData) : null;
  const jd = ok(j) ? (j!.data as JyotishData) : null;
  const nd = ok(n) ? (n!.data as NumerologyData) : null;
  const czd = ok(cz) ? (cz!.data as ChineseZodiacData) : null;

  // 0. Kesimpulan & gambaran karakter
  const ch = characterProfile(run);
  const chSystems = [...new Set(ch.contributions.map((c) => c.systemId))];
  S.conclusion.push(synth(`Arketipe: ${ch.archetype} — ${ch.tagline}.`, chSystems));
  S.conclusion.push(synth(ch.summary, chSystems));
  S.conclusion.push(synth(`Kekuatan yang menonjol: ${ch.strengths.join("; ")}.`, chSystems));
  S.conclusion.push(synth(`Ruang bertumbuh: ${ch.growth.join("; ")}.`, chSystems));
  S.conclusion.push(calc(`Dasar sintesis: ${ch.contributions.map((c) => c.factor).join("; ")}.`, chSystems));
  tables.conclusion = { columns: ["Dimensi", "Skor relatif"], rows: ch.scores.map((s) => [s.label, `${s.score}/100`]) };

  // 1. Ringkasan
  const available = run.results.filter((x) => x.status === "available" || x.status === "partial");
  S.executive_summary.push(calc(`${available.length} dari ${run.results.length} sistem dapat dihitung dari data yang diberikan (kelengkapan data ${run.completeness.score}/100 — ukuran cakupan, bukan akurasi).`, []));
  for (const x of available.slice(0, 8)) S.executive_summary.push(calc(`${x.name}: ${x.summary}.`, [x.systemId]));

  // 2. Data kelahiran
  S.birth_data.push(calc(`Waktu lahir lokal ${input.date} ${input.time ?? "(jam tidak diketahui)"} di zona ${input.timezone} (${formatOffset(run.context.offsetMinutes)} pada tanggal itu, dari basis data zona waktu historis IANA) = ${run.context.utcISO.replace("T", " ").slice(0, 16)} UTC.`, []));
  S.birth_data.push(calc(`Akurasi jam lahir: ${{ exact: "pasti", estimated: "perkiraan", unknown: "tidak diketahui" }[input.timeAccuracy]}. Koordinat: ${input.latitude != null ? `${input.latitude.toFixed(4)}, ${input.longitude!.toFixed(4)}` : "tidak diisi"}. Hari Julian (UT) ${run.context.jdUT.toFixed(5)}.`, []));
  tables.birth_data = { columns: ["Data", "Ada", "Mengapa penting"], rows: run.completeness.items.map((i) => [i.field, i.present ? "ya" : "tidak", i.why]) };

  // 3. Identitas inti
  if (wd) {
    S.core_identity.push(calc(`Astrologi Barat (tropis): Matahari ${wd.points[0].formatted}, Bulan ${wd.points[1].formatted}${wd.angles ? `, Ascendant ${wd.angles.ascendant.formatted}` : ""}.`, ["western"]));
    S.core_identity.push(unverified(`Kata kunci umum untuk Matahari di ${sId(wd.points[0].sign)}: ${SIGN_KEYWORDS[wd.points[0].sign]}.`, ["western"]));
  }
  if (bd) {
    S.core_identity.push(calc(`Day Master BaZi: ${bd.dayMaster.polarity} ${eId(bd.dayMaster.element)} (${bd.dayMaster.stem}).`, ["bazi"]));
    S.core_identity.push(unverified(`Kata kunci umum untuk unsur ${eId(bd.dayMaster.element)}: ${ELEMENT_KEYWORDS[bd.dayMaster.element]}.`, ["bazi"]));
  }
  if (jd) S.core_identity.push(calc(`Jyotish: Bulan di ${jd.grahas[1].rashi}, nakshatra ${jd.moonNakshatra.name} pada ${jd.moonNakshatra.pada}${jd.lagna ? `, Lagna ${jd.lagna.rashi}` : ""}.`, ["jyotish"]));
  if (nd) {
    const lp = nd.pythagorean["Life Path"].value;
    S.core_identity.push(calc(`Life Path (Pythagoras) ${lp}, Expression ${nd.pythagorean.Expression.value}.`, ["numerology"]));
    S.core_identity.push(unverified(`Kata kunci umum untuk Life Path ${lp}: ${LIFE_PATH_KEYWORDS[lp] ?? "—"}.`, ["numerology"]));
  }
  const pr = r("primbon");
  if (ok(pr)) S.core_identity.push(calc(`Weton Jawa: ${pr!.summary}.`, ["primbon"]));

  // 4–5. Kepribadian & emosi
  if (wd) {
    const elems: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    wd.points.filter((p) => p.name !== "North Node").forEach((p) => (elems[SIGN_ELEMENT[SIGNS.indexOf(p.sign) % 4]] += 1));
    S.personality.push(calc(`Sebaran unsur dari sepuluh planet (astrologi Barat): ${ELEMENT_ORDER.map((k) => `${eId(k)} ${elems[k]}`).join(", ")}.`, ["western"]));
    const tight = wd.aspects.filter((a) => a.orb < 3).slice(0, 6);
    if (tight.length) S.personality.push(calc(`Aspek paling rapat: ${tight.map((a) => `${pId(a.a)} ${a.type.toLowerCase()} ${pId(a.b)} (${a.orb}°)`).join("; ")}.`, ["western"]));
    S.emotional.push(calc(`Bulan ${wd.points[1].formatted}${wd.points[1].house ? ` di rumah ${wd.points[1].house}` : ""}.`, ["western"]));
    S.emotional.push(unverified(`Kata kunci umum untuk Bulan di ${sId(wd.points[1].sign)}: ${SIGN_KEYWORDS[wd.points[1].sign]}.`, ["western"]));
  }
  if (bd) S.personality.push(calc(`Jumlah unsur BaZi (batang + cabang): ${Object.entries(bd.elementsVisible).map(([k, v]) => `${eId(k)} ${v}`).join(", ")}; dengan batang tersembunyi: ${Object.entries(bd.elementsWithHidden).map(([k, v]) => `${eId(k)} ${v}`).join(", ")}. Yong Shen tidak ditetapkan.`, ["bazi"]));
  if (nd) S.emotional.push(calc(`Soul Urge ${nd.pythagorean["Soul Urge"].value}, angka Personality ${nd.pythagorean.Personality.value}.`, ["numerology"]));
  const hd = r("human-design");
  if (ok(hd)) S.personality.push(calc(`Human Design (eksperimental, belum divalidasi): ${hd!.summary}.`, ["human-design"]));

  // 6–7. Karier & keuangan
  if (wd?.angles) {
    S.career.push(calc(`Midheaven ${wd.angles.midheaven.formatted}; planet di rumah 10: ${wd.points.filter((p) => p.house === 10).map((p) => pId(p.name)).join(", ") || "tidak ada"}.`, ["western"]));
    S.finance.push(calc(`Planet di rumah 2: ${wd.points.filter((p) => p.house === 2).map((p) => pId(p.name)).join(", ") || "tidak ada"}; rumah 8: ${wd.points.filter((p) => p.house === 8).map((p) => pId(p.name)).join(", ") || "tidak ada"}.`, ["western"]));
  }
  if (bd) {
    const month = bd.pillars[1];
    S.career.push(calc(`Pilar bulan BaZi ${month.name} (${month.hanzi}): Ten God batang ${month.stemTenGod}.`, ["bazi"]));
    const short = (s: string | null) => (s ?? "").split(" (")[0];
    S.career.push(unverified(`Ten God ${short(month.stemTenGod)} umumnya dikaitkan dengan ${TEN_GOD_THEME[short(month.stemTenGod)] ?? "—"}.`, ["bazi"]));
    const wealth = bd.pillars.flatMap((p) => [p.stemTenGod, ...p.hiddenStems.map((h) => h.tenGod)]).filter((t) => t && t.includes("Wealth")).length;
    S.finance.push(calc(`Kemunculan bintang kekayaan (Direct/Indirect Wealth, terlihat + tersembunyi): ${wealth}.`, ["bazi"]));
  }
  const kua = r("kua");
  if (ok(kua)) S.career.push(calc(`Kua Feng Shui: ${kua!.summary}; arah terbaik ${kua!.highlights["Arah terbaik"]}.`, ["kua"]));

  // 8–9. Hubungan & keluarga
  if (wd?.angles) S.relationships.push(calc(`Descendant ${sId(SIGNS[(SIGNS.indexOf(wd.angles.ascendant.sign) + 6) % 12])}; Venus ${wd.points[3].formatted}${wd.points[3].house ? ` (rumah ${wd.points[3].house})` : ""}.`, ["western"]));
  else if (wd) S.relationships.push(calc(`Venus ${wd.points[3].formatted}, Mars ${wd.points[4].formatted}.`, ["western"]));
  if (bd) S.relationships.push(calc(`Istana pasangan BaZi (cabang hari): ${aId(bd.pillars[2].animal)} (${bd.pillars[2].hanzi.slice(1)}).`, ["bazi"]));
  const zw = r("zi-wei");
  if (ok(zw)) {
    const pal = (zw!.data as { palaces: { palace: string; mainStars: string[] }[] }).palaces;
    const find = (k: string) => pal.find((p) => p.palace.startsWith(k));
    S.relationships.push(calc(`Bintang di Istana Pasangan Zi Wei: ${find("Spouse")?.mainStars.join(", ") || "tidak ada (pinjam seberang)"}.`, ["zi-wei"]));
    S.family_social.push(calc(`Istana Orang Tua Zi Wei: ${find("Parents")?.mainStars.join(", ") || "tidak ada"}; Saudara: ${find("Siblings")?.mainStars.join(", ") || "tidak ada"}; Teman: ${find("Friends")?.mainStars.join(", ") || "tidak ada"}.`, ["zi-wei"]));
  }
  if (bd) S.family_social.push(calc(`Pilar tahun BaZi (leluhur/lingkungan awal dalam tradisi): ${bd.pillars[0].name} ${bd.pillars[0].hanzi}.`, ["bazi"]));

  // 10. Spiritual
  if (jd) S.spiritual.push(calc(`Ketu (titik simpul selatan) di ${jd.grahas.find((g) => g.name === "Ketu")!.rashi}; Yupiter di ${jd.grahas.find((g) => g.name === "Jupiter")!.rashi} (sidereal).`, ["jyotish"]));
  const my = r("mayan"), ta = r("tarot"), mp = r("moon-phase");
  if (ok(my)) S.spiritual.push(calc(`Hari Tzolk'in Maya: ${my!.highlights["Tzolk'in"]}.`, ["mayan"]));
  if (ok(ta)) S.spiritual.push(calc(`Kartu tarot kelahiran: ${ta!.summary}.`, ["tarot"]));
  if (ok(mp)) S.spiritual.push(calc(`Fase Bulan saat lahir: ${mp!.summary}.`, ["moon-phase"]));

  // 11–12
  if (bd) {
    const sorted = Object.entries(bd.elementsWithHidden).sort((a, c) => c[1] - a[1]);
    S.strengths_challenges.push(calc(`Unsur BaZi paling banyak: ${eId(sorted[0][0])} (${sorted[0][1]}); paling sedikit: ${eId(sorted[4][0])} (${sorted[4][1]}). Banyaknya unsur tidak sama dengan analisis kekuatan.`, ["bazi"]));
    if (bd.interactions.length) S.strengths_challenges.push(calc(`Interaksi dalam chart: ${bd.interactions.map((i) => `${i.kind} ${i.between} (${i.detail})`).join("; ")}.`, ["bazi"]));
  }
  S.strengths_challenges.push(synth(`Kekuatan menurut sintesis: ${ch.strengths.join("; ")}. Tantangan: ${ch.growth.join("; ")}.`, chSystems));
  if (nd) S.personal_development.push(calc(`Angka Maturity ${nd.pythagorean.Maturity.value}; Tahun Pribadi ${nd.cycles.year}: ${nd.cycles.personalYear}.`, ["numerology"]));
  if (jd?.dasha.current) S.personal_development.push(calc(`Periode Vimshottari pertengahan ${run.options.targetYear}: mahadasha ${jd.dasha.current.maha} / antardasha ${jd.dasha.current.antar}.`, ["jyotish"]));

  // 13. Tahunan
  if (yearly) {
    S.yearly_cycles.push(calc(`Tahun ${yearly.year}: pilar tahunan BaZi ${yearly.bazi?.pillar} ${yearly.bazi?.hanzi} (${yearly.bazi?.tenGodStem} terhadap Day Master), Tahun Pribadi ${yearly.numerology.personalYear}, bintang tahunan Nine Star Ki ${yearly.nineStarKi.name}.`, ["bazi", "numerology", "nine-star-ki"]));
    if (yearly.transits.length) S.yearly_cycles.push(calc(`${yearly.transits.length} transit planet lambat dalam orb 1° tahun ini, misalnya ${yearly.transits.slice(0, 4).map((t) => `${pId(t.transiting)} ${t.aspect} ${pId(t.natal)} (${t.exactDate})`).join("; ")}.`, ["western"]));
    tables.yearly_cycles = { columns: ["Tanggal", "Peristiwa", "Sistem"], rows: yearly.importantDates.slice(0, 25).map((d) => [d.date, d.label, d.system]) };
  }

  // 14. Antar-sistem
  tables.cross_system = { columns: ["Sistem", "Status", "Hasil utama"], rows: run.results.map((x) => [x.name, STATUS_ID[x.status], x.summary]) };
  if (wd && bd) S.cross_system.push(calc(`Unsur astrologi Barat (Api/Tanah/Udara/Air) dan Lima Unsur Tionghoa (Kayu/Api/Tanah/Logam/Air) adalah skema klasifikasi yang berbeda; nama yang sama (Api, Tanah, Air) tidak berarti konsep yang sama dan tidak digabungkan.`, ["western", "bazi"]));
  if (wd && jd) S.cross_system.push(calc(`Matahari tropis ${sId(wd.points[0].sign)} vs Matahari sidereal ${sId(jd.grahas[0].sign)}: perbedaannya adalah ayanamsa (${jd.ayanamsa.formatted}), sebuah pilihan definisi — bukan perbedaan pendapat tentang langit.`, ["western", "jyotish"]));

  // 15. Perbedaan
  if (czd?.conventionsDiffer) S.contradictions.push(calc(`Shio: konvensi Imlek menghasilkan ${aId(czd.lunarNewYearConvention.animal)}, konvensi Li Chun menghasilkan ${aId(czd.liChunConvention.animal)}. Keduanya terdokumentasi; BaZi memakai Li Chun.`, ["chinese-zodiac", "bazi"]));
  if (wd && jd && wd.points[1].sign !== jd.grahas[1].sign) S.contradictions.push(calc(`Zodiak Bulan berbeda antara zodiak tropis (${sId(wd.points[1].sign)}) dan sidereal (${sId(jd.grahas[1].sign)}).`, ["western", "jyotish"]));
  const nsk = r("nine-star-ki");
  if (ok(kua) && ok(nsk) && kua!.highlights.Kua !== Number(String(nsk!.highlights["Bintang utama"]).charAt(0))) S.contradictions.push(calc(`Kua Feng Shui (${kua!.highlights.Kua}) dan bintang utama Nine Star Ki (${nsk!.highlights["Bintang utama"]}) berbeda karena rumusnya berbeda (ketergantungan jenis kelamin dan substitusi angka 5).`, ["kua", "nine-star-ki"]));
  if (!S.contradictions.length) S.contradictions.push(calc("Tidak ditemukan pertentangan konvensi di antara sistem yang dihitung.", []));

  // 16. Batasan
  for (const x of run.results) {
    if (x.status !== "available") S.limitations.push(calc(`${x.name}: status ${STATUS_ID[x.status]}${x.missing?.length ? ` — belum ada: ${x.missing.join(", ")}` : ""}.`, [x.systemId]));
    x.warnings.forEach((wn) => S.limitations.push(calc(`${x.name}: ${wn}`, [x.systemId])));
  }
  S.limitations.push(calc("Pernyataan berlabel BELUM TERVERIFIKASI adalah kata kunci umum yang belum ditautkan ke sumber terverifikasi oleh mesin riset. Kesimpulan karakter berlabel SINTESIS: disusun dengan aturan transparan, bukan tes psikologi.", []));

  // 17. Referensi
  const citations = [...methodologyCitations(), ...sources];
  S.references.push(calc(`Mesin v${run.engineVersion}; hash input ${run.inputHash.slice(0, 16)}…; efemeris ${wd?.ephemeris.name ?? "Astronomy Engine"} ${wd?.ephemeris.version ?? ""}.`, []));

  const sections: ReportSection[] = SECTION_DEFS.map((d) => ({ ...d, statements: S[d.key], table: tables[d.key] }));
  return {
    title: `Laporan Birth Intelligence — ${input.preferredName || input.fullName}`,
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
