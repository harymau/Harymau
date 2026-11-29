import { loadProfiles } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { SYSTEMS, sysFamily, sysName } from "@/modules/registry";
import { getT } from "@/i18n/server";
import { SectionHeading, EmptyState, Notice } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { buildBaseReport } from "@/services/report/builder";

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ profiles?: string; pid?: string | string[] }> }) {
  const sp = await searchParams;
  const { lang, t } = await getT();
  const { profiles } = await loadProfiles();
  if (!profiles.length) return <EmptyState title={t("Buat profil terlebih dahulu", "Create a profile first")} />;
  const wanted = sp.pid ? [sp.pid].flat() : sp.profiles?.split(",").filter(Boolean);
  const chosen = (wanted?.length ? profiles.filter((p) => wanted.includes(p.id)) : profiles).slice(0, 4);
  const runs = chosen.map((p) => ({ p, run: calculateAll(toBirthInput(p.form), { lang }) }));
  const first = runs[0];
  const contradictions = buildBaseReport({ input: toBirthInput(first.p.form), run: first.run, language: lang }).sections.find((s) => s.key === "contradictions")!;
  const cross = buildBaseReport({ input: toBirthInput(first.p.form), run: first.run, language: lang }).sections.find((s) => s.key === "cross_system")!;
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Antar-sistem", "Cross-system")} title={t("Sistem berdampingan", "Systems side by side")} description={t("Hasil ditampilkan persis seperti dihitung. Sistem yang berbeda tidak dilebur jadi satu narasi dan tidak disajikan sebagai saling membuktikan.", "Results are shown exactly as calculated. Different systems are not merged into one narrative and are not presented as confirming each other.")} />
      <form method="get" className="flex flex-wrap gap-2 glass rounded-3xl border p-4 text-sm">
        {profiles.map((p) => (
          <label key={p.id} className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-1"><input type="checkbox" name="pid" value={p.id} defaultChecked={chosen.some((c) => c.id === p.id)} />{p.label}</label>
        ))}
        <button type="submit" className="ml-auto cursor-pointer rounded-md bg-gradient-to-r from-violet-500 to-sky-500 px-4 py-1 text-white">{t("Bandingkan", "Compare")}</button>
      </form>
      <div className="overflow-x-auto glass rounded-3xl border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted">
            <tr><th className="px-4 py-3">{t("Sistem", "System")}</th>{runs.map(({ p }) => <th key={p.id} className="px-4 py-3">{p.form.preferredName || p.form.fullName}</th>)}</tr>
          </thead>
          <tbody>
            {SYSTEMS.map((s) => (
              <tr key={s.id} className="border-t border-white/10 align-top">
                <td className="px-4 py-3"><span className="font-medium">{sysName(s, lang)}</span><span className="block text-xs text-muted">{sysFamily(s, lang)}</span></td>
                {runs.map(({ p, run }) => {
                  const r = run.results.find((x) => x.systemId === s.id)!;
                  return <td key={p.id} className="px-4 py-3"><div className="mb-1"><StatusBadge status={r.status} /></div><span className="text-ink-2">{r.summary}</span></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Notice title={`${t("Perbedaan", "Differences")} — ${first.p.form.preferredName || first.p.form.fullName}`}><ul className="list-disc space-y-1 pl-4">{contradictions.statements.map((s, i) => <li key={i}>{s.text}</li>)}</ul></Notice>
        <Notice title={t("Cara membaca hasil antar-sistem", "How to read cross-system results")}><ul className="list-disc space-y-1 pl-4">{cross.statements.map((s, i) => <li key={i}>{s.text}</li>)}</ul></Notice>
      </div>
    </div>
  );
}
