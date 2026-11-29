import { describe, expect, it } from "vitest";
import { calculateAll } from "@/modules/engine";
import { yearlyAnalysis } from "@/modules/yearly";
import { buildBaseReport } from "@/services/report/builder";
import { characterProfile } from "@/services/character";
import { shareCardData } from "@/services/share/items";
import { translator } from "@/i18n/core";
import { NUR_HARYANTO } from "../fixtures/profiles";

const id = calculateAll(NUR_HARYANTO, { targetYear: 2026 });
const en = calculateAll(NUR_HARYANTO, { targetYear: 2026, lang: "en" });

describe("Bilingual output (ID default, EN on request)", () => {
  it("display language never changes the calculation identity", () => {
    expect(en.inputHash).toBe(id.inputHash);
    expect(en.results.map((r) => r.status)).toEqual(id.results.map((r) => r.status));
  });

  it("localises system names and summaries", () => {
    const n = (r: typeof id, s: string) => r.results.find((x) => x.systemId === s)!;
    expect(n(id, "western").name).toBe("Astrologi Barat");
    expect(n(en, "western").name).toBe("Western Astrology");
    expect(n(id, "moon-phase").summary).toMatch(/terang/);
    expect(n(en, "moon-phase").summary).toMatch(/lit/);
    expect(en.completeness.items[0].field).toBe("Full legal name");
  });

  it("builds the character portrait in English with the same scores", () => {
    const a = characterProfile(id);
    const b = characterProfile(en);
    expect(b.scores.map((s) => s.score)).toEqual(a.scores.map((s) => s.score));
    expect(a.archetype).toMatch(/^Sang /);
    expect(b.archetype).toMatch(/^The /);
    expect(b.summary).toMatch(/Across the \d+ systems calculated/);
  });

  it("builds an English report with English section titles and disclaimer", () => {
    const r = buildBaseReport({ input: NUR_HARYANTO, run: en, yearly: yearlyAnalysis(NUR_HARYANTO, 2026, { lang: "en" }), language: "en" });
    expect(r.language).toBe("en");
    expect(r.sections[0].title).toBe("Conclusion & Character Portrait");
    expect(r.title).toMatch(/^Birth Intelligence Report/);
    expect(r.disclaimer).toMatch(/not scientific findings/);
    const text = r.sections.flatMap((s) => s.statements.map((x) => x.text)).join(" ");
    expect(text).not.toMatch(/\b(Kata kunci umum|Unsur BaZi paling banyak|Ruang bertumbuh)\b/);
  });

  it("English share card stays privacy-safe", () => {
    const d = shareCardData(en, "Nur Haryanto");
    expect(d.title).toBe("Nur's Character");
    const json = JSON.stringify(d);
    for (const leak of ["1998", "28", "Sagittarius", "Tiger", "Rabu", "Haryanto", "Bandung"]) expect(json).not.toContain(leak);
  });

  it("translator picks the right language", () => {
    expect(translator("id")("Masuk", "Log in")).toBe("Masuk");
    expect(translator("en")("Masuk", "Log in")).toBe("Log in");
  });
});
