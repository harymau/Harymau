import { adminContext, auditLogs } from "@/lib/data/admin";
import { getT } from "@/i18n/server";
import { SectionHeading, EmptyState } from "@/components/ui/misc";

export default async function AdminAudit() {
  const ctx = await adminContext();
  const { lang, t } = await getT();
  const loc = lang === "en" ? "en-GB" : "id-ID";
  const logs = ctx.mode === "admin" ? await auditLogs(ctx.admin) : [];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title={t("Log audit", "Audit log")} description={t("300 aktivitas terakhir: pembuatan/perubahan profil, laporan, perubahan peran, moderasi sumber, dan aksi proses.", "Last 300 activities: profile creation/changes, reports, role changes, source moderation and job actions.")} />
      {logs.length === 0 ? <EmptyState title={ctx.mode === "demo" ? t("Tidak ada data di mode demo", "No data in demo mode") : t("Belum ada aktivitas", "No activity yet")} /> : (
        <div className="glass overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">{t("Waktu", "Time")}</th><th className="px-4 py-3">{t("Aksi", "Action")}</th><th className="px-4 py-3">{t("Entitas", "Entity")}</th><th className="px-4 py-3">{t("Pelaku", "Actor")}</th><th className="px-4 py-3">Detail</th></tr></thead>
            <tbody>
              {logs.map((l: { id: number; created_at: string; action: string; entity: string | null; entity_id: string | null; user_id: string | null; meta: Record<string, unknown> }) => (
                <tr key={l.id} className="border-t border-white/10 align-top">
                  <td className="px-4 py-2 text-xs text-muted">{new Date(l.created_at).toLocaleString(loc)}</td>
                  <td className="px-4 py-2 font-mono text-xs">{l.action}</td>
                  <td className="px-4 py-2 text-xs">{l.entity} <span className="text-muted">{l.entity_id?.slice(0, 8)}</span></td>
                  <td className="px-4 py-2 font-mono text-[11px] text-muted">{l.user_id?.slice(0, 8) ?? "—"}</td>
                  <td className="px-4 py-2 font-mono text-[11px] text-muted">{Object.keys(l.meta ?? {}).length ? JSON.stringify(l.meta) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
