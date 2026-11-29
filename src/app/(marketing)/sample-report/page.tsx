import type { Metadata } from "next";
import { DEMO_PROFILES } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport } from "@/services/report/builder";
import { ShareCardButton } from "@/components/share/share-card";
import { ReportView } from "@/components/reports/report-view";
import { SectionHeading } from "@/components/ui/misc";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Contoh laporan", "Sample report") };
}

export default async function SampleReport() {
  const { lang, t } = await getT();
  const p = DEMO_PROFILES[0];
  const input = toBirthInput(p.form);
  const run = calculateAll(input, { targetYear: 2026, lang });
  const report = buildBaseReport({ input, run, yearly: yearlyAnalysis(input, 2026, { lang }), language: lang });
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-12 md:px-6">
      <SectionHeading eyebrow={t("Contoh laporan · profil fiktif", "Sample report · fictional profile")} title={report.title} description={t("Dibuat langsung dari mesin perhitungan tanpa AI. Semua laporan dan kartu Story gratis.", "Generated directly by the calculation engine without AI. All reports and Story cards are free.")} action={<ShareCardButton source={{ profileId: p.id }} />} />
      <ReportView report={report} />
    </main>
  );
}
