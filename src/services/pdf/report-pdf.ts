import PDFDocument from "pdfkit";
import { createHmac, randomBytes } from "node:crypto";
import type { Report, ReportStatement } from "@/services/report/types";

const C = {
  navy: "#14213D",
  ink: "#1F2328",
  muted: "#6B6F76",
  gold: "#A88B4A",
  paper: "#FBF9F4",
  line: "#E4DFD3",
  labels: {
    CALCULATED: "#2F5D8A",
    TRADITIONAL: "#7A5C1E",
    SYNTHESIS: "#5B4B8A",
    SPECULATIVE: "#8A5B4B",
    UNVERIFIED: "#7A7A7A",
  } as Record<ReportStatement["label"], string>,
};

export interface PdfOptions {
  mode: "licensed" | "preview";
  /** Required for licensed mode: the buyer opens the PDF with this password. */
  userPassword?: string;
  /** Secret used to derive a per-order owner password (prevents permission removal). */
  ownerSecret?: string;
  licensee?: string;
  orderRef?: string;
}

/**
 * Renders a report to PDF. Licensed PDFs use AES-256 (PDF 1.7 ext 3) with a
 * user password and restricted permissions (no copying, editing or page
 * extraction; printing allowed). Note: PDF permissions are honoured by
 * compliant readers but cannot technically prevent all copying — the
 * licensee watermark on every page provides traceability.
 */
