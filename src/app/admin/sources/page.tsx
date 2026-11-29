import Link from "next/link";
import { adminContext, adminSources } from "@/lib/data/admin";
import { getT } from "@/i18n/server";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { SourceActions } from "@/components/admin/actions";
import { cn } from "@/lib/ui/cn";

type Source = { id: string; url: string; domain: string; title: string | null; category: string; verification_status: string; is_broken: boolean; summary: string | null; reliability: { score?: number }; research_systems: { system_id: string }[] };
const FILTERS = [["", "Semua", "All"], ["unverified", "Belum terverifikasi", "Unverified"], ["verified", "Terverifikasi", "Verified"], ["rejected", "Ditolak", "Rejected"]];

export default async function AdminSources({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const ctx = await adminContext();
  const { lang, t } = await getT();
  const sources = (ctx.mode === "admin" ? await adminSources(ctx.admin, status || undefined) : []) as Source[];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title={t("Moderasi sumber riset", "Research source moderation")} description={t("Sumber yang ditolak tidak lagi ditampilkan ke pengguna dan tidak bisa dikutip AI. Verifikasi manual mengesampingkan pemeriksaan otomatis.", "Rejected sources are no longer shown to users and cannot be cited by AI. Manual verification overrides automatic checks.")} />
      <div className="glass inline-flex flex-wrap gap-1 rounded-full border p-1">
        {FILTERS.map(([k, l, le]) => (
          <Link key={k} href={k ? `/admin/sources?status=${k}` : "/admin/sources"} className={cn("rounded-full px-4 py-1.5 text-sm", (status ?? "") === k ? "bg-gradient-to-r from-violet-500/80 to-sky-500/70 text-white" : "text-muted hover:text-white")}>{lang === "en" ? le : l}</Link>
        ))}
      </div>
      {sources.length === 0 ? <EmptyState title={ctx.mode === "demo" ? t("Tidak ada data di mode demo", "No data in demo mode") : t("Tidak ada sumber", "No sources")} /> : (
        <div className="space-y-3">
          {sources.map((s) => (
            <div key={s.id} className="glass flex flex-wrap items-start justify-between gap-3 rounded-3xl border p-4">
              <div className="min-w-0 flex-1">
                <a className="font-medium text-calc hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title ?? s.url}</a>
                <p className="text-xs text-muted">{s.domain} · {t("kategori", "category")} {s.category} · {t("skor", "score")} {s.reliability?.score ?? "—"} · {s.research_systems.map((x) => x.system_id).join(", ")}</p>
                {s.summary && <p className="mt-1 line-clamp-2 text-sm text-ink-2">“{s.summary}”</p>}
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge className={s.is_broken ? "border-rose-400/30 text-rose-300" : s.verification_status === "verified" ? "border-emerald-400/30 text-emerald-300" : s.verification_status === "rejected" ? "border-rose-400/30 text-rose-300" : "border-amber-400/30 text-amber-300"}>{s.is_broken ? t("rusak", "broken") : s.verification_status}</Badge>
                <SourceActions id={s.id} status={s.verification_status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
