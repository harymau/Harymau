import { createHash } from "node:crypto";
import type {
  BirthInput,
  CalcContext,
  CalcOptions,
  CalculationRun,
  CompletenessReport,
  SystemDefinition,
  SystemResult,
} from "./core/types";
import { DEFAULT_OPTIONS } from "./core/types";
import { resolveBirthMoment } from "@/services/timezone";
import { dateToJD } from "./core/math";
import { SYSTEMS } from "./registry";
import { tr } from "./core/i18n";

export const ENGINE_VERSION = "1.0.0";

export function buildContext(input: BirthInput, options: CalcOptions, shiftMinutes = 0): CalcContext {
  const time = input.timeAccuracy === "unknown" ? null : input.time;
  const m = resolveBirthMoment(input.date, time, input.timezone);
  const utc = new Date(m.utc.getTime() + shiftMinutes * 60000);
  let local = m.local;
  let jdn = m.jdn;
  if (shiftMinutes) {
    const shifted = new Date(utc.getTime() + m.offsetMinutes * 60000);
    local = { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate(), hour: shifted.getUTCHours(), minute: shifted.getUTCMinutes() };
    jdn = m.jdn + Math.round((Date.UTC(local.year, local.month - 1, local.day) - Date.UTC(m.local.year, m.local.month - 1, m.local.day)) / 86400000);
  }
  return {
    input: { ...input, time },
    options,
    utc,
    jdUT: dateToJD(utc),
    local,
    offsetMinutes: m.offsetMinutes,
    jdn,
    hasTime: m.hasTime,
    hasLocation: input.latitude !== null && input.longitude !== null && Number.isFinite(input.latitude) && Number.isFinite(input.longitude),
  };
}

export function hashInput(input: BirthInput, options: CalcOptions): string {
  const { lang: _lang, ...calcOptions } = options; // display language never changes the calculation identity
  void _lang;
  const canonical = JSON.stringify({ engine: ENGINE_VERSION, input, options: calcOptions, systems: SYSTEMS.map((s) => `${s.id}@${s.version}`) });
  return createHash("sha256").update(canonical).digest("hex");
}

function runSystem(def: SystemDefinition, ctx: CalcContext): SystemResult {
  const t = tr(ctx);
  const en = ctx.options.lang === "en" && def.en;
  const base = { systemId: def.id, name: en ? def.en!.name : def.name, family: en ? def.en!.family : def.family, version: def.version };
  const missing: string[] = [];
  if (def.requires.time && !ctx.hasTime) missing.push(t("Jam lahir", "Birth time"));
  if (def.requires.location && !ctx.hasLocation) missing.push(t("Koordinat lahir", "Birth coordinates"));
  if (def.requires.sex && !ctx.input.sex) missing.push(t("Jenis kelamin (dibutuhkan rumus tradisional ini)", "Sex (required by this traditional formula)"));
  if (missing.length) {
    return { ...base, status: "requires_data", data: null, summary: `${t("Membutuhkan", "Requires")}: ${missing.join(", ")}`, highlights: {}, warnings: [], missing };
  }
  try {
    return { ...base, ...def.calculate(ctx) };
  } catch (e) {
    return {
      ...base,
      status: "not_supported",
      data: null,
      summary: t("Perhitungan gagal", "Calculation failed"),
      highlights: {},
      warnings: [`${t("Galat perhitungan", "Calculation error")}: ${(e as Error).message}`],
    };
  }
}

