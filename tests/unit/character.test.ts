import { describe, expect, it } from "vitest";
import { calculateAll } from "@/modules/engine";
import { characterProfile } from "@/services/character";
import { NUR_HARYANTO } from "../fixtures/profiles";

describe("Gambaran karakter", () => {
  const c = characterProfile(calculateAll(NUR_HARYANTO, { targetYear: 2026 }));
  it("is deterministic and complete", () => {
    expect(characterProfile(calculateAll(NUR_HARYANTO, { targetYear: 2026 }))).toEqual(c);
    expect(c.scores).toHaveLength(6);
    expect(c.scores[0].score).toBe(100);
    expect(c.archetype).toMatch(/^Sang .+ yang .+$/);
    expect(c.summary.length).toBeGreaterThan(150);
    expect(c.sufficient).toBe(true);
  });
  it("records every contribution for traceability", () => {
    expect(c.contributions.some((x) => x.systemId === "bazi")).toBe(true);
    expect(c.contributions.some((x) => x.factor.startsWith("Life Path"))).toBe(true);
  });
  it("contains no birth data", () => {
    const text = JSON.stringify({ a: c.archetype, t: c.tagline, k: c.keywords, s: c.summary });
    expect(text).not.toMatch(/1998|Nur|Haryanto|Bandung|01:30/);
  });
  it("works with minimal data (unknown time, no sex)", () => {
    const m = characterProfile(calculateAll({ ...NUR_HARYANTO, time: null, timeAccuracy: "unknown", sex: null, latitude: null, longitude: null }));
    expect(m.archetype).toMatch(/^Sang /);
  });
});
