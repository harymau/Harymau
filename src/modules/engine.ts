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
  const canonical = JSON.stringify({ engine: ENGINE_VERSION, input, options, systems: SYSTEMS.map((s) => `${s.id}@${s.version}`) });
  return createHash("sha256").update(canonical).digest("hex");
}

function runSystem(def: SystemDefinition, ctx: CalcContext): SystemResult {
  const base = { systemId: def.id, name: def.name, family: def.family, version: def.version };
  const missing: string[] = [];
  if (def.requires.time && !ctx.hasTime) missing.push("Jam lahir");
  if (def.requires.location && !ctx.hasLocation) missing.push("Koordinat lahir");
  if (def.requires.sex && !ctx.input.sex) missing.push("Jenis kelamin (dibutuhkan rumus tradisional ini)");
  if (missing.length) {
    return { ...base, status: "requires_data", data: null, summary: `Membutuhkan: ${missing.join(", ")}`, highlights: {}, warnings: [], missing };
  }
  try {
    return { ...base, ...def.calculate(ctx) };
  } catch (e) {
    return {
      ...base,
      status: "not_supported",
      data: null,
      summary: "Perhitungan gagal",
      highlights: {},
      warnings: [`Galat perhitungan: ${(e as Error).message}`],
    };
  }
}

export function completeness(input: BirthInput): CompletenessReport {
  const items = [
    { field: "Nama lengkap sesuai akta", present: !!input.fullName.trim(), weight: 15, why: "Numerologi dan sistem berbasis nama memakai setiap huruf nama resmi." },
    { field: "Tanggal lahir", present: !!input.date, weight: 25, why: "Semua sistem membutuhkan tanggal lahir." },
    { field: "Jam lahir pasti", present: input.timeAccuracy === "exact" && !!input.time, weight: 20, why: "Ascendant, rumah, Lagna, pilar jam, Zi Wei dan Human Design bergantung pada menit kelahiran." },
    { field: "Jam lahir (perkiraan)", present: input.timeAccuracy !== "unknown" && !!input.time, weight: 5, why: "Perkiraan jam memungkinkan sistem berbasis waktu dihitung, dengan tanda tidak pasti." },
    { field: "Koordinat lahir", present: input.latitude !== null && input.longitude !== null, weight: 15, why: "Lintang/bujur dibutuhkan untuk rumah, Lagna dan waktu matahari sejati." },
    { field: "Zona waktu historis", present: !!input.timezone, weight: 10, why: "Mengubah jam lokal ke UTC dengan selisih waktu yang berlaku pada tanggal lahir." },
    { field: "Jenis kelamin (hanya untuk metode tertentu)", present: !!input.sex, weight: 10, why: "Kua dan arah pilar keberuntungan memakai rumus tradisional berbasis jenis kelamin." },
  ];
  const score = items.reduce((s, i) => s + (i.present ? i.weight : 0), 0);
  return {
    score,
    items,
    disclaimer: "Kelengkapan menunjukkan berapa banyak sistem yang bisa dihitung. Ini bukan ukuran akurasi atau kebenaran tafsiran apa pun.",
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
        r.warnings.push(`Sensitif waktu: dalam ±60 menit dari jam perkiraan, hasil ini berubah (mis. "${a}" / "${b}").`);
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
    completeness: completeness(input),
  };
}