export function completeness(input: BirthInput, lang: "id" | "en" = "id"): CompletenessReport {
  const t = (id: string, en: string) => (lang === "en" ? en : id);
  const items = [
    { field: t("Nama lengkap sesuai akta", "Full legal name"), present: !!input.fullName.trim(), weight: 15, why: t("Numerologi dan sistem berbasis nama memakai setiap huruf nama resmi.", "Numerology and name-based systems use every letter of the legal name.") },
    { field: t("Tanggal lahir", "Date of birth"), present: !!input.date, weight: 25, why: t("Semua sistem membutuhkan tanggal lahir.", "Every system needs the civil birth date.") },
    { field: t("Jam lahir pasti", "Exact birth time"), present: input.timeAccuracy === "exact" && !!input.time, weight: 20, why: t("Ascendant, rumah, Lagna, pilar jam, Zi Wei dan Human Design bergantung pada menit kelahiran.", "Ascendant, houses, Lagna, hour pillar, Zi Wei and Human Design depend on the minute of birth.") },
    { field: t("Jam lahir (perkiraan)", "Birth time (estimated)"), present: input.timeAccuracy !== "unknown" && !!input.time, weight: 5, why: t("Perkiraan jam memungkinkan sistem berbasis waktu dihitung, dengan tanda tidak pasti.", "An estimate lets time-dependent systems run, flagged as uncertain.") },
    { field: t("Koordinat lahir", "Birth coordinates"), present: input.latitude !== null && input.longitude !== null, weight: 15, why: t("Lintang/bujur dibutuhkan untuk rumah, Lagna dan waktu matahari sejati.", "Latitude/longitude are needed for houses, Lagna and true solar time.") },
    { field: t("Zona waktu historis", "Historical time zone"), present: !!input.timezone, weight: 10, why: t("Mengubah jam lokal ke UTC dengan selisih waktu yang berlaku pada tanggal lahir.", "Converts local clock time to UTC using offsets valid on the birth date.") },
    { field: t("Jenis kelamin (hanya untuk metode tertentu)", "Sex (only for methods that require it)"), present: !!input.sex, weight: 10, why: t("Kua dan arah pilar keberuntungan memakai rumus tradisional berbasis jenis kelamin.", "Kua and luck-pillar direction use a traditional sex-dependent formula.") },
  ];
  const score = items.reduce((s, i) => s + (i.present ? i.weight : 0), 0);
  return {
    score,
    items,
    disclaimer: t("Kelengkapan menunjukkan berapa banyak sistem yang bisa dihitung. Ini bukan ukuran akurasi atau kebenaran tafsiran apa pun.", "Completeness measures how many systems can be calculated. It is not a measure of accuracy or validity of any interpretation."),
  };
}

export function calculateAll(input: BirthInput, partial: Partial<CalcOptions> = {}): CalculationRun {
  const options: CalcOptions = { ...DEFAULT_OPTIONS, ...partial };
  const ctx = buildContext(input, options);
  const results = SYSTEMS.map((def) => runSystem(def, ctx));

  // Sensitivity for estimated times: rerun at ±60 minutes and compare summaries.
  if (input.timeAccuracy === "estimated" && ctx.hasTime) {
    const minus = buildContext(input, options, -60);
    const plus = buildContext(input, options, 60);
    for (const r of results) {
      const def = SYSTEMS.find((d) => d.id === r.systemId)!;
      if (r.status === "requires_data") continue;
      const a = runSystem(def, minus).summary;
      const b = runSystem(def, plus).summary;
      if (a !== r.summary || b !== r.summary) {
        r.timeSensitive = true;
        r.warnings.push(options.lang === "en" ? `Time-sensitive: within ±60 min of the estimated time this result changes (e.g. "${a}" / "${b}").` : `Sensitif waktu: dalam ±60 menit dari jam perkiraan, hasil ini berubah (mis. "${a}" / "${b}").`);
      }
    }
  }

  return {
    engineVersion: ENGINE_VERSION,
    inputHash: hashInput(input, options),
    createdAt: new Date().toISOString(),
    context: {
      utc: ctx.utc,
      utcISO: ctx.utc.toISOString(),
      jdUT: ctx.jdUT,
      local: ctx.local,
      offsetMinutes: ctx.offsetMinutes,
      jdn: ctx.jdn,
      hasTime: ctx.hasTime,
      hasLocation: ctx.hasLocation,
    },
    options,
    results,
    completeness: completeness(input, options.lang),
  };
}
