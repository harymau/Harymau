import Link from "next/link";
import { FileText } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { listReports } from "@/lib/data/reports";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { GenerateReport } from "@/components/dashboard/clients";
import { Badge } from "@/components/ui/badge";
import { getT } from "@/i18n/server";

const STATUS: Record<string, [string, string, string]> = {
  completed: ["selesai", "completed", "border-emerald-400/30 text-emerald-300"],
  failed: ["gagal", "failed", "border-rose-400/30 text-rose-300"],
  running: ["diproses", "running", "border-amber-400/30 text-amber-300"],
  queued: ["antre", "queued", "border-amber-400/30 text-amber-300"],
};

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ profile?: string }> }) {
  const { profile } = await searchParams;
  const { lang, t } = await getT();
  const { ws, profiles } = await loadProfiles();
  const reports = ws.mode === "live" ? await listReports() : [];
  const label = (id: string) => profiles.find((p) => p.id === id)?.label ?? t("Profil", "Profile");
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Analisis", "Analysis")} title={t("Laporan", "Reports")} description={t("Laporan dibuat sebagai proses latar dengan langkah nyata: validasi, perhitungan, pencarian referensi, verifikasi sumber, tafsiran AI, lalu finalisasi — dibuka dengan Kesimpulan & Gambaran Karakter.", "Reports are generated as a background job with real steps: validation, calculation, reference search, source verification, AI interpretation and finalisation — opening with the Conclusion & Character Portrait.")} />
      {profiles.length ? <GenerateReport profiles={profiles.map((p) => ({ id: p.id, label: p.label }))} demo={ws.mode === "demo"} defaultProfile={profile} /> : null}
      {ws.mode === "demo" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <Link key={p.id} href={`/dashboard/reports/${p.id}`} className="glass rounded-3xl border p-5 hover:border-violet-400/50">
              <FileText className="h-5 w-5 text-violet-300" />
              <p className="mt-2 text-lg font-semibold">{t("Laporan demo", "Demo report")} — {p.form.preferredName || p.form.fullName}</p>
              <p className="text-sm text-muted">{t("Pernyataan hasil perhitungan & sintesis (tanpa AI di mode demo).", "Calculated & synthesis statements (no AI in demo mode).")}</p>
            </Link>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState icon={<FileText className="h-5 w-5" />} title={t("Belum ada laporan", "No reports yet")}>{t("Pilih profil di atas lalu buat laporan pertamamu.", "Choose a profile above and create your first report.")}</EmptyState>
      ) : (
        <div className="glass overflow-hidden rounded-3xl border">
          {reports.map((r) => (
            <Link key={r.id} href={`/dashboard/reports/${r.id}`} className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-4 last:border-b-0 hover:bg-white/5">
              <FileText className="h-5 w-5 text-violet-300" />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.title}</span><span className="text-xs text-muted">{label(r.birth_profile_id)} · {new Date(r.created_at).toLocaleString(lang === "en" ? "en-GB" : "id-ID")}{r.ai_provider ? ` · ${r.ai_provider}` : ""}</span></span>
              <Badge className={(STATUS[r.status] ?? STATUS.queued)[2]}>{(STATUS[r.status] ?? STATUS.queued)[lang === "en" ? 1 : 0]}</Badge>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
