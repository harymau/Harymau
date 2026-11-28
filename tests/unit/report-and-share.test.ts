import { describe, expect, it } from "vitest";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport } from "@/services/report/builder";
import { validateDraft } from "@/services/ai/schema";
import { assessSource } from "@/services/research/evaluate";
import { cardItems, SHARE_FORMATS } from "@/services/share/items";
import { renderShareCard } from "@/services/share/card";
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
  it("every citation id resolves", () => {
    const ids = new Set(report.citations.map((c) => c.id));
    for (const s of report.sections) for (const st of s.statements) for (const c of st.citations) expect(ids.has(c)).toBe(true);
  });
  it("yearly analysis is calculated", () => {
    expect(yearly.bazi?.pillar).toBe("Bing Wu");
    expect(yearly.importantDates.length).toBeGreaterThan(2);
  });
});

describe("Share card", () => {
  it("uses calculated values only, in Latin script", () => {
    const items = cardItems(run);
    expect(items.find((i) => i.systemId === "western")?.value).toBe("Sun Sagittarius");
    expect(items.find((i) => i.systemId === "bazi")?.sub).toBe("Wu Yin · Gui Hai · Ji Mao · Yi Chou");
    expect(items.find((i) => i.systemId === "primbon")?.value).toBe("Sabtu Pahing");
    expect(items.every((i) => !/[一-鿿]/.test(i.value + (i.sub ?? "")))).toBe(true);
  });
  it("never includes birth data unless requested", () => {
    expect(JSON.stringify(cardItems(run))).not.toContain("1998");
  });
  it.each(Object.keys(SHARE_FORMATS) as (keyof typeof SHARE_FORMATS)[])("renders a %s PNG of the right size", async (format) => {
    const res = renderShareCard(run, { format, name: "Nur", siteUrl: "https://example.com" });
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