export function renderReportPdf(report: Report, opts: PdfOptions): Promise<Buffer> {
  const licensed = opts.mode === "licensed";
  if (licensed && !opts.userPassword) throw new Error("A user password is required for licensed PDFs");
  const ownerPassword = licensed
    ? opts.ownerSecret
      ? createHmac("sha256", opts.ownerSecret).update(opts.orderRef ?? "").digest("hex")
      : randomBytes(24).toString("hex")
    : undefined;

  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 64, bottom: 72, left: 64, right: 64 },
    bufferPages: true,
    info: { Title: report.title, Author: "Birth Intelligence", Subject: report.subject, Creator: `Birth Intelligence engine ${report.engineVersion}` },
    ...(licensed
      ? {
          pdfVersion: "1.7ext3" as const,
          userPassword: opts.userPassword,
          ownerPassword,
          permissions: { printing: "highResolution" as const, modifying: false, copying: false, annotating: false, fillingForms: false, contentAccessibility: true, documentAssembly: false },
        }
      : {}),
  });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const W = doc.page.width;
  const H = doc.page.height;
  const left = doc.page.margins.left;
  const width = W - left - doc.page.margins.right;

  // ---- Cover
  doc.rect(0, 0, W, H).fill(C.navy);
  doc.rect(left, 140, 48, 2).fill(C.gold);
  doc.fillColor(C.gold).font("Helvetica").fontSize(10).text("BIRTH INTELLIGENCE", left, 110, { characterSpacing: 3 });
  doc.fillColor("#FFFFFF").font("Times-Roman").fontSize(34).text(report.subject, left, 170, { width });
  doc.moveDown(0.5).font("Helvetica").fontSize(12).fillColor("#C9CED8").text("Multi-system birth profile — calculations, traditions, sources and limitations", { width });
  doc.fontSize(9).fillColor("#9AA3B5").text(
    [`Generated ${report.generatedAt.slice(0, 10)}`, `Engine v${report.engineVersion}`, `Input hash ${report.inputHash.slice(0, 16)}…`, report.ai ? `AI synthesis: ${report.ai.provider} (${report.ai.model})` : "AI synthesis: not used"].join("   ·   "),
    left,
    H - 150,
    { width },
  );
  if (licensed) doc.fillColor(C.gold).fontSize(9).text(`Licensed to ${opts.licensee ?? "—"} · Order ${opts.orderRef ?? "—"} · Personal use only`, left, H - 120, { width });
  else doc.fillColor(C.gold).fontSize(11).text("PREVIEW EDITION — premium sections are abbreviated", left, H - 120, { width });

  // ---- Contents
  doc.addPage();
  doc.fillColor(C.ink).font("Times-Roman").fontSize(22).text("Contents");
  doc.moveDown(0.8);
  report.sections.forEach((s, i) => {
    doc.font("Helvetica").fontSize(10.5).fillColor(C.ink).text(`${String(i + 1).padStart(2, "0")}   ${s.title}`, { continued: !!(s.premium && !licensed) });
    if (s.premium && !licensed) doc.fillColor(C.gold).text("   (premium)");
    doc.moveDown(0.35);
  });
  doc.moveDown(1);
  doc.font("Helvetica-Bold").fontSize(9).fillColor(C.muted).text("STATEMENT LABELS");
  doc.moveDown(0.3);
  const legend: [ReportStatement["label"], string][] = [
    ["CALCULATED", "Directly produced by a deterministic calculation engine"],
    ["TRADITIONAL", "Documented interpretation within a named tradition, with a source"],
    ["SYNTHESIS", "AI-generated comparison across systems"],
    ["SPECULATIVE", "Weakly supported interpretation"],
    ["UNVERIFIED", "Source or method not sufficiently verified"],
  ];
  legend.forEach(([l, d]) => {
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(C.labels[l]).text(l.padEnd(13), { continued: true });
    doc.font("Helvetica").fillColor(C.ink).text(d);
  });
  doc.moveDown(1);
  doc.font("Helvetica-Oblique").fontSize(8.5).fillColor(C.muted).text(report.disclaimer, { width });

  // ---- Sections
  const ensure = (h: number) => {
    if (doc.y + h > H - doc.page.margins.bottom) doc.addPage();
  };
  report.sections.forEach((s, i) => {
    doc.addPage();
    doc.font("Helvetica").fontSize(9).fillColor(C.gold).text(`SECTION ${String(i + 1).padStart(2, "0")}`, { characterSpacing: 2 });
    doc.font("Times-Roman").fontSize(20).fillColor(C.ink).text(s.title);
    doc.moveTo(left, doc.y + 6).lineTo(left + width, doc.y + 6).lineWidth(0.5).strokeColor(C.line).stroke();
    doc.moveDown(1);
    if (!s.statements.length) doc.font("Helvetica-Oblique").fontSize(10).fillColor(C.muted).text("No statements could be produced for this section from the available data.");
    for (const st of s.statements) {
      ensure(40);
      doc.font("Helvetica-Bold").fontSize(7).fillColor(C.labels[st.label]).text(st.label + (st.systems.length ? `  ·  ${st.systems.join(", ")}` : ""), { characterSpacing: 0.6 });
      doc.font("Helvetica").fontSize(10.5).fillColor(C.ink).text(st.text, { width, lineGap: 2 });
      if (st.citations.length) doc.font("Helvetica").fontSize(7.5).fillColor(C.muted).text(`[${st.citations.map((c) => c.replace(/^method:/, "M:").replace(/^source:/, "S:")).join("] [")}]`);
      doc.moveDown(0.6);
    }
    if (s.table) {
      ensure(60);
      const cols = s.table.columns.length;
      const colW = width / cols;
      doc.moveDown(0.4);
      const row = (cells: (string | number)[], bold: boolean) => {
        const heights = cells.map((c) => doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(8.5).heightOfString(String(c), { width: colW - 8 }));
        const h = Math.max(...heights) + 6;
        ensure(h);
        const y = doc.y;
        if (bold) doc.rect(left, y, width, h).fill("#F1EDE3");
        cells.forEach((c, k) => doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(8.5).fillColor(C.ink).text(String(c), left + k * colW + 4, y + 3, { width: colW - 8 }));
        doc.moveTo(left, y + h).lineTo(left + width, y + h).lineWidth(0.3).strokeColor(C.line).stroke();
        doc.x = left;
        doc.y = y + h;
      };
      row(s.table.columns, true);
      s.table.rows.forEach((r) => row(r, false));
    }
    if (s.premium && !licensed) {
      ensure(50);
      doc.moveDown(1);
      const y0 = doc.y;
      doc.roundedRect(left, y0, width, 40, 4).fill("#F6F1E4");
      doc.fillColor(C.gold).font("Helvetica-Bold").fontSize(9).text("Unlock the full section in the licensed PDF edition.", left + 12, y0 + 15, { width: width - 24 });
      doc.x = left;
      doc.y = y0 + 48;
    }
  });

  // ---- Citations
  doc.addPage();
  doc.font("Times-Roman").fontSize(20).fillColor(C.ink).text("Citation register");
  doc.moveDown(0.8);
  for (const c of report.citations) {
    ensure(30);
    doc.font("Helvetica-Bold").fontSize(8).fillColor(C.navy).text(c.id, { continued: true });
    doc.font("Helvetica").fillColor(C.muted).text(`  [${c.verification}]`);
    doc.font("Helvetica").fontSize(9).fillColor(C.ink).text(c.label, { width });
    if (c.url) doc.fillColor(C.labels.CALCULATED).fontSize(8).text(c.url, { link: c.url, underline: false });
    doc.moveDown(0.4);
  }

  // ---- Footer / watermark on every page except the cover
  const range = doc.bufferedPageRange();
  for (let p = 1; p < range.count; p++) {
    doc.switchToPage(p);
    const footerY = H - 48;
    const savedBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // writing inside the margin must not trigger a page break
    doc.save();
    doc.font("Helvetica").fontSize(7.5).fillColor(C.muted);
    const mark = licensed ? `Licensed to ${opts.licensee} · ${opts.orderRef} · Not for redistribution` : "PREVIEW · Birth Intelligence";
    doc.text(mark, left, footerY, { width: width - 60, lineBreak: false });
    doc.text(`${p + 1} / ${range.count}`, left + width - 60, footerY, { width: 60, align: "right", lineBreak: false });
    if (!licensed) {
      doc.rotate(-35, { origin: [W / 2, H / 2] });
      doc.font("Helvetica-Bold").fontSize(64).fillColor(C.gold).opacity(0.08).text("PREVIEW", 0, H / 2 - 40, { width: W, align: "center", lineBreak: false });
    }
    doc.restore();
    doc.page.margins.bottom = savedBottom;
  }
  doc.end();
  return done;
}
