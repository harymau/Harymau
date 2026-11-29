import Link from "next/link";
import { SYSTEMS, FUTURE_SYSTEMS } from "@/modules/registry";
import { loadProfiles } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll, ENGINE_VERSION } from "@/modules/engine";
import { SectionHeading } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { EPHEMERIS } from "@/services/astronomy/ephemeris";

export default async function SystemsDashboard() {
  const { profiles } = await loadProfiles();
  const runs = profiles.slice(0, 5).map((p) => ({ p, run: calculateAll(toBirthInput(p.form)) }));
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Sistem & metode" title="Matriks ketersediaan" description={`Mesin v${ENGINE_VERSION} · efemeris ${EPHEMERIS.name} ${EPHEMERIS.version}. Status per profil menunjukkan sistem mana yang didukung datamu.`} />
      <div className="overflow-x-auto glass rounded-3xl border">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Sistem</th><th className="px-4 py-3">Versi</th>{runs.map(({ p }) => <th key={p.id} className="px-4 py-3">{p.form.preferredName || p.form.fullName}</th>)}</tr></thead>
          <tbody>
            {SYSTEMS.map((s) => (
              <tr key={s.id} className="border-t border-white/10">
                <td className="px-4 py-3"><Link className="font-medium hover:text-white" href={`/systems/${s.id}`}>{s.name}</Link></td>
                <td className="px-4 py-3 font-mono text-xs">{s.version}</td>
                {runs.map(({ p, run }) => <td key={p.id} className="px-4 py-3"><StatusBadge status={run.results.find((r) => r.systemId === s.id)!.status} /></td>)}
              </tr>
            ))}
            {FUTURE_SYSTEMS.map((s) => (
              <tr key={s.id} className="border-t border-white/10 text-muted">
                <td className="px-4 py-3">{s.name}</td><td className="px-4 py-3">—</td>
                {runs.map(({ p }) => <td key={p.id} className="px-4 py-3"><StatusBadge status={s.status} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
