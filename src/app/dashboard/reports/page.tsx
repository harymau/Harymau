import Link from "next/link";
import { FileText } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { listReports } from "@/lib/data/reports";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { GenerateReport } from "@/components/dashboard/clients";
import { Badge } from "@/components/ui/badge";

const STATUS: Record<string, [string, string]> = {
  completed: ["selesai", "border-emerald-400/30 text-emerald-300"],
  failed: ["gagal", "border-rose-400/30 text-rose-300"],
  running: ["diproses", "border-amber-400/30 text-amber-300"],
  queued: ["antre", "border-amber-400/30 text-amber-300"],
};

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ profile?: string }> }) {
  const { profile } = await searchParams;
  const { ws, profiles } = await loadProfiles();
  const reports = ws.mode === "live" ? await listReports() : [];
  const label = (id: string) => profiles.find((p) => p.id === id)?.label ?? "Profil";
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Analisis" title="Laporan" description="Laporan dibuat sebagai proses latar dengan langkah nyata: validasi, perhitungan, pencarian referensi, verifikasi sumber, tafsiran AI, lalu finalisasi — dibuka dengan Kesimpulan & Gambaran Karakter." />
      {profiles.length ? <GenerateReport profiles={profiles.map((p) => ({ id: p.id, label: p.label }))} demo={ws.mode === "demo"} defaultProfile={profile} /> : null}
      {ws.mode === "demo" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <Link key={p.id} href={`/dashboard/reports/${p.id}`} className="glass rounded-3xl border p-5 hover:border-violet-400/50">
              <FileText className="h-5 w-5 text-violet-300" />
              <p className="mt-2 text-lg font-semibold">Laporan demo — {p.form.preferredName || p.form.fullName}</p>
              <p className="text-sm text-muted">Pernyataan hasil perhitungan & sintesis (tanpa AI di mode demo).</p>
            </Link>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState icon={<FileText className="h-5 w-5" />} title="Belum ada laporan">Pilih profil di atas lalu buat laporan pertamamu.</EmptyState>
      ) : (
        <div className="glass overflow-hidden rounded-3xl border">
          {reports.map((r) => (
            <Link key={r.id} href={`/dashboard/reports/${r.id}`} className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-4 last:border-b-0 hover:bg-white/5">
              <FileText className="h-5 w-5 text-violet-300" />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.title}</span><span className="text-xs text-muted">{label(r.birth_profile_id)} · {new Date(r.created_at).toLocaleString("id-ID")}{r.ai_provider ? ` · ${r.ai_provider}` : ""}</span></span>
              <Badge className={(STATUS[r.status] ?? STATUS.queued)[1]}>{(STATUS[r.status] ?? STATUS.queued)[0]}</Badge>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
