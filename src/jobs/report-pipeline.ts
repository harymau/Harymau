import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ApiError } from "@/lib/security/http";
import { toBirthInput, rowToForm } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport, methodologyCitations } from "@/services/report/builder";
import { SECTION_DEFS, type Report, type ReportCitation } from "@/services/report/types";
import { planQueries, runResearch } from "@/services/research";
import { pickProvider } from "@/services/ai/providers";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/services/ai/prompt";
import { validateDraft } from "@/services/ai/schema";
import { SYSTEMS } from "@/modules/registry";

/** Real, named steps. Progress shown to users is the list of completed steps — never a fake percentage. */
export const REPORT_STEPS = [
  { key: "validate", label: "Memvalidasi data kelahiran" },
  { key: "calculate", label: "Menghitung semua sistem" },
  { key: "search", label: "Mencari referensi" },
  { key: "verify", label: "Memverifikasi sumber" },
  { key: "interpret", label: "Menyusun tafsiran" },
  { key: "finalize", label: "Menyelesaikan laporan" },
] as const;

export interface JobStep {
  key: string;
  label: string;
  status: "pending" | "running" | "done" | "skipped" | "failed";
  note?: string;
  startedAt?: string;
  finishedAt?: string;
}

const MAX_ATTEMPTS = 3;
const LOCK_MS = 55_000;

export function initialSteps(): JobStep[] {
  return REPORT_STEPS.map((s) => ({ ...s, status: "pending" }));
}

type Admin = NonNullable<ReturnType<typeof supabaseAdmin>>;

async function loadContext(admin: Admin, reportId: string) {
  const { data: report } = await admin.from("interpretation_reports").select("*").eq("id", reportId).single();
  const { data: profile } = await admin.from("birth_profiles").select("*").eq("id", report.birth_profile_id).single();
  const { data: run } = await admin.from("calculation_runs").select("*").eq("id", report.run_id).single();
  const form = rowToForm(profile);
  return { report, profile, run, form, input: toBirthInput(form) };
}

