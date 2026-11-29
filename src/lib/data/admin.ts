import "server-only";
import { features } from "@/config/env";
import { ensureUserRows, supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { ApiError } from "@/lib/security/http";

export type AdminContext =
  | { mode: "demo" }
  | { mode: "anonymous" }
  | { mode: "forbidden"; email: string | null }
  | { mode: "no_service_role"; email: string | null }
  | { mode: "admin"; email: string | null; userId: string; admin: NonNullable<ReturnType<typeof supabaseAdmin>> };

/** Resolves whether the caller may use the admin panel. Role is read through RLS (own row only). */
export async function adminContext(): Promise<AdminContext> {
  if (!features.supabase) return { mode: "demo" };
  const sb = await supabaseServer();
  const { data } = await sb!.auth.getUser();
  if (!data.user) return { mode: "anonymous" };
  await ensureUserRows(sb!, data.user);
  const { data: prof } = await sb!.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (prof?.role !== "admin") return { mode: "forbidden", email: data.user.email ?? null };
  const admin = supabaseAdmin();
  if (!admin) return { mode: "no_service_role", email: data.user.email ?? null };
  return { mode: "admin", email: data.user.email ?? null, userId: data.user.id, admin };
}

export async function requireAdmin() {
  const ctx = await adminContext();
  if (ctx.mode === "admin") return ctx;
  if (ctx.mode === "anonymous") throw new ApiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  if (ctx.mode === "demo") throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  if (ctx.mode === "no_service_role") throw new ApiError(503, "not_configured", "SUPABASE_SERVICE_ROLE_KEY dibutuhkan untuk panel admin");
  throw new ApiError(403, "forbidden", "Akses admin ditolak");
}

type Admin = Extract<AdminContext, { mode: "admin" }>["admin"];

async function count(admin: Admin, table: string, filter?: { col: string; eq?: string | boolean; isNull?: boolean }) {
  let q = admin.from(table).select("*", { count: "exact", head: true });
  if (filter?.isNull) q = q.is(filter.col, null);
  else if (filter && filter.eq !== undefined) q = q.eq(filter.col, filter.eq);
  const { count: c } = await q;
  return c ?? 0;
}

export async function adminOverview(admin: Admin) {
  const [users, admins, profiles, reports, reportsFailed, sources, sourcesBroken, jobsRunning, jobsFailed] = await Promise.all([
    count(admin, "profiles"),
    count(admin, "profiles", { col: "role", eq: "admin" }),
    count(admin, "birth_profiles", { col: "deleted_at", isNull: true }),
    count(admin, "interpretation_reports"),
    count(admin, "interpretation_reports", { col: "status", eq: "failed" }),
    count(admin, "research_sources"),
    count(admin, "research_sources", { col: "is_broken", eq: true }),
    count(admin, "processing_jobs", { col: "status", eq: "running" }),
    count(admin, "processing_jobs", { col: "status", eq: "failed" }),
  ]);
  const { data: usage } = await admin.from("api_usage").select("provider, input_tokens, output_tokens").gte("created_at", new Date(Date.now() - 30 * 86400e3).toISOString()).limit(5000);
  const tokens = (usage ?? []).reduce((acc: Record<string, { in: number; out: number; n: number }>, r: { provider: string; input_tokens: number | null; output_tokens: number | null }) => {
    acc[r.provider] ??= { in: 0, out: 0, n: 0 };
    acc[r.provider].in += r.input_tokens ?? 0;
    acc[r.provider].out += r.output_tokens ?? 0;
    acc[r.provider].n += 1;
    return acc;
  }, {});
  return { users, admins, profiles, reports, reportsFailed, sources, sourcesBroken, jobsRunning, jobsFailed, tokens };
}

/** App users = rows in birth_intel.profiles (users of other apps in the same project are not listed). */
export async function adminUsers(admin: Admin) {
  const { data: profiles } = await admin.from("profiles").select("id, display_name, role, created_at").order("created_at", { ascending: false }).limit(500);
  const ids = (profiles ?? []).map((p) => p.id);
  const emails = new Map<string, string>();
  for (const id of ids) {
    const { data } = await admin.auth.admin.getUserById(id);
    if (data.user?.email) emails.set(id, data.user.email);
  }
  const { data: bp } = await admin.from("birth_profiles").select("user_id").is("deleted_at", null).in("user_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const { data: rp } = await admin.from("interpretation_reports").select("user_id").in("user_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const tally = (rows: { user_id: string }[] | null) => (rows ?? []).reduce((m, r) => m.set(r.user_id, (m.get(r.user_id) ?? 0) + 1), new Map<string, number>());
  const pc = tally(bp), rc = tally(rp);
  return (profiles ?? []).map((p) => ({ ...p, email: emails.get(p.id) ?? null, profiles: pc.get(p.id) ?? 0, reports: rc.get(p.id) ?? 0 }));
}

export async function setUserRole(admin: Admin, actorId: string, id: string, role: "user" | "admin") {
  if (role === "user") {
    const { count: c } = await admin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "admin");
    if ((c ?? 0) <= 1) throw new ApiError(409, "last_admin", "Tidak bisa menurunkan admin terakhir");
  }
  const { error } = await admin.from("profiles").update({ role }).eq("id", id);
  if (error) throw new ApiError(500, "db_error", error.message);
  await admin.from("audit_logs").insert({ user_id: actorId, action: "admin.set_role", entity: "profile", entity_id: id, meta: { role } });
}

export async function adminSources(admin: Admin, status?: string) {
  let q = admin.from("research_sources").select("*, research_systems(system_id)").order("retrieved_at", { ascending: false }).limit(300);
  if (status) q = q.eq("verification_status", status);
  const { data } = await q;
  return data ?? [];
}

export async function setSourceStatus(admin: Admin, actorId: string, id: string, status: "verified" | "unverified" | "rejected") {
  const { error } = await admin.from("research_sources").update({ verification_status: status }).eq("id", id);
  if (error) throw new ApiError(500, "db_error", error.message);
  await admin.from("audit_logs").insert({ user_id: actorId, action: "admin.source_status", entity: "research_source", entity_id: id, meta: { status } });
}

export async function adminJobs(admin: Admin) {
  const { data } = await admin.from("processing_jobs").select("id, user_id, subject_id, status, attempts, current_step, steps, last_error, created_at, updated_at").order("updated_at", { ascending: false }).limit(200);
  return data ?? [];
}

export async function jobAction(admin: Admin, actorId: string, id: string, action: "retry" | "cancel") {
  const { data: job } = await admin.from("processing_jobs").select("*").eq("id", id).maybeSingle();
  if (!job) throw new ApiError(404, "not_found", "Proses tidak ditemukan");
  if (action === "retry") {
    const steps = (job.steps as { status: string }[]).map((s) => (s.status === "failed" ? { ...s, status: "pending" } : s));
    await admin.from("processing_jobs").update({ status: "running", attempts: 0, last_error: null, locked_until: null, steps }).eq("id", id);
    await admin.from("interpretation_reports").update({ status: "running", error: null, progress: steps }).eq("id", job.subject_id);
  } else {
    await admin.from("processing_jobs").update({ status: "cancelled", locked_until: null }).eq("id", id);
    await admin.from("interpretation_reports").update({ status: "failed", error: "Dibatalkan oleh admin" }).eq("id", job.subject_id);
  }
  await admin.from("audit_logs").insert({ user_id: actorId, action: `admin.job_${action}`, entity: "processing_job", entity_id: id });
}

export async function adminSystems(admin: Admin) {
  const { data } = await admin.from("system_registry").select("*").order("sort_order");
  return data ?? [];
}

export async function setSystemEnabled(admin: Admin, actorId: string, id: string, enabled: boolean) {
  const { error } = await admin.from("system_registry").update({ enabled }).eq("id", id);
  if (error) throw new ApiError(500, "db_error", error.message);
  await admin.from("audit_logs").insert({ user_id: actorId, action: "admin.system_enabled", entity: "system", entity_id: id, meta: { enabled } });
}

export async function auditLogs(admin: Admin) {
  const { data } = await admin.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(300);
  return data ?? [];
}
