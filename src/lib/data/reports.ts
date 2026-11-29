import "server-only";
import { getLang } from "@/i18n/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { ApiError } from "@/lib/security/http";
import { getOrCreateRun, getProfile, userCalcOptions, audit } from "./profiles";
import { initialSteps, advanceJob } from "@/jobs/report-pipeline";
import type { Report } from "@/services/report/types";

async function ctx() {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  const admin = supabaseAdmin();
  return { sb, user: data.user, admin };
}

export async function createReport(profileId: string, opts: { kind?: "natal" | "yearly"; targetYear?: number; aiProvider?: string | null }) {
  const { sb, user, admin } = await ctx();
  if (!admin) throw new ApiError(503, "not_configured", "SUPABASE_SERVICE_ROLE_KEY dibutuhkan untuk membuat laporan");
  const profile = await getProfile(profileId); // RLS-scoped ownership check
  const lang = await getLang(); // reports are generated in the language the user is browsing in
  const options = { ...(await userCalcOptions()), ...(opts.targetYear ? { targetYear: opts.targetYear } : {}) };
  const { runId } = await getOrCreateRun(profile, { ...options, lang });
  if (!runId) throw new ApiError(500, "run_failed", "Gagal menyimpan perhitungan");
  const { data: prefs } = await sb.from("user_preferences").select("ai_provider").eq("user_id", user.id).maybeSingle();
  const { data: report, error } = await admin
    .from("interpretation_reports")
    .insert({
      user_id: user.id,
      birth_profile_id: profileId,
      run_id: runId,
      title: `${opts.kind === "yearly" ? (lang === "en" ? `Yearly report ${opts.targetYear}` : `Laporan tahunan ${opts.targetYear}`) : lang === "en" ? "Birth profile report" : "Laporan profil kelahiran"} — ${profile.form.preferredName || profile.form.fullName}`,
      kind: opts.kind ?? "natal",
      target_year: opts.targetYear ?? null,
      language: lang,
      ai_provider: opts.aiProvider ?? (prefs?.ai_provider === "none" ? null : prefs?.ai_provider) ?? null,
      status: "queued",
      progress: initialSteps(),
    })
    .select("*")
    .single();
  if (error) throw new ApiError(500, "db_error", error.message);
  const { data: job } = await admin
    .from("processing_jobs")
    .insert({ user_id: user.id, kind: "report", subject_id: report.id, idempotency_key: `report:${report.id}`, steps: initialSteps() })
    .select("id")
    .single();
  await audit(user.id, "report.create", report.id);
  return { reportId: report.id as string, jobId: job!.id as string };
}

export async function advanceReportJob(reportId: string) {
  const { user, admin } = await ctx();
  if (!admin) throw new ApiError(503, "not_configured", "Service role missing");
  const { data: job } = await admin.from("processing_jobs").select("id").eq("subject_id", reportId).eq("user_id", user.id).maybeSingle();
  if (!job) throw new ApiError(404, "not_found", "Proses tidak ditemukan");
  return advanceJob(job.id, user.id);
}

export async function listReports() {
  const { sb } = await ctx();
  const { data } = await sb.from("interpretation_reports").select("id,title,kind,target_year,status,created_at,completed_at,birth_profile_id,ai_provider").order("created_at", { ascending: false }).limit(50);
  return data ?? [];
}

/** Full report for its owner (RLS-scoped). */
export async function getReportView(reportId: string): Promise<{ meta: Record<string, unknown>; report: Report | null }> {
  const { sb } = await ctx();
  const { data: meta } = await sb.from("interpretation_reports").select("*").eq("id", reportId).maybeSingle();
  if (!meta) throw new ApiError(404, "not_found", "Laporan tidak ditemukan");
  let report: Report | null = null;
  if (meta.status === "completed") {
    const { data: v } = await sb.from("report_versions").select("content").eq("report_id", reportId).order("version", { ascending: false }).limit(1).maybeSingle();
    report = (v?.content as Report) ?? null;
  }
  return { meta, report };
}

export async function listSources(limit = 100) {
  const { sb } = await ctx();
  const { data } = await sb.from("research_sources").select("*, research_systems(system_id)").order("retrieved_at", { ascending: false }).limit(limit);
  return data ?? [];
}

export async function listResearchJobs(limit = 50) {
  const { sb, user } = await ctx();
  const { data } = await sb.from("research_jobs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(limit);
  return data ?? [];
}
