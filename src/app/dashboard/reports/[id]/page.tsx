import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEMO_PROFILES, workspace } from "@/lib/data/workspace";
import { getReportView } from "@/lib/data/reports";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport, redactPremium } from "@/services/report/builder";
import { ReportView } from "@/components/reports/report-view";
import { CheckoutReturn, PdfButtons, ReportProgress, UnlockButton } from "@/components/dashboard/clients";
import { SectionHeading, Notice } from "@/components/ui/misc";
import type { Report } from "@/services/report/types";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ws = await workspace();

  if (ws.mode === "demo") {
    const p = DEMO_PROFILES.find((x) => x.id === id);
    if (!p) notFound();
    const input = toBirthInput(p.form);
    const run = calculateAll(input);
    const report = redactPremium(buildBaseReport({ input, run, yearly: yearlyAnalysis(input, run.options.targetYear), language: p.form.preferredLanguage }));
    return (
      <div className="space-y-8">
        <SectionHeading eyebrow="Demo report" title={report.title} action={<PdfButtons reportId={id} paid={false} demoHref={`/api/demo/pdf?profile=${id}`} />} />
        <ReportView report={report} paid={false} unlockSlot={<UnlockButton reportId={id} demo />} />
      </div>
    );
  }

  let view;
  try {
    view = await getReportView(id);
  } catch {
    notFound();
  }
  const meta = view.meta as { title: string; status: string; progress: { key: string; label: string; status: string; note?: string }[]; error?: string };
  const report = view.report as Report | null;
  return (
    <div className="space-y-8">
      <Suspense><CheckoutReturn /></Suspense>
      <SectionHeading eyebrow={view.paid ? "Licensed report" : "Report"} title={meta.title} action={report ? <PdfButtons reportId={id} paid={view.paid} /> : null} />
      {view.paid && view.order && (
        <Notice title="Your PDF password">
          The licensed PDF opens with <code className="rounded bg-white px-1.5 py-0.5 font-mono text-ink">{String(view.order.pdf_password)}</code>. It is also listed under Purchases. Copying and editing are disabled; printing is allowed.
        </Notice>
      )}
      {meta.status !== "completed" ? (
        <div className="max-w-xl space-y-3">
          <p className="text-sm text-muted">Generating — each step below is real work, shown as it completes.</p>
          <ReportProgress reportId={id} initialSteps={meta.progress} status={meta.status} />
        </div>
      ) : report ? (
        <ReportView report={report} paid={view.paid} unlockSlot={<UnlockButton reportId={id} />} />
      ) : (
        <Notice tone="warn">Report content is unavailable. Check that SUPABASE_SERVICE_ROLE_KEY is configured.</Notice>
      )}
    </div>
  );
}
