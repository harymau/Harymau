import { loadProfiles } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { yearlyAnalysis } from "@/modules/yearly";
import { SectionHeading, KeyValue, Notice, EmptyState } from "@/components/ui/misc";
import { Select, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { SimpleBars } from "@/components/charts/recharts";
import { LabelBadge } from "@/components/ui/badge";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default async function YearlyPage({ searchParams }: { searchParams: Promise<{ profile?: string; year?: string }> }) {
  const sp = await searchParams;
  const { profiles } = await loadProfiles();
  if (!profiles.length) return <EmptyState title="Create a profile first" />;
  const profile = profiles.find((p) => p.id === sp.profile) ?? profiles[0];
  const year = Math.min(2200, Math.max(1800, Number(sp.year) || new Date().getFullYear()));
  const y = yearlyAnalysis(toBirthInput(profile.form), year);
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Yearly analysis" title={`${year} — ${profile.form.preferredName || profile.form.fullName}`} description="Calculated annual cycles from several traditions. These describe symbolic timing within each tradition; they are not guaranteed future events." />
      <form className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-white p-4" method="get">
        <label className="flex-1 text-sm">Profile<Select name="profile" defaultValue={profile.id} className="mt-1">{profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></label>
        <label className="w-32 text-sm">Year<Input name="year" type="number" min={1800} max={2200} defaultValue={year} className="mt-1" /></label>
        <Button type="submit">Analyse</Button>
      </form>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">BaZi annual pillar</p>
          <p className="mt-1 font-serif text-4xl">{y.bazi?.hanzi}</p>
          <p className="text-sm">{y.bazi?.pillar} · {y.bazi?.tenGodStem.split(" (")[0]}</p>
          <p className="mt-1 text-xs text-muted">From Li Chun {y.bazi?.liChun.slice(0, 10)}</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Personal Year</p>
          <p className="mt-1 font-serif text-4xl">{y.numerology.personalYear}</p>
          <p className="text-sm text-muted">Pythagorean, reduced 1–9</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Nine Star Ki year</p>
          <p className="mt-1 font-serif text-2xl">{y.nineStarKi.name}</p>
          <p className="text-sm text-muted">Solar year from ~4 February</p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="mb-2 text-sm font-medium">Personal months</p>
          <SimpleBars data={y.numerology.months.map((m) => ({ month: MONTHS[m.month - 1], value: m.value }))} xKey="month" yKey="value" />
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="mb-2 text-sm font-medium">Vimshottari periods overlapping {year}</p>
          <KeyValue className="sm:grid-cols-1" items={y.dasha.map((d) => [`${d.maha} / ${d.antar}`, `${d.from} → ${d.to}`])} />
        </div>
      </div>
      <div className="rounded-xl border border-line bg-white p-5">
        <p className="mb-3 text-sm font-medium">Important calculated dates</p>
        <ol className="relative space-y-3 border-l border-line pl-5">
          {y.importantDates.map((d, i) => (
            <li key={i} className="text-sm">
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-gold" />
              <span className="font-mono text-xs text-muted">{d.date}</span> <LabelBadge label="CALCULATED" /> <span className="ml-1">{d.label}</span>
            </li>
          ))}
        </ol>
      </div>
      <Notice title="Methodology">
        <ul className="list-disc space-y-1 pl-4">{y.methodology.map((m) => <li key={m}>{m}</li>)}</ul>
      </Notice>
    </div>
  );
}