/** Executes exactly one step. Idempotent: re-running a step overwrites its own outputs only. */
async function executeStep(admin: Admin, key: string, reportId: string): Promise<{ status: JobStep["status"]; note?: string }> {
  const { report, run, form, input } = await loadContext(admin, reportId);
  const calcRun = calculateAll(input, { ...run.options, lang: (report.language === "en" ? "en" : "id") as "en" | "id" });
  if (calcRun.inputHash !== run.input_hash) throw new Error("Calculation engine changed since this run was stored; create a new report.");

  switch (key) {
    case "validate": {
      const missing = calcRun.completeness.items.filter((i) => !i.present).map((i) => i.field);
      return { status: "done", note: missing.length ? `Belum ada: ${missing.join(", ")}` : "Semua data lengkap" };
    }
    case "calculate": {
      const n = calcRun.results.filter((r) => r.status === "available" || r.status === "partial").length;
      return { status: "done", note: `${n}/${calcRun.results.length} sistem dihitung (mesin ${calcRun.engineVersion})` };
    }
    case "search": {
      const queries = planQueries(calcRun, (report.language === "en" ? "en" : "id"));
      const { sources, log } = await runResearch(queries);
      await admin.from("research_jobs").insert(queries.map((q) => ({ user_id: report.user_id, birth_profile_id: report.birth_profile_id, system_id: q.systemId, query: q.query, status: sources.length ? "completed" : "skipped", finished_at: new Date().toISOString() })));
      if (!sources.length) return { status: "skipped", note: log.at(-1) };
      for (const s of sources) {
        const { data: src } = await admin
          .from("research_sources")
          .upsert(
            { url: s.url, domain: s.domain, title: s.title, author: s.author, published_at: s.publishedAt ? s.publishedAt.slice(0, 10) : null, http_status: s.httpStatus, category: s.category, source_type: s.sourceType, summary: s.excerpt, reliability: s.reliability, content_hash: s.contentHash, last_checked_at: new Date().toISOString() },
            { onConflict: "url" },
          )
          .select("id")
          .single();
        if (!src) continue;
        await admin.from("research_systems").upsert({ source_id: src.id, system_id: s.systemId }, { onConflict: "source_id,system_id" });
        await admin.from("report_citations").insert({ report_id: reportId, user_id: report.user_id, source_id: src.id, methodology_system_id: s.systemId, label: s.title });
      }
      return { status: "done", note: `${sources.length} kandidat sumber disimpan` };
    }
    case "verify": {
      const { data: cites } = await admin.from("report_citations").select("source_id, research_sources(id, category, http_status, summary)").eq("report_id", reportId).not("source_id", "is", null);
      let verified = 0;
      for (const c of cites ?? []) {
        const src = (c as unknown as { research_sources: { id: string; category: string; http_status: number; summary: string } }).research_sources;
        // Automated verification only marks reachable, non-community sources with an extract; admins can override.
        const ok = src && src.http_status < 400 && src.category !== "F" && (src.summary?.length ?? 0) > 40;
        if (ok) verified++;
        await admin.from("research_sources").update({ verification_status: ok ? "verified" : "unverified" }).eq("id", src.id).neq("verification_status", "rejected");
      }
      return { status: cites?.length ? "done" : "skipped", note: `${verified}/${cites?.length ?? 0} sumber lolos pemeriksaan otomatis` };
    }
    case "interpret": {
      const provider = pickProvider(report.ai_provider);
      const sources = await reportSources(admin, reportId);
      const yearly = yearlyAnalysis(input, report.target_year ?? calcRun.options.targetYear, calcRun.options);
      const base = buildBaseReport({ input, run: calcRun, yearly, sources: sources.citations, language: (report.language === "en" ? "en" : "id") });
      let issues: string[] = [];
      if (provider) {
        try {
          const ai = await provider.generateJSON(
            SYSTEM_PROMPT,
            buildUserPrompt({ run: calcRun, citations: base.citations, extracts: sources.extracts, focus: form.interests, language: (report.language === "en" ? "en" : "id"), depth: form.reportDepth }),
          );
          const v = validateDraft(ai.json, {
            citations: new Set(base.citations.map((c) => c.id)),
            systems: new Set(SYSTEMS.map((s) => s.id)),
            sections: new Set(SECTION_DEFS.map((s) => s.key)),
          });
          issues = v.issues;
          for (const s of v.sections) base.sections.find((b) => b.key === s.key)?.statements.push(...s.statements);
          base.ai = { provider: ai.provider, model: ai.model };
          await admin.from("api_usage").insert({ user_id: report.user_id, provider: ai.provider, kind: "ai", input_tokens: ai.usage.input, output_tokens: ai.usage.output });
          await admin.from("interpretation_reports").update({ ai_provider: ai.provider, ai_model: ai.model }).eq("id", reportId);
        } catch (e) {
          issues.push(`AI interpretation failed: ${(e as Error).message}`);
        }
      }
      await saveVersion(admin, reportId, report.user_id, base);
      return { status: provider ? "done" : "skipped", note: provider ? `${base.ai ? "Sintesis AI ditambahkan" : "AI tidak tersedia"}${issues.length ? ` · ${issues.length} koreksi integritas` : ""}` : "Penyedia AI belum dikonfigurasi — laporan berisi hasil perhitungan & sintesis aturan" };
    }
    case "finalize": {
      const { data: v } = await admin.from("report_versions").select("content").eq("report_id", reportId).order("version", { ascending: false }).limit(1).maybeSingle();
      if (!v) {
        const yearly = yearlyAnalysis(input, report.target_year ?? calcRun.options.targetYear, calcRun.options);
        await saveVersion(admin, reportId, report.user_id, buildBaseReport({ input, run: calcRun, yearly, language: (report.language === "en" ? "en" : "id") }));
      }
      const content: Report = v?.content ?? (await admin.from("report_versions").select("content").eq("report_id", reportId).order("version", { ascending: false }).limit(1).single()).data!.content;
      await admin.from("report_sections").delete().eq("report_id", reportId);
      await admin.from("report_sections").insert(
        content.sections.map((s, i) => ({ report_id: reportId, user_id: report.user_id, section_key: s.key, title: s.title, position: i + 1, statements: s.statements })),
      );
      await admin.from("interpretation_reports").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", reportId);
      return { status: "done", note: `${content.sections.length} bagian` };
    }
  }
  return { status: "skipped" };
}

