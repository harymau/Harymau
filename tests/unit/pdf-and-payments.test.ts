import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createHash, createHmac } from "node:crypto";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport, redactPremium } from "@/services/report/builder";
import { renderReportPdf } from "@/services/pdf/report-pdf";
import { generatePdfPassword } from "@/services/pdf/password";
import { verifyMidtransSignature, verifyStripeSignature } from "@/services/payments/providers";
import { validateDraft } from "@/services/ai/schema";
import { assessSource } from "@/services/research/evaluate";
import { NUR_HARYANTO } from "../fixtures/profiles";
import fs from "node:fs";

const run = calculateAll(NUR_HARYANTO, { targetYear: 2026 });
const yearly = yearlyAnalysis(NUR_HARYANTO, 2026);
const report = buildBaseReport({ input: NUR_HARYANTO, run, yearly });

describe("Report builder", () => {
  it("produces all 17 sections with labelled statements", () => {
    expect(report.sections).toHaveLength(17);
    expect(report.sections.every((s) => s.statements.every((st) => ["CALCULATED", "UNVERIFIED"].includes(st.label)))).toBe(true);
    expect(report.sections.find((s) => s.key === "core_identity")!.statements.length).toBeGreaterThan(3);
  });
  it("every CALCULATED statement cites methodologies that exist", () => {
    const ids = new Set(report.citations.map((c) => c.id));
    for (const s of report.sections) for (const st of s.statements) for (const c of st.citations) expect(ids.has(c)).toBe(true);
  });
  it("redacts premium sections", () => {
    const red = redactPremium(report);
    expect(red.sections.filter((s) => s.premium).every((s) => s.statements.length <= 1 && !s.table)).toBe(true);
  });
  it("yearly analysis is calculated", () => {
    expect(yearly.bazi?.pillar).toBe("Bing Wu");
    expect(yearly.importantDates.length).toBeGreaterThan(2);
  });
});

describe("PDF", () => {
  it("licensed PDF is AES-256 encrypted with restricted permissions", async () => {
    const buf = await renderReportPdf(report, { mode: "licensed", userPassword: "TEST-PASS-1234", ownerSecret: "s3cret", licensee: "Nur Haryanto", orderRef: "BI-TEST" });
    const s = buf.toString("latin1");
    expect(s.startsWith("%PDF-1.7")).toBe(true);
    expect(s).toContain("/Encrypt");
    expect(s).toMatch(/\/V 5/); // AES-256 security handler
    fs.mkdirSync("tests/.output", { recursive: true });
    fs.writeFileSync("tests/.output/licensed.pdf", buf);
  });
  it("preview PDF is not encrypted", async () => {
    const buf = await renderReportPdf(redactPremium(report), { mode: "preview" });
    expect(buf.toString("latin1")).not.toContain("/Encrypt");
    fs.writeFileSync("tests/.output/preview.pdf", buf);
  });
  it("passwords are human-friendly and random", () => {
    const a = generatePdfPassword();
    expect(a).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(a).not.toBe(generatePdfPassword());
  });
});

describe("Payment webhook signatures", () => {
  it("Midtrans SHA-512 signature", () => {
    const n = { order_id: "BI-1", status_code: "200", gross_amount: "49000.00" };
    const sig = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + "SB-key").digest("hex");
    expect(verifyMidtransSignature({ ...n, signature_key: sig }, "SB-key")).toBe(true);
    expect(verifyMidtransSignature({ ...n, signature_key: sig }, "other")).toBe(false);
  });
  it("Stripe v1 signature with tolerance", () => {
    const raw = '{"id":"evt_1"}';
    const t = Math.floor(Date.now() / 1000);
    const v1 = createHmac("sha256", "whsec_x").update(`${t}.${raw}`).digest("hex");
    expect(verifyStripeSignature(raw, `t=${t},v1=${v1}`, "whsec_x")).toBe(true);
    expect(verifyStripeSignature(raw + " ", `t=${t},v1=${v1}`, "whsec_x")).toBe(false);
    expect(verifyStripeSignature(raw, `t=${t - 1000},v1=${v1}`, "whsec_x")).toBe(false);
  });
});

describe("AI output validation", () => {
  const allowed = { citations: new Set(["method:bazi", "source:abc"]), systems: new Set(["bazi", "western"]), sections: new Set(["career"]) };
  it("removes fabricated citations and downgrades uncited traditional claims", () => {
    const { sections, issues } = validateDraft(
      { sections: [{ key: "career", statements: [
        { text: "a", label: "TRADITIONAL", systems: ["bazi"], citations: ["source:fake"] },
        { text: "b", label: "TRADITIONAL", systems: ["bazi"], citations: ["source:abc"] },
        { text: "c", label: "SYNTHESIS", systems: ["bazi", "made-up"], citations: [] },
      ] }, { key: "bogus", statements: [] }] },
      allowed,
    );
    expect(sections[0].statements[0]).toMatchObject({ label: "UNVERIFIED", citations: [] });
    expect(sections[0].statements[1].label).toBe("TRADITIONAL");
    expect(sections[0].statements[2].systems).toEqual(["bazi"]);
    expect(sections).toHaveLength(1);
    expect(issues.length).toBeGreaterThan(0);
  });
  it("rejects CALCULATED labels from the model", () => {
    const r = validateDraft({ sections: [{ key: "career", statements: [{ text: "x", label: "CALCULATED", systems: [], citations: [] }] }] }, allowed);
    expect(r.sections).toHaveLength(0);
  });
});

describe("Source evaluation", () => {
  it("classifies domains", () => {
    expect(assessSource("https://github.com/cosinekitty/astronomy", {}).category).toBe("B");
    expect(assessSource("https://www.reddit.com/r/astrology/x", {}).category).toBe("F");
    expect(assessSource("https://en.wikipedia.org/wiki/Bazi", {}).category).toBe("E");
  });
});
