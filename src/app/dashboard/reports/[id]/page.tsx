import { notFound } from "next/navigation";
import { DEMO_PROFILES, workspace } from "@/lib/data/workspace";
import { getReportView } from "@/lib/data/reports";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport } from "@/services/report/builder";
import { ReportView } from "@/components/reports/report-view";
import { ReportProgress } from "@/components/dashboard/clients";
import { ShareCardButton } from "@/components/share/share-card";
import { SectionHeading, Notice } from "@/components/ui/misc";
import type { Report } from "@/services/report/types";
import { getT } from "@/i18n/server";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ws = await workspace();
  const { lang, t } = await getT();

  if (ws.mode === "demo") {
    const p = DEMO_PROFILES.find((x) => x.id === id);
    if (!p) notFound();
    const input = toBirthInput(p.form);
    const run = calculateAll(input, { lang });
    const report = buildBaseReport({ input, run, yearly: yearlyAnalysis(input, run.options.targetYear, { lang }), language: lang });
    return (
      <div className="space-y-8">
        <SectionHeading eyebrow={t("Laporan demo", "Demo report")} title={report.title} action={<ShareCardButton source={{ profileId: p.id }} />} />
        <ReportView report={report} />
      </div>
    );
  }

  let view;
  try {
    view = await getReportView(id);
  } catch {
    notFound();
  }
  const meta = view.meta as { title: string; status: string; birth_profile_id: string; progress: { key: string; label: string; status: string; note?: string }[] };
  const report = view.report as Report | null;
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Laporan", "Report")} title={meta.title} action={<ShareCardButton source={{ profileId: meta.birth_profile_id }} />} />
      {meta.status !== "completed" ? (
        <div className="max-w-xl space-y-3">
          <p className="text-sm text-muted">{t("Sedang dibuat — setiap langkah di bawah adalah proses nyata, ditampilkan saat selesai.", "Being generated — each step below is a real process, shown as it completes.")}</p>
          <ReportProgress reportId={id} initialSteps={meta.progress} status={meta.status} />
        </div>
      ) : report ? (
        <ReportView report={report} />
      ) : (
        <Notice tone="warn">{t("Isi laporan tidak tersedia.", "Report content is not available.")}</Notice>
      )}
    </div>
  );
}
