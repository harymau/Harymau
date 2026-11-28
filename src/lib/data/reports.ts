import "server-only";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { ApiError } from "@/lib/security/http";
import { getOrCreateRun, getProfile, userCalcOptions, audit } from "./profiles";
import { initialSteps, advanceJob } from "@/jobs/report-pipeline";
import { redactPremium } from "@/services/report/builder";
import type { Report } from "@/services/report/types";
import { activePaymentProvider, midtransStatus } from "@/services/payments/providers";
import { generatePdfPassword, newOrderRef } from "@/services/pdf/password";
import { renderReportPdf } from "@/services/pdf/report-pdf";
import { env } from "@/config/env";

async function ctx() {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase is not configured");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Sign in required");
  const admin = supabaseAdmin();
  return { sb, user: data.user, admin };
}

export async function createReport(profileId: string, opts: { kind?: "natal" | "yearly"; targetYear?: number; aiProvider?: string | null }) {
  const { sb, user, admin } = await ctx();
  if (!admin) throw new ApiError(503, "not_configured", "SUPABASE_SERVICE_ROLE_KEY is required to generate reports");
  const profile = await getProfile(profileId); // RLS-scoped ownership check
  const options = { ...(await userCalcOptions()), ...(opts.targetYear ? { targetYear: opts.targetYear } : {}) };
  const { runId } = await getOrCreateRun(profile, options);
  if (!runId) throw new ApiError(500, "run_failed", "Could not store the calculation run");
  const { data: prefs } = await sb.from("user_preferences").select("ai_provider").eq("user_id", user.id).maybeSingle();
  const { data: report, error } = await admin
    .from("interpretation_reports")
    .insert({
      user_id: user.id,
      birth_profile_id: profileId,
      run_id: runId,
      title: `${opts.kind === "yearly" ? `Yearly report ${opts.targetYear}` : "Birth profile report"} — ${profile.form.preferredName || profile.form.fullName}`,
      kind: opts.kind ?? "natal",
      target_year: opts.targetYear ?? null,
      language: profile.form.preferredLanguage,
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
  if (!job) throw new ApiError(404, "not_found", "Job not found");
  return advanceJob(job.id, user.id);
}

export async function listReports() {
  const { sb } = await ctx();
  const { data } = await sb.from("interpretation_reports").select("id,title,kind,target_year,status,created_at,completed_at,birth_profile_id,ai_provider").order("created_at", { ascending: false }).limit(50);
  return data ?? [];
}

export async function paidOrder(reportId: string, userId: string) {
  const { sb } = await ctx();
  const { data } = await sb.from("orders").select("*").eq("report_id", reportId).eq("user_id", userId).eq("status", "paid").order("paid_at", { ascending: false }).limit(1).maybeSingle();
  return data;
}

/** Report view respecting the paywall: unpaid viewers receive redacted premium sections. */
export async function getReportView(reportId: string): Promise<{ meta: Record<string, unknown>; report: Report | null; paid: boolean; order: Record<string, unknown> | null }> {
  const { sb, user, admin } = await ctx();
  const { data: meta } = await sb.from("interpretation_reports").select("*").eq("id", reportId).maybeSingle();
  if (!meta) throw new ApiError(404, "not_found", "Report not found");
  const order = await paidOrder(reportId, user.id);
  let report: Report | null = null;
  if (admin && meta.status === "completed") {
    const { data: v } = await admin.from("report_versions").select("content").eq("report_id", reportId).eq("user_id", user.id).order("version", { ascending: false }).limit(1).maybeSingle();
    report = v ? (order ? v.content : redactPremium(v.content)) : null;
  }
  return { meta, report, paid: !!order, order };
}

export async function startCheckout(reportId: string, productId = "full_report_pdf") {
  const { sb, user, admin } = await ctx();
  if (!admin) throw new ApiError(503, "not_configured", "Service role missing");
  const provider = activePaymentProvider();
  if (!provider) throw new ApiError(503, "payments_not_configured", "No payment provider is configured. Set PAYMENT_PROVIDER and its keys.");
  const { data: report } = await sb.from("interpretation_reports").select("id,status").eq("id", reportId).maybeSingle();
  if (!report) throw new ApiError(404, "not_found", "Report not found");
  if (report.status !== "completed") throw new ApiError(409, "not_ready", "The report is still being generated");
  if (await paidOrder(reportId, user.id)) throw new ApiError(409, "already_paid", "This report is already unlocked");
  const { data: product } = await sb.from("products").select("*").eq("id", productId).maybeSingle();
  if (!product) throw new ApiError(404, "not_found", "Product not found");

  const orderRef = newOrderRef();
  const { data: order, error } = await admin
    .from("orders")
    .insert({ order_ref: orderRef, user_id: user.id, report_id: reportId, product_id: product.id, amount: product.amount, currency: product.currency, provider: provider.id, pdf_password: generatePdfPassword() })
    .select("*")
    .single();
  if (error) throw new ApiError(500, "db_error", error.message);
  const back = `${env.appUrl}/dashboard/reports/${reportId}`;
  const session = await provider.createCheckout({
    orderRef,
    amount: product.amount,
    currency: product.currency,
    productName: product.name,
    customer: { name: (user.user_metadata?.full_name as string) ?? user.email ?? "Customer", email: user.email ?? "" },
    successUrl: `${back}?checkout=success`,
    cancelUrl: `${back}?checkout=cancelled`,
  });
  await admin.from("orders").update({ provider_session_id: session.sessionId }).eq("id", order.id);
  await audit(user.id, "order.create", order.id, { provider: provider.id, orderRef });
  return { orderRef, redirectUrl: session.redirectUrl };
}

/** Idempotently marks an order paid. Called only from verified webhooks (or the dev mock). */
export async function markOrderPaid(provider: string, eventId: string, orderRef: string, payload: unknown) {
  const admin = supabaseAdmin();
  if (!admin) throw new ApiError(503, "not_configured", "Service role missing");
  const { error: dup } = await admin.from("payment_events").insert({ provider, event_id: eventId, order_ref: orderRef, payload });
  if (dup && dup.code === "23505") return { duplicate: true };
  const { data } = await admin.from("orders").update({ status: "paid", paid_at: new Date().toISOString() }).eq("order_ref", orderRef).eq("provider", provider).neq("status", "paid").select("id,user_id").maybeSingle();
  if (data) await audit(data.user_id, "order.paid", data.id, { provider });
  return { duplicate: false, updated: !!data };
}

export async function markOrderStatus(provider: string, orderRef: string, status: "failed" | "expired" | "refunded") {
  const admin = supabaseAdmin();
  if (!admin) return;
  await admin.from("orders").update({ status }).eq("order_ref", orderRef).eq("provider", provider).neq("status", "paid");
}

/** Dev mock: confirm only in non-production. */
export async function confirmMockPayment(orderRef: string) {
  if (env.isProduction) throw new ApiError(403, "forbidden", "Mock payments are disabled in production");
  const { sb, user } = await ctx();
  const { data: order } = await sb.from("orders").select("*").eq("order_ref", orderRef).eq("user_id", user.id).eq("provider", "mock").maybeSingle();
  if (!order) throw new ApiError(404, "not_found", "Order not found");
  return markOrderPaid("mock", `mock:${orderRef}`, orderRef, { mock: true });
}

/** On return from Midtrans, re-check status server-to-server (webhooks may lag). */
export async function refreshMidtransOrder(orderRef: string) {
  const s = await midtransStatus(orderRef);
  if (s.paid) await markOrderPaid("midtrans", `status:${orderRef}`, orderRef, s);
  return s;
}

export async function listOrders() {
  const { sb } = await ctx();
  const { data } = await sb.from("orders").select("id,order_ref,report_id,product_id,amount,currency,provider,status,pdf_password,paid_at,created_at").order("created_at", { ascending: false }).limit(50);
  return data ?? [];
}

export async function reportPdf(reportId: string, mode: "licensed" | "preview"): Promise<{ buffer: Buffer; filename: string }> {
  const { user, admin } = await ctx();
  if (!admin) throw new ApiError(503, "not_configured", "Service role missing");
  const view = await getReportView(reportId);
  if (!view.report) throw new ApiError(409, "not_ready", "Report is not ready");
  if (mode === "licensed") {
    if (!view.order) throw new ApiError(402, "payment_required", "Purchase the report to download the licensed PDF");
    const buffer = await renderReportPdf(view.report, {
      mode: "licensed",
      userPassword: view.order.pdf_password as string,
      ownerSecret: env.pdfOwnerSecret,
      licensee: (user.user_metadata?.full_name as string) ?? user.email ?? "Customer",
      orderRef: view.order.order_ref as string,
    });
    await admin.from("pdf_downloads").insert({ order_id: view.order.id, user_id: user.id });
    return { buffer, filename: `birth-intelligence-${view.order.order_ref}.pdf` };
  }
  const buffer = await renderReportPdf(view.paid ? redactPremium(view.report) : view.report, { mode: "preview" });
  return { buffer, filename: `birth-intelligence-preview.pdf` };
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
