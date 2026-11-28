import type { Report } from "@/services/report/types";
import { LabelBadge } from "@/components/ui/badge";
import { Lock } from "lucide-react";
import { cn } from "@/lib/ui/cn";

export function ReportView({ report, paid, unlockSlot }: { report: Report; paid: boolean; unlockSlot?: React.ReactNode }) {
  const cites = new Map(report.citations.map((c) => [c.id, c]));
  const used = new Set(report.sections.flatMap((s) => s.statements.flatMap((st) => st.citations)));
  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <nav className="h-fit space-y-1 text-sm lg:sticky lg:top-24" aria-label="Table of contents">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Contents</p>
        {report.sections.map((s, i) => (
          <a key={s.key} href={`#sec-${s.key}`} className="flex items-center gap-2 rounded px-2 py-1 text-ink-2 hover:bg-white hover:text-ink">
            <span className="w-5 font-mono text-[10px] text-muted">{String(i + 1).padStart(2, "0")}</span>
            <span className="flex-1 truncate">{s.title}</span>
            {s.premium && !paid && <Lock className="h-3 w-3 text-gold" />}
          </a>
        ))}
        <a href="#citations" className="flex items-center gap-2 rounded px-2 py-1 text-ink-2 hover:bg-white"><span className="w-5" />Citation register</a>
      </nav>
      <article className="min-w-0 space-y-12">
        <div className="rounded-xl border border-line bg-white p-5 text-xs text-muted">
          Engine v{report.engineVersion} · input hash <span className="font-mono">{report.inputHash.slice(0, 16)}…</span> · {report.ai ? `AI synthesis by ${report.ai.provider} (${report.ai.model})` : "no AI synthesis"} · generated {report.generatedAt.slice(0, 10)}
          <p className="mt-2 italic">{report.disclaimer}</p>
        </div>
        {report.sections.map((s, i) => (
          <section key={s.key} id={`sec-${s.key}`} className="scroll-mt-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Section {String(i + 1).padStart(2, "0")}</p>
            <h2 className="mt-1 border-b border-line pb-3 font-serif text-2xl">{s.title}</h2>
            <div className="mt-5 space-y-5">
              {s.statements.length === 0 && <p className="text-sm italic text-muted">No statements could be produced from the available data.</p>}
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
                <div className="overflow-x-auto rounded-lg border border-line bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-paper text-[11px] uppercase tracking-wide text-muted"><tr>{s.table.columns.map((c) => <th key={c} className="px-3 py-2">{c}</th>)}</tr></thead>
                    <tbody>{s.table.rows.map((r, j) => <tr key={j} className="border-t border-line/70">{r.map((c, n) => <td key={n} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
              {s.premium && !paid && (
                <div className="relative overflow-hidden rounded-xl border border-gold/40 bg-gradient-to-b from-gold-soft/30 to-white p-6">
                  <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-b from-transparent to-white/80" />
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-gold-soft p-2 text-gold"><Lock className="h-4 w-4" /></span>
                      <div><p className="font-medium text-ink">Premium section</p><p className="text-sm text-muted">Unlock the full section and the licensed, password-protected PDF.</p></div>
                    </div>
                    {unlockSlot}
                  </div>
                </div>
              )}
            </div>
          </section>
        ))}
        <section id="citations" className="scroll-mt-24">
          <h2 className="border-b border-line pb-3 font-serif text-2xl">Citation register</h2>
          <ol className="mt-4 space-y-2 text-sm">
            {[...cites.values()].filter((c) => used.has(c.id) || c.kind === "source").map((c) => (
              <li key={c.id} id={`cite-${c.id}`} className={cn("rounded-lg border border-line bg-white px-3 py-2", c.kind === "source" && "border-l-4 border-l-gold")}>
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
