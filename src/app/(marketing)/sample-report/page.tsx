import type { Metadata } from "next";
import { DEMO_PROFILES } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport, redactPremium } from "@/services/report/builder";
import { ReportView } from "@/components/reports/report-view";
import { SectionHeading } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Sample report" };
export const revalidate = 86400;

export default function SampleReport() {
  const p = DEMO_PROFILES[0];
  const input = toBirthInput(p.form);
  const run = calculateAll(input, { targetYear: 2026 });
  const report = redactPremium(buildBaseReport({ input, run, yearly: yearlyAnalysis(input, 2026) }));
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Sample report · fictional profile" title={report.title} description="This preview is generated live from the calculation engine without AI. Premium sections show their first statement only; the licensed PDF contains everything." />
      <ReportView report={report} paid={false} />
    </main>
  );
}
