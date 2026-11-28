import { features } from "@/config/env";
import { DEMO_PROFILES } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport, redactPremium } from "@/services/report/builder";
import { renderReportPdf } from "@/services/pdf/report-pdf";

export const runtime = "nodejs";

/** Preview PDF of a fictional demo profile (always watermarked, never licensed). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("profile") ?? DEMO_PROFILES[0].id;
  const p = DEMO_PROFILES.find((x) => x.id === id);
  if (!p) return new Response("Not found", { status: 404 });
  const input = toBirthInput(p.form);
  const run = calculateAll(input);
  const report = redactPremium(buildBaseReport({ input, run, yearly: yearlyAnalysis(input, run.options.targetYear) }));
  const buf = await renderReportPdf(report, { mode: "preview" });
  return new Response(new Uint8Array(buf), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="sample-${features.supabase ? "preview" : "demo"}.pdf"` } });
}
