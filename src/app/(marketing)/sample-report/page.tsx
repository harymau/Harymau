import type { Metadata } from "next";
import { DEMO_PROFILES } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport } from "@/services/report/builder";
import { ShareCardButton } from "@/components/share/share-card";
import { ReportView } from "@/components/reports/report-view";
import { SectionHeading } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Contoh laporan" };
export const revalidate = 86400;

export default function SampleReport() {
  const p = DEMO_PROFILES[0];
  const input = toBirthInput(p.form);
  const run = calculateAll(input, { targetYear: 2026 });
  const report = buildBaseReport({ input, run, yearly: yearlyAnalysis(input, 2026) });
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Contoh laporan · profil fiktif" title={report.title} description="Dibuat langsung dari mesin perhitungan tanpa AI. Semua laporan dan kartu Story gratis." action={<ShareCardButton source={{ profileId: p.id }} />} />
      <ReportView report={report} />
    </main>
  );
}
