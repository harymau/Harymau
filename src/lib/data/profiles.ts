import "server-only";
import { ensureUserRows, supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { ApiError } from "@/lib/security/http";
import { birthProfileSchema, formToRow, rowToForm, toBirthInput, type BirthProfileForm } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import type { CalcOptions, CalculationRun } from "@/modules/core/types";
import { resolveBirthMoment } from "@/services/timezone";

export interface StoredProfile {
  id: string;
  label: string;
  form: BirthProfileForm;
  createdAt: string;
  updatedAt: string;
}

const toStored = (r: Record<string, unknown>): StoredProfile => ({
  id: r.id as string,
  label: (r.label as string) ?? "Profile",
  form: rowToForm(r),
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

async function db() {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  await ensureUserRows(sb, data.user);
  return { sb, user: data.user };
}

export async function listProfiles(): Promise<StoredProfile[]> {
  const { sb } = await db();
  const { data, error } = await sb.from("birth_profiles").select("*").is("deleted_at", null).order("created_at", { ascending: false }).limit(100);
  if (error) throw new ApiError(500, "db_error", error.message);
  return (data ?? []).map(toStored);
}

export async function getProfile(id: string): Promise<StoredProfile> {
  const { sb } = await db();
  const { data, error } = await sb.from("birth_profiles").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
  if (error) throw new ApiError(500, "db_error", error.message);
  if (!data) throw new ApiError(404, "not_found", "Profil kelahiran tidak ditemukan");
  return toStored(data);
}

const derived = (form: BirthProfileForm) => {
  const m = resolveBirthMoment(form.date, form.timeAccuracy === "unknown" ? null : (form.time ?? null), form.timezone);
  return { utc_offset_minutes: m.offsetMinutes, birth_utc: m.hasTime ? m.utc.toISOString() : null };
};

export async function createProfile(input: unknown): Promise<StoredProfile> {
  const form = birthProfileSchema.parse(input);
  const { sb, user } = await db();
  const { data, error } = await sb.from("birth_profiles").insert({ ...formToRow(form), ...derived(form), user_id: user.id }).select("*").single();
  if (error) throw new ApiError(500, "db_error", error.message);
  await audit(user.id, "birth_profile.create", data.id);
  return toStored(data);
}

export async function updateProfile(id: string, input: unknown): Promise<StoredProfile> {
  const form = birthProfileSchema.parse(input);
  const { sb, user } = await db();
  const { data, error } = await sb.from("birth_profiles").update({ ...formToRow(form), ...derived(form) }).eq("id", id).select("*").maybeSingle();
  if (error) throw new ApiError(500, "db_error", error.message);
  if (!data) throw new ApiError(404, "not_found", "Profil kelahiran tidak ditemukan");
  await audit(user.id, "birth_profile.update", id);
  return toStored(data);
}

export async function deleteProfile(id: string) {
  const { sb, user } = await db();
  const { error } = await sb.from("birth_profiles").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new ApiError(500, "db_error", error.message);
  await audit(user.id, "birth_profile.delete", id);
}

export async function userCalcOptions(): Promise<Partial<CalcOptions>> {
  const { sb, user } = await db();
  const { data } = await sb.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle();
  if (!data) return {};
  return { houseSystem: data.house_system, baziDayBoundary: data.bazi_day_boundary, baziSolarTime: data.bazi_solar_time, numerologyY: data.numerology_y };
}

/**
 * Returns the stored calculation for identical inputs + engine version +
 * options, or calculates and stores a new run. A changed engine/system
 * version changes the hash, so stale results are never reused.
 */
export async function getOrCreateRun(profile: StoredProfile, options: Partial<CalcOptions> = {}): Promise<{ runId: string | null; run: CalculationRun; reused: boolean }> {
  const { sb, user } = await db();
  const input = toBirthInput(profile.form);
  const run = calculateAll(input, options);
  const { data: existing } = await sb.from("calculation_runs").select("id").eq("birth_profile_id", profile.id).eq("input_hash", run.inputHash).maybeSingle();
  if (existing) return { runId: existing.id, run, reused: true };
  const admin = supabaseAdmin();
  if (!admin) return { runId: null, run, reused: false };
  const { data: row, error } = await admin
    .from("calculation_runs")
    .insert({ user_id: user.id, birth_profile_id: profile.id, input_hash: run.inputHash, engine_version: run.engineVersion, options: run.options, context: run.context, completeness: run.completeness })
    .select("id")
    .single();
  if (error) {
    // unique violation = a concurrent request stored the same run
    const again = await sb.from("calculation_runs").select("id").eq("birth_profile_id", profile.id).eq("input_hash", run.inputHash).maybeSingle();
    return { runId: again.data?.id ?? null, run, reused: true };
  }
  await admin.from("calculation_inputs").insert({ run_id: row.id, user_id: user.id, input });
  await admin.from("calculation_results").insert(
    run.results.map((r) => ({
      run_id: row.id,
      user_id: user.id,
      system_id: r.systemId,
      system_version: r.version,
      status: r.status,
      summary: r.summary,
      highlights: r.highlights,
      data: r.data as object,
      warnings: r.warnings,
      time_sensitive: !!r.timeSensitive,
    })),
  );
  return { runId: row.id, run, reused: false };
}

export async function audit(userId: string | null, action: string, entityId?: string, meta: Record<string, unknown> = {}) {
  const admin = supabaseAdmin();
  if (!admin) return;
  await admin.from("audit_logs").insert({ user_id: userId, action, entity: action.split(".")[0], entity_id: entityId, meta });
}
