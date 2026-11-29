import { adminContext, adminSystems } from "@/lib/data/admin";
import { SYSTEMS, FUTURE_SYSTEMS, sysFamily, sysName } from "@/modules/registry";
import { getT } from "@/i18n/server";
import { SectionHeading } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { SystemToggle } from "@/components/admin/actions";
import type { SystemStatus } from "@/modules/core/types";

export default async function AdminSystems() {
  const ctx = await adminContext();
  const { lang, t } = await getT();
  const rows = ctx.mode === "admin" ? await adminSystems(ctx.admin) : [];
  const enabled = new Map(rows.map((r: { id: string; enabled: boolean }) => [r.id, r.enabled]));
  const all: { id: string; name: string; family: string; version?: string; status: SystemStatus }[] = [
    ...SYSTEMS.map((s) => ({ id: s.id, name: sysName(s, lang), family: sysFamily(s, lang), version: s.version, status: (s.version.startsWith("0.") || s.id === "nine-star-ki" ? "partial" : "available") as SystemStatus })),
    ...FUTURE_SYSTEMS.map((s) => ({ id: s.id, name: sysName(s, lang), family: sysFamily(s, lang), status: s.status })),
  ];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title={t("Registri sistem", "System registry")} description={t("Status dan versi modul perhitungan. Sakelar mengatur kolom enabled di tabel system_registry (katalog di database).", "Status and version of calculation modules. The switch sets the enabled column of the system_registry table (the database catalogue).")} />
      <div className="glass overflow-x-auto rounded-3xl border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">{t("Sistem", "System")}</th><th className="px-4 py-3">{t("Keluarga", "Family")}</th><th className="px-4 py-3">{t("Versi", "Version")}</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">{t("Aktif", "Enabled")}</th></tr></thead>
          <tbody>
            {all.map((s) => (
              <tr key={s.id} className="border-t border-white/10">
                <td className="px-4 py-3 font-medium">{s.name}<span className="block font-mono text-[11px] text-muted">{s.id}</span></td>
                <td className="px-4 py-3 text-ink-2">{s.family}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.version ?? "—"}</td>
                <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                <td className="px-4 py-3">{ctx.mode === "admin" ? <SystemToggle id={s.id} enabled={enabled.get(s.id) ?? true} /> : <span className="text-xs text-muted">{t("nonaktif (demo)", "disabled (demo)")}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
