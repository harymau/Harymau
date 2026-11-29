import Link from "next/link";
import { adminContext, adminJobs } from "@/lib/data/admin";
import { getT } from "@/i18n/server";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { JobActions } from "@/components/admin/actions";

const ST: Record<string, string> = { completed: "border-emerald-400/30 text-emerald-300", failed: "border-rose-400/30 text-rose-300", cancelled: "border-white/15 text-zinc-400", running: "border-amber-400/30 text-amber-300", queued: "border-amber-400/30 text-amber-300" };

export default async function AdminJobs() {
  const ctx = await adminContext();
  const { lang, t } = await getT();
  const loc = lang === "en" ? "en-GB" : "id-ID";
  const jobs = ctx.mode === "admin" ? await adminJobs(ctx.admin) : [];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title={t("Proses laporan", "Report jobs")} description={t("Setiap laporan berjalan per langkah dengan kunci lease dan maksimal 3 percobaan. Proses yang gagal bisa diulang dari langkah terakhir.", "Each report runs step by step with a lease lock and at most 3 attempts. Failed jobs can be retried from the last step.")} />
      {jobs.length === 0 ? <EmptyState title={ctx.mode === "demo" ? t("Tidak ada data di mode demo", "No data in demo mode") : t("Belum ada proses", "No jobs yet")} /> : (
        <div className="space-y-3">
          {jobs.map((j) => {
            const steps = j.steps as { key: string; label: string; status: string; note?: string }[];
            return (
              <div key={j.id} className="glass rounded-3xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <Link href={`/dashboard/reports/${j.subject_id}`} className="font-mono text-xs text-calc hover:underline">{j.subject_id.slice(0, 8)}…</Link>
                    <span className="ml-2 text-xs text-muted">{t("diperbarui", "updated")} {new Date(j.updated_at).toLocaleString(loc)} · {t("percobaan", "attempts")} {j.attempts}</span>
                  </div>
                  <div className="flex items-center gap-2"><Badge className={ST[j.status] ?? ST.queued}>{j.status}</Badge><JobActions id={j.id} status={j.status} /></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {steps.map((s) => <span key={s.key} title={s.note} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${ST[s.status === "done" ? "completed" : s.status === "failed" ? "failed" : s.status === "running" ? "running" : "cancelled"]}`}>{s.label}</span>)}
                </div>
                {j.last_error && <p className="mt-2 text-xs text-rose-300">{j.last_error}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
