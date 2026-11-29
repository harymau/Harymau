import { loadProfiles } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { yearlyAnalysis } from "@/modules/yearly";
import { SectionHeading, KeyValue, Notice, EmptyState } from "@/components/ui/misc";
import { Select, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { SimpleBars } from "@/components/charts/recharts";
import { LabelBadge } from "@/components/ui/badge";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function YearlyPage({ searchParams }: { searchParams: Promise<{ profile?: string; year?: string }> }) {
  const sp = await searchParams;
  const { profiles } = await loadProfiles();
  if (!profiles.length) return <EmptyState title="Buat profil terlebih dahulu" />;
  const profile = profiles.find((p) => p.id === sp.profile) ?? profiles[0];
  const year = Math.min(2200, Math.max(1800, Number(sp.year) || new Date().getFullYear()));
  const y = yearlyAnalysis(toBirthInput(profile.form), year);
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Analisis tahunan" title={`${year} — ${profile.form.preferredName || profile.form.fullName}`} description="Siklus tahunan dari berbagai tradisi. Ini menggambarkan waktu simbolis dalam tiap tradisi — bukan kepastian peristiwa di masa depan." />
      <form className="flex flex-wrap items-end gap-3 glass rounded-3xl border p-4" method="get">
        <label className="flex-1 text-sm">Profil<Select name="profile" defaultValue={profile.id} className="mt-1">{profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></label>
        <label className="w-32 text-sm">Tahun<Input name="year" type="number" min={1800} max={2200} defaultValue={year} className="mt-1" /></label>
        <Button type="submit">Analisis</Button>
      </form>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="glass rounded-3xl border p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Pilar tahunan BaZi</p>
          <p className="mt-1 text-4xl font-semibold">{y.bazi?.hanzi}</p>
          <p className="text-sm">{y.bazi?.pillar} · {y.bazi?.tenGodStem.split(" (")[0]}</p>
          <p className="mt-1 text-xs text-muted">Mulai Li Chun {y.bazi?.liChun.slice(0, 10)}</p>
        </div>
        <div className="glass rounded-3xl border p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Tahun Pribadi</p>
          <p className="mt-1 text-4xl font-semibold">{y.numerology.personalYear}</p>
          <p className="text-sm text-muted">Pythagoras, direduksi 1–9</p>
        </div>
        <div className="glass rounded-3xl border p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Bintang tahun Nine Star Ki</p>
          <p className="mt-1 text-2xl font-semibold">{y.nineStarKi.name}</p>
          <p className="text-sm text-muted">Tahun matahari mulai ±4 Februari</p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-3xl border p-5">
          <p className="mb-2 text-sm font-medium">Bulan pribadi</p>
          <SimpleBars data={y.numerology.months.map((m) => ({ month: MONTHS[m.month - 1], value: m.value }))} xKey="month" yKey="value" />
        </div>
        <div className="glass rounded-3xl border p-5">
          <p className="mb-2 text-sm font-medium">Periode Vimshottari di tahun {year}</p>
          <KeyValue className="sm:grid-cols-1" items={y.dasha.map((d) => [`${d.maha} / ${d.antar}`, `${d.from} → ${d.to}`])} />
        </div>
      </div>
      <div className="glass rounded-3xl border p-5">
        <p className="mb-3 text-sm font-medium">Tanggal penting hasil perhitungan</p>
        <ol className="relative space-y-3 border-l border-white/15 pl-5">
          {y.importantDates.map((d, i) => (
            <li key={i} className="text-sm">
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-gold" />
              <span className="font-mono text-xs text-muted">{d.date}</span> <LabelBadge label="CALCULATED" /> <span className="ml-1">{d.label}</span>
            </li>
          ))}
        </ol>
      </div>
      <Notice title="Metodologi">
        <ul className="list-disc space-y-1 pl-4">{y.methodology.map((m) => <li key={m}>{m}</li>)}</ul>
      </Notice>
    </div>
  );
}
