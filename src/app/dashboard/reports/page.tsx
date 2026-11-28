import Link from "next/link";
import { FileText } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { listReports } from "@/lib/data/reports";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { GenerateReport } from "@/components/dashboard/clients";
import { Badge } from "@/components/ui/badge";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ profile?: string }> }) {
  const { profile } = await searchParams;
  const { ws, profiles } = await loadProfiles();
  const reports = ws.mode === "live" ? await listReports() : [];
  const label = (id: string) => profiles.find((p) => p.id === id)?.label ?? "Profile";
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Analysis" title="Reports" description="Report generation runs as a background job with real, named steps: validation, calculation, reference search, source verification, AI interpretation and finalisation." />
      {profiles.length ? <GenerateReport profiles={profiles.map((p) => ({ id: p.id, label: p.label }))} demo={ws.mode === "demo"} defaultProfile={profile} /> : null}
      {ws.mode === "demo" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <Link key={p.id} href={`/dashboard/reports/${p.id}`} className="rounded-xl border border-line bg-white p-5 hover:border-gold/60">
              <FileText className="h-5 w-5 text-gold" />
              <p className="mt-2 font-serif text-lg">Demo report — {p.form.preferredName || p.form.fullName}</p>
              <p className="text-sm text-muted">Calculated statements only (no AI in demo).</p>
            </Link>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState icon={<FileText className="h-5 w-5" />} title="No reports yet">Choose a profile above and generate your first report.</EmptyState>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          {reports.map((r) => (
            <Link key={r.id} href={`/dashboard/reports/${r.id}`} className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4 last:border-b-0 hover:bg-paper">
              <FileText className="h-5 w-5 text-gold" />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.title}</span><span className="text-xs text-muted">{label(r.birth_profile_id)} · {new Date(r.created_at).toLocaleString()}{r.ai_provider ? ` · ${r.ai_provider}` : ""}</span></span>
              <Badge className={r.status === "completed" ? "border-emerald-200 text-emerald-800" : r.status === "failed" ? "border-[#e8c9c9] text-[#8a2f2f]" : "border-amber-200 text-amber-800"}>{r.status}</Badge>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
