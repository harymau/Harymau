import { notFound } from "next/navigation";
import Link from "next/link";
import { SYSTEMS, getSystem } from "@/modules/registry";
import { SectionHeading } from "@/components/ui/misc";
import { MethodologyPanel } from "@/components/systems/system-view";
import { ButtonLink } from "@/components/ui/button";

export function generateStaticParams() {
  return SYSTEMS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: getSystem((await params).id)?.name ?? "System" };
}

export default async function SystemPage({ params }: { params: Promise<{ id: string }> }) {
  const s = getSystem((await params).id);
  if (!s) notFound();
  const m = s.methodology;
  return (
    <main className="mx-auto max-w-4xl space-y-10 px-4 py-12 md:px-6">
      <Link href="/systems" className="text-sm text-muted hover:text-ink">← All systems</Link>
      <SectionHeading eyebrow={s.family} title={s.name} description={m.summary} />
      <div className="grid gap-4 sm:grid-cols-3">
        {(["time", "location", "sex"] as const).map((k) => (
          <div key={k} className="rounded-xl border border-line bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{k === "sex" ? "Sex input" : k === "time" ? "Birth time" : "Coordinates"}</p>
            <p className="mt-1 font-medium">{s.requires[k] ? "Required" : s.optional?.[k] ? "Optional (enriches)" : "Not used"}</p>
          </div>
        ))}
      </div>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Conventions</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">{m.conventions.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Formula</h2>
        <pre className="overflow-x-auto rounded-lg border border-line bg-white p-4 text-xs leading-relaxed">{m.formula.join("\n")}</pre>
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Limitations</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">{m.limitations.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>
      <MethodologyPanel systemId={s.id} />
      <ButtonLink href="/calculator">Calculate {s.name.split(" (")[0]}</ButtonLink>
    </main>
  );
}
