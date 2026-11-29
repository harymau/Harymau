import Link from "next/link";
import type { Metadata } from "next";
import { SYSTEMS, FUTURE_SYSTEMS, futureReason, sysFamily, sysName } from "@/modules/registry";
import { getT } from "@/i18n/server";
import { SectionHeading } from "@/components/ui/misc";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Clock, MapPin, User } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Sistem", "Systems") };
}

export default async function SystemsPage() {
  const { lang, t } = await getT();
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
      <SectionHeading eyebrow={t("Katalog", "Catalogue")} title={t("Sistem & metodologi yang didukung", "Supported systems & methodologies")} description={t("Setiap sistem adalah modul mandiri berversi dengan kebutuhan input, konvensi, rumus, pengujian dan referensi yang jelas. Status mencerminkan validasi, bukan popularitas.", "Each system is an independent, versioned module with explicit inputs, conventions, formulas, tests and references. Status reflects validation, not popularity.")} />
      <div className="grid gap-4 md:grid-cols-2">
        {SYSTEMS.map((s) => (
          <Link key={s.id} href={`/systems/${s.id}`} className="group glass rounded-3xl border p-5 transition hover:border-violet-400/50 hover:shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{sysFamily(s, lang)}</p>
                <h2 className="mt-1 text-xl font-semibold group-hover:text-white">{sysName(s, lang)}</h2>
              </div>
              <StatusBadge status={s.version.startsWith("0.") || s.id === "nine-star-ki" ? "partial" : "available"} />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{s.methodology.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge className="border-line text-ink-2">v{s.version}</Badge>
              {s.requires.time && <Badge className="border-sky-400/30 text-sky-300"><Clock className="h-3 w-3" /> {t("butuh jam lahir", "needs birth time")}</Badge>}
              {s.requires.sex && <Badge className="border-sky-400/30 text-sky-300"><User className="h-3 w-3" /> {t("rumus tradisional berbasis jenis kelamin", "traditional sex-based formula")}</Badge>}
              {s.optional?.location && <Badge className="border-line text-muted"><MapPin className="h-3 w-3" /> {t("koordinat untuk rumah", "coordinates for houses")}</Badge>}
            </div>
          </Link>
        ))}
      </div>
      <div>
        <h2 className="mb-4 text-2xl font-semibold">{t("Dalam katalog, belum dihitung", "Catalogued, not yet calculated")}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {FUTURE_SYSTEMS.map((s) => (
            <div key={s.id} className="rounded-xl border border-dashed border-line p-5">
              <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">{sysName(s, lang)}</h3><StatusBadge status={s.status} /></div>
              <p className="mt-2 text-sm text-muted">{futureReason(s, lang)}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