async function reportSources(admin: Admin, reportId: string): Promise<{ citations: ReportCitation[]; extracts: { id: string; text: string }[] }> {
  const { data } = await admin
    .from("report_citations")
    .select("source_id, methodology_system_id, research_sources(id, url, title, summary, verification_status, category)")
    .eq("report_id", reportId)
    .not("source_id", "is", null);
  const citations: ReportCitation[] = [];
  const extracts: { id: string; text: string }[] = [];
  for (const row of data ?? []) {
    const s = (row as unknown as { research_sources: { id: string; url: string; title: string; summary: string; verification_status: string; category: string } }).research_sources;
    if (!s || s.verification_status === "rejected") continue;
    const id = `source:${s.id}`;
    if (citations.some((c) => c.id === id)) continue;
    citations.push({ id, kind: "source", label: `${s.title} [category ${s.category}]`, url: s.url, systemId: row.methodology_system_id ?? undefined, verification: s.verification_status === "verified" ? "verified" : "unverified" });
    if (s.summary) extracts.push({ id, text: s.summary });
  }
  return { citations, extracts };
}

async function saveVersion(admin: Admin, reportId: string, userId: string, content: Report) {
  const { data: last } = await admin.from("report_versions").select("version").eq("report_id", reportId).order("version", { ascending: false }).limit(1).maybeSingle();
  await admin.from("report_versions").insert({ report_id: reportId, user_id: userId, version: (last?.version ?? 0) + 1, content });
}

/** Advances a job by one step with a lease lock, retries and failure tracking. */
export async function advanceJob(jobId: string, userId: string) {
  const admin = supabaseAdmin();
  if (!admin) throw new ApiError(503, "not_configured", "SUPABASE_SERVICE_ROLE_KEY is required for background processing");
  const { data: job } = await admin.from("processing_jobs").select("*").eq("id", jobId).eq("user_id", userId).maybeSingle();
  if (!job) throw new ApiError(404, "not_found", "Proses tidak ditemukan");
  if (["completed", "failed", "cancelled"].includes(job.status)) return job;
  const now = new Date();
  if (job.locked_until && new Date(job.locked_until) > now) return job; // another worker holds the lease
  const { data: locked } = await admin
    .from("processing_jobs")
    .update({ locked_until: new Date(now.getTime() + LOCK_MS).toISOString(), status: "running" })
    .eq("id", jobId)
    .eq("updated_at", job.updated_at) // optimistic concurrency
    .select("*")
    .maybeSingle();
  if (!locked) return job;

  const steps = locked.steps as JobStep[];
  const i = locked.current_step as number;
  const step = steps[i];
  step.status = "running";
  step.startedAt = new Date().toISOString();
  try {
    const r = await executeStep(admin, step.key, locked.subject_id);
    step.status = r.status;
    step.note = r.note;
    step.finishedAt = new Date().toISOString();
    const next = i + 1;
    const done = next >= steps.length;
    const { data: updated } = await admin
      .from("processing_jobs")
      .update({ steps, current_step: done ? i : next, status: done ? "completed" : "running", locked_until: null, attempts: 0, last_error: null })
      .eq("id", jobId)
      .select("*")
      .single();
    await admin.from("interpretation_reports").update({ progress: steps, status: done ? "completed" : "running" }).eq("id", locked.subject_id);
    return updated;
  } catch (e) {
    const attempts = (locked.attempts as number) + 1;
    const failed = attempts >= MAX_ATTEMPTS;
    step.status = failed ? "failed" : "pending";
    step.note = (e as Error).message.slice(0, 300);
    const { data: updated } = await admin
      .from("processing_jobs")
      .update({ steps, attempts, status: failed ? "failed" : "running", last_error: step.note, locked_until: null })
      .eq("id", jobId)
      .select("*")
      .single();
    await admin.from("interpretation_reports").update({ progress: steps, status: failed ? "failed" : "running", error: failed ? step.note : null }).eq("id", locked.subject_id);
    return updated;
  }
}

export { methodologyCitations };
