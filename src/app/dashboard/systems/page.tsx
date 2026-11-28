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
      <SectionHeading eyebrow="Systems & methods" title="Availability matrix" description={`Engine v${ENGINE_VERSION} · ephemeris ${EPHEMERIS.name} ${EPHEMERIS.version}. Status per profile shows exactly which systems your data supports.`} />
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-paper text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">System</th><th className="px-4 py-3">Version</th>{runs.map(({ p }) => <th key={p.id} className="px-4 py-3">{p.form.preferredName || p.form.fullName}</th>)}</tr></thead>
          <tbody>
            {SYSTEMS.map((s) => (
              <tr key={s.id} className="border-t border-line/70">
                <td className="px-4 py-3"><Link className="font-medium hover:text-navy" href={`/systems/${s.id}`}>{s.name}</Link></td>
                <td className="px-4 py-3 font-mono text-xs">{s.version}</td>
                {runs.map(({ p, run }) => <td key={p.id} className="px-4 py-3"><StatusBadge status={run.results.find((r) => r.systemId === s.id)!.status} /></td>)}
              </tr>
            ))}
            {FUTURE_SYSTEMS.map((s) => (
              <tr key={s.id} className="border-t border-line/70 text-muted">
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
