import { describe, expect, it } from "vitest";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport } from "@/services/report/builder";
import { validateDraft } from "@/services/ai/schema";
import { assessSource } from "@/services/research/evaluate";
import { shareCardData, SHARE_FORMATS } from "@/services/share/items";
import { renderShareCard } from "@/services/share/card";
import { NUR_HARYANTO } from "../fixtures/profiles";
import fs from "node:fs";

const run = calculateAll(NUR_HARYANTO, { targetYear: 2026 });
const yearly = yearlyAnalysis(NUR_HARYANTO, 2026);
const report = buildBaseReport({ input: NUR_HARYANTO, run, yearly });

describe("Report builder", () => {
  it("produces all 17 sections with labelled statements", () => {
    expect(report.sections).toHaveLength(18);
    expect(report.sections[0].key).toBe("conclusion");
    expect(report.sections.every((s) => s.statements.every((st) => ["CALCULATED", "UNVERIFIED", "SYNTHESIS"].includes(st.label)))).toBe(true);
    expect(report.sections.find((s) => s.key === "core_identity")!.statements.length).toBeGreaterThan(3);
  });
  it("every citation id resolves", () => {
    const ids = new Set(report.citations.map((c) => c.id));
    for (const s of report.sections) for (const st of s.statements) for (const c of st.citations) expect(ids.has(c)).toBe(true);
  });
  it("yearly analysis is calculated", () => {
    expect(yearly.bazi?.pillar).toBe("Bing Wu");
    expect(yearly.importantDates.length).toBeGreaterThan(2);
  });
});

describe("Share card (privacy-safe character card)", () => {
  const d = shareCardData(run);
  it("shows a character summary", () => {
    expect(d.archetype).toMatch(/^Sang /);
    expect(d.traits).toHaveLength(6);
    expect(d.keywords.length).toBeGreaterThan(2);
    expect(d.title).toBe("Gambaran Karakterku");
  });
  it("contains nothing that reveals the birth date, place or name", () => {
    const text = JSON.stringify(d);
    for (const leak of ["1998", "Nur", "Haryanto", "Bandung", "Sagit", "Pisces", "Libra", "Macan", "Tiger", "Sabtu", "Pahing", "Kumbha", "Life Path", "01:30"]) expect(text).not.toContain(leak);
  });
  it("uses only the first name when a nickname is opted in", () => {
    expect(shareCardData(run, "Nur Haryanto").title).toBe("Karakter Nur");
  });
  it.each(Object.keys(SHARE_FORMATS) as (keyof typeof SHARE_FORMATS)[])("renders a %s PNG of the right size", async (format) => {
    const res = renderShareCard(run, { format, siteUrl: "https://example.com" });
    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.subarray(1, 4).toString()).toBe("PNG");
    expect(buf.readUInt32BE(16)).toBe(SHARE_FORMATS[format].width);
    expect(buf.readUInt32BE(20)).toBe(SHARE_FORMATS[format].height);
    fs.mkdirSync("tests/.output", { recursive: true });
    fs.writeFileSync(`tests/.output/share-${format}.png`, buf);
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
    expect(validateDraft({ sections: [{ key: "career", statements: [{ text: "x", label: "CALCULATED", systems: [], citations: [] }] }] }, allowed).sections).toHaveLength(0);
  });
});

describe("Source evaluation", () => {
  it("classifies domains", () => {
    expect(assessSource("https://github.com/cosinekitty/astronomy", {}).category).toBe("B");
    expect(assessSource("https://www.reddit.com/r/astrology/x", {}).category).toBe("F");
    expect(assessSource("https://en.wikipedia.org/wiki/Bazi", {}).category).toBe("E");
  });
});
