import { adminContext, auditLogs } from "@/lib/data/admin";
import { SectionHeading, EmptyState } from "@/components/ui/misc";

export default async function AdminAudit() {
  const ctx = await adminContext();
  const logs = ctx.mode === "admin" ? await auditLogs(ctx.admin) : [];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title="Log audit" description="300 aktivitas terakhir: pembuatan/perubahan profil, laporan, perubahan peran, moderasi sumber, dan aksi proses." />
      {logs.length === 0 ? <EmptyState title={ctx.mode === "demo" ? "Tidak ada data di mode demo" : "Belum ada aktivitas"} /> : (
        <div className="glass overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Aksi</th><th className="px-4 py-3">Entitas</th><th className="px-4 py-3">Pelaku</th><th className="px-4 py-3">Detail</th></tr></thead>
            <tbody>
              {logs.map((l: { id: number; created_at: string; action: string; entity: string | null; entity_id: string | null; user_id: string | null; meta: Record<string, unknown> }) => (
                <tr key={l.id} className="border-t border-white/10 align-top">
                  <td className="px-4 py-2 text-xs text-muted">{new Date(l.created_at).toLocaleString("id-ID")}</td>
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
