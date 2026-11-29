import Link from "next/link";
import { adminContext, adminSources } from "@/lib/data/admin";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { SourceActions } from "@/components/admin/actions";
import { cn } from "@/lib/ui/cn";

type Source = { id: string; url: string; domain: string; title: string | null; category: string; verification_status: string; is_broken: boolean; summary: string | null; reliability: { score?: number }; research_systems: { system_id: string }[] };
const FILTERS = [["", "Semua"], ["unverified", "Belum terverifikasi"], ["verified", "Terverifikasi"], ["rejected", "Ditolak"]];

export default async function AdminSources({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const ctx = await adminContext();
  const sources = (ctx.mode === "admin" ? await adminSources(ctx.admin, status || undefined) : []) as Source[];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title="Moderasi sumber riset" description="Sumber yang ditolak tidak lagi ditampilkan ke pengguna dan tidak bisa dikutip AI. Verifikasi manual mengesampingkan pemeriksaan otomatis." />
      <div className="glass inline-flex flex-wrap gap-1 rounded-full border p-1">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={k ? `/admin/sources?status=${k}` : "/admin/sources"} className={cn("rounded-full px-4 py-1.5 text-sm", (status ?? "") === k ? "bg-gradient-to-r from-violet-500/80 to-sky-500/70 text-white" : "text-muted hover:text-white")}>{l}</Link>
        ))}
      </div>
      {sources.length === 0 ? <EmptyState title={ctx.mode === "demo" ? "Tidak ada data di mode demo" : "Tidak ada sumber"} /> : (
        <div className="space-y-3">
          {sources.map((s) => (
            <div key={s.id} className="glass flex flex-wrap items-start justify-between gap-3 rounded-3xl border p-4">
              <div className="min-w-0 flex-1">
                <a className="font-medium text-calc hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title ?? s.url}</a>
                <p className="text-xs text-muted">{s.domain} · kategori {s.category} · skor {s.reliability?.score ?? "—"} · {s.research_systems.map((x) => x.system_id).join(", ")}</p>
                {s.summary && <p className="mt-1 line-clamp-2 text-sm text-ink-2">“{s.summary}”</p>}
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge className={s.is_broken ? "border-rose-400/30 text-rose-300" : s.verification_status === "verified" ? "border-emerald-400/30 text-emerald-300" : s.verification_status === "rejected" ? "border-rose-400/30 text-rose-300" : "border-amber-400/30 text-amber-300"}>{s.is_broken ? "rusak" : s.verification_status}</Badge>
                <SourceActions id={s.id} status={s.verification_status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
