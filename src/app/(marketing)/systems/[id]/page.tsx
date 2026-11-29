import { notFound } from "next/navigation";
import Link from "next/link";
import { SYSTEMS, getSystem, sysFamily, sysName } from "@/modules/registry";
import { getT } from "@/i18n/server";
import { SectionHeading } from "@/components/ui/misc";
import { MethodologyPanel } from "@/components/systems/system-view";
import { ButtonLink } from "@/components/ui/button";

export function generateStaticParams() {
  return SYSTEMS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { lang } = await getT();
  const s = getSystem((await params).id);
  return { title: s ? sysName(s, lang) : "Birth Intelligence" };
}

export default async function SystemPage({ params }: { params: Promise<{ id: string }> }) {
  const s = getSystem((await params).id);
  if (!s) notFound();
  const m = s.methodology;
  const { lang, t } = await getT();
  const name = sysName(s, lang);
  return (
    <main className="mx-auto max-w-4xl space-y-10 px-4 py-12 md:px-6">
      <Link href="/systems" className="text-sm text-muted hover:text-ink">{t("← Semua sistem", "← All systems")}</Link>
      <SectionHeading eyebrow={sysFamily(s, lang)} title={name} description={m.summary} />
      <div className="grid gap-4 sm:grid-cols-3">
        {(["time", "location", "sex"] as const).map((k) => (
          <div key={k} className="glass rounded-3xl border p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{k === "sex" ? t("Jenis kelamin", "Sex") : k === "time" ? t("Jam lahir", "Birth time") : t("Koordinat", "Coordinates")}</p>
            <p className="mt-1 font-medium">{s.requires[k] ? t("Wajib", "Required") : s.optional?.[k] ? t("Opsional (memperkaya)", "Optional (enriches)") : t("Tidak dipakai", "Not used")}</p>
          </div>
        ))}
      </div>
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">{t("Konvensi", "Conventions")} {lang === "id" && <span className="text-sm font-normal text-muted">(teks teknis berbahasa Inggris)</span>}</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">{m.conventions.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">{t("Rumus", "Formula")}</h2>
        <pre className="overflow-x-auto rounded-lg border border-line glass p-4 text-xs leading-relaxed">{m.formula.join("\n")}</pre>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">{t("Batasan", "Limitations")}</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">{m.limitations.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>
      <MethodologyPanel systemId={s.id} lang={lang} />
      <ButtonLink href="/calculator">{t("Hitung", "Calculate")} {name.split(" (")[0]}</ButtonLink>
    </main>
  );
}
