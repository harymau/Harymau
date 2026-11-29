import type { Report } from "@/services/report/types";
import { LabelBadge } from "@/components/ui/badge";
import { cn } from "@/lib/ui/cn";

export function ReportView({ report }: { report: Report }) {
  const cites = new Map(report.citations.map((c) => [c.id, c]));
  const en = report.language === "en";
  const t = (id: string, e: string) => (en ? e : id);
  const used = new Set(report.sections.flatMap((s) => s.statements.flatMap((st) => st.citations)));
  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <nav className="h-fit space-y-1 text-sm lg:sticky lg:top-24" aria-label={t("Daftar isi", "Contents")}>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{t("Daftar isi", "Contents")}</p>
        {report.sections.map((s, i) => (
          <a key={s.key} href={`#sec-${s.key}`} className="flex items-center gap-2 rounded px-2 py-1 text-ink-2 hover:bg-white/10 hover:text-white">
            <span className="w-5 font-mono text-[10px] text-muted">{String(i + 1).padStart(2, "0")}</span>
            <span className="flex-1 truncate">{s.title}</span>
          </a>
        ))}
        <a href="#citations" className="flex items-center gap-2 rounded px-2 py-1 text-ink-2 hover:bg-white/10"><span className="w-5" />{t("Daftar sitasi", "Citations")}</a>
      </nav>
      <article className="min-w-0 space-y-12">
        <div className="rounded-xl border border-line glass p-5 text-xs text-muted">
          {t("Mesin", "Engine")} v{report.engineVersion} · {t("hash input", "input hash")} <span className="font-mono">{report.inputHash.slice(0, 16)}…</span> · {report.ai ? `${t("sintesis AI oleh", "AI synthesis by")} ${report.ai.provider} (${report.ai.model})` : t("tanpa sintesis AI", "no AI synthesis")} · {t("dibuat", "generated")} {report.generatedAt.slice(0, 10)}
          <p className="mt-2 italic">{report.disclaimer}</p>
        </div>
        {report.sections.map((s, i) => (
          <section key={s.key} id={`sec-${s.key}`} className={`scroll-mt-24 ${s.key === "conclusion" ? "glass rounded-3xl border p-6 ring-iridescent" : ""}`}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">{t("Bagian", "Section")} {String(i + 1).padStart(2, "0")}</p>
            <h2 className="mt-1 border-b border-white/10 pb-3 text-2xl font-semibold">{s.title}</h2>
            <div className="mt-5 space-y-5">
              {s.statements.length === 0 && <p className="text-sm italic text-muted">{t("Belum ada pernyataan yang bisa dibuat dari data yang tersedia.", "No statements can be made from the available data yet.")}</p>}
              {s.statements.map((st, k) => (
                <div key={k} className="group">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <LabelBadge label={st.label} />
                    {st.systems.map((x) => <span key={x} className="text-[10px] uppercase tracking-wide text-muted">{x}</span>)}
                  </div>
                  <p className="leading-relaxed text-ink">
                    {st.text}
                    {st.citations.map((c) => (
                      <a key={c} href={`#cite-${c}`} className="ml-1 align-super text-[10px] text-calc hover:underline">[{c.startsWith("source:") ? "S" : "M"}]</a>
                    ))}
                  </p>
                </div>
              ))}
              {s.table && (
                <div className="overflow-x-auto rounded-lg border border-line glass">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr>{s.table.columns.map((c) => <th key={c} className="px-3 py-2">{c}</th>)}</tr></thead>
                    <tbody>{s.table.rows.map((r, j) => <tr key={j} className="border-t border-line/70">{r.map((c, n) => <td key={n} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        ))}
        <section id="citations" className="scroll-mt-24">
          <h2 className="border-b border-white/10 pb-3 text-2xl font-semibold">{t("Daftar sitasi", "Citations")}</h2>
          <ol className="mt-4 space-y-2 text-sm">
            {[...cites.values()].filter((c) => used.has(c.id) || c.kind === "source").map((c) => (
              <li key={c.id} id={`cite-${c.id}`} className={cn("rounded-lg border border-line glass px-3 py-2", c.kind === "source" && "border-l-4 border-l-violet-400")}>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted"><span className="font-mono">{c.id}</span><span>· {c.verification}</span></div>
                <p className="text-ink-2">{c.label}</p>
                {c.url && <a className="break-all text-xs text-calc hover:underline" href={c.url} target="_blank" rel="noreferrer">{c.url}</a>}
              </li>
            ))}
          </ol>
        </section>
      </article>
    </div>
  );
}
