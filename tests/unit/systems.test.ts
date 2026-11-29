import { describe, expect, it } from "vitest";
import { calculateAll } from "@/modules/engine";
import { NUR_HARYANTO } from "../fixtures/profiles";
import { eclipticLongitude } from "@/services/astronomy/ephemeris";
import { ascendant, midheaven, placidusCusps } from "@/modules/astrology-western/houses";
import { norm360 } from "@/modules/core/math";
import { lahiriAyanamsa } from "@/modules/jyotish";
import { kuaNumber } from "@/modules/feng-shui-kua";
import { yearStar } from "@/modules/nine-star-ki";
import { lifePath, reduce, nameNumber, PYTHAGOREAN, CHALDEAN } from "@/modules/numerology";
import { birthCards } from "@/modules/tarot";
import { GATE_ORDER, CENTERS, CHANNELS, gateLine, analyseBodygraph } from "@/modules/human-design";
import { ziWeiPosition } from "@/modules/zi-wei-dou-shu";
import { tenGod } from "@/modules/bazi";
import { scriptValue, ABJAD, GEMATRIA } from "@/modules/name-analysis";

const close = (a: number, b: number, tol: number) => expect(Math.abs(norm360(a - b + 180) - 180)).toBeLessThan(tol);

describe("Ephemeris golden values (Meeus, Astronomical Algorithms)", () => {
  it("Sun 1992-10-13 0h TD: λ = 199.90988° (ex. 25.a)", () => close(eclipticLongitude("Sun", new Date("1992-10-12T23:59:01Z")), 199.90988, 0.01));
  it("Moon 1992-04-12 0h TD: λ = 133.16727° (ex. 47.a)", () => close(eclipticLongitude("Moon", new Date("1992-04-11T23:59:01Z")), 133.16727, 0.01));
  it("Venus 1992-12-20 0h TD: λ = 313.08102° (ex. 33.a)", () => close(eclipticLongitude("Venus", new Date("1992-12-19T23:59:01Z")), 313.08102, 0.01));
});

describe("House geometry", () => {
  it("equator, RAMC 0 → MC 0°, ASC 90°", () => {
    close(midheaven(0, 23.44), 0, 1e-9);
    close(ascendant(0, 23.44, 0), 90, 1e-9);
  });
  it("Placidus cusps start at ASC, include MC and increase monotonically", () => {
    const eps = 23.44;
    for (const lat of [-35, -7, 0, 20, 51.5]) {
      for (const ramc of [0, 45, 133, 270]) {
        const c = placidusCusps(ramc, eps, lat)!;
        close(c[0], ascendant(ramc, eps, lat), 1e-6);
        close(c[9], midheaven(ramc, eps), 1e-6);
        let total = 0;
        for (let i = 0; i < 12; i++) total += norm360(c[(i + 1) % 12] - c[i]);
        expect(Math.round(total)).toBe(360);
      }
    }
  });
  it("Placidus undefined above polar circle", () => expect(placidusCusps(10, 23.44, 70)).toBeNull());
});

describe("Lahiri ayanamsa", () => {
  it("≈ 23.85–23.87° at J2000", () => {
    const a = lahiriAyanamsa(new Date("2000-01-01T12:00:00Z")).mean;
    expect(a).toBeGreaterThan(23.85);
    expect(a).toBeLessThan(23.87);
  });
});

describe("Feng Shui Kua & Nine Star Ki", () => {
  it.each([
    [1998, "male", 2], [1998, "female", 4], [2000, "male", 9], [2000, "female", 6],
    [1990, "male", 1], [1986, "male", 5 /* raw */],
  ])("%i %s", (y, s, k) => {
    const r = kuaNumber(y as number, s as "male" | "female");
    if (k === 5) { expect(r.raw).toBe(5); expect(r.kua).toBe(2); } else expect(r.kua).toBe(k);
  });
  it("Nine Star Ki keeps 5 (differs from Kua)", () => {
    expect(yearStar(1986)).toBe(5);
    expect(yearStar(1998)).toBe(2);
    expect(yearStar(2026)).toBe(1);
  });
});

describe("Numerology", () => {
  it("keeps master numbers in core numbers only", () => {
    expect(reduce(29)).toBe(11);
    expect(reduce(29, false)).toBe(2);
    expect(reduce(1998)).toBe(9);
  });
  it("Life Path 1998-11-28 = 3", () => expect(lifePath(1998, 11, 28).value).toBe(3));
  it("letter tables", () => {
    expect(nameNumber("Nur Haryanto", PYTHAGOREAN).total).toBe(56);
    expect(nameNumber("ABC", CHALDEAN).total).toBe(6);
    expect(nameNumber("Rénée", PYTHAGOREAN).letters.join("")).toBe("RENEE");
  });
});

describe("Tarot birth cards", () => {
  it("1998-11-28 → 12 Hanged Man / 3 Empress", () => {
    expect(birthCards(1998, 11, 28).cards.map((c) => c.number)).toEqual([12, 3]);
  });
  it("19 → 10 → 1 triple", () => {
    // 1 + 1 + 1997 = 1999 → 28 → 10 → 1
    expect(birthCards(1997, 1, 1).cards.map((c) => c.number)).toEqual([10, 1]);
  });
});

describe("Human Design tables", () => {
  it("gate order is a permutation of 1..64", () => expect([...GATE_ORDER].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1)));
  it("centers cover all 64 gates exactly once", () => expect(Object.values(CENTERS).flat().sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1)));
  it("36 channels", () => expect(CHANNELS.length).toBe(36));
  it("Gate 41 begins at 302°, Gate 25 at 358.25°", () => {
    expect(gateLine(302.001)).toEqual({ gate: 41, line: 1 });
    expect(gateLine(358.26).gate).toBe(25);
  });
  it("Reflector when nothing defined; Generator with Sacral only", () => {
    expect(analyseBodygraph(new Set([1])).type).toBe("Reflector");
    expect(analyseBodygraph(new Set([5, 15])).type).toBe("Generator");
    expect(analyseBodygraph(new Set([34, 20])).type).toBe("Manifesting Generator");
    expect(analyseBodygraph(new Set([21, 45])).type).toBe("Manifestor");
  });
});

describe("Zi Wei placement", () => {
  it("classic table spot checks", () => {
    expect(ziWeiPosition(2, 1)).toBe(1); // Water 2, day 1 → Chou
    expect(ziWeiPosition(2, 2)).toBe(2); // → Yin
    expect(ziWeiPosition(6, 1)).toBe(9); // Fire 6, day 1 → You
    expect(ziWeiPosition(3, 1)).toBe(4); // Wood 3, day 1 → Chen
  });
});

describe("BaZi ten gods", () => {
  it("Ji day master", () => {
    expect(tenGod(5, 4)).toContain("Rob Wealth");
    expect(tenGod(5, 9)).toContain("Indirect Wealth");
    expect(tenGod(5, 1)).toContain("Seven Killings");
    expect(tenGod(5, 2)).toContain("Direct Resource");
  });
});

describe("Name analysis", () => {
  it("Abjad محمد = 92", () => expect(scriptValue("محمد", ABJAD).total).toBe(92));
  it("Gematria שלום = 376", () => expect(scriptValue("שלום", GEMATRIA).total).toBe(376));
});

describe("Regression fixture — Nur Haryanto (development only)", () => {
  const run = calculateAll(NUR_HARYANTO, { targetYear: 2026 });
  const r = (id: string) => run.results.find((x) => x.systemId === id)!;
  it("converts to UTC correctly", () => expect(run.context.utcISO).toBe("1998-11-27T18:30:00.000Z"));
  it("BaZi pillars", () => expect(r("bazi").summary).toBe("戊寅 癸亥 己卯 乙丑 — Day Master Ji Tanah"));
  it("Western big three", () => expect(r("western").summary).toBe("Matahari Sagitarius, Bulan Pisces, Ascendant Libra"));
  it("Weton", () => expect(r("primbon").summary).toBe("Sabtu Pahing, neptu 18, wuku Langkir"));
  it("Kua", () => expect(r("kua").highlights.Kua).toBe(2));
  it("Chinese zodiac", () => expect(r("chinese-zodiac").summary).toBe("Macan Tanah (戊寅)"));
  it("Zi Wei life palace", () => expect(r("zi-wei").summary).toContain("Istana Hidup Xu"));
  it("Numerology", () => expect(r("numerology").summary).toBe("Life Path 3, Expression 11"));
  it("is deterministic", () => {
    const again = calculateAll(NUR_HARYANTO, { targetYear: 2026 });
    expect(again.inputHash).toBe(run.inputHash);
    expect(JSON.stringify(again.results)).toBe(JSON.stringify(run.results));
  });
});

describe("Missing data rules", () => {
  it("unknown time disables time-dependent systems", () => {
    const run = calculateAll({ ...NUR_HARYANTO, time: null, timeAccuracy: "unknown" });
    const s = (id: string) => run.results.find((x) => x.systemId === id)!;
    expect(s("zi-wei").status).toBe("requires_data");
    expect(s("human-design").status).toBe("requires_data");
    expect(s("western").status).toBe("partial");
    expect((s("western").data as { angles: unknown }).angles).toBeNull();
  });
  it("sex is never inferred", () => {
    const run = calculateAll({ ...NUR_HARYANTO, sex: null });
    expect(run.results.find((x) => x.systemId === "kua")!.status).toBe("requires_data");
  });
  it("estimated time flags sensitive systems", () => {
    const run = calculateAll({ ...NUR_HARYANTO, timeAccuracy: "estimated" });
    expect(run.results.some((x) => x.timeSensitive)).toBe(true);
  });
  it("completeness score explains itself", () => {
    const c = calculateAll(NUR_HARYANTO).completeness;
    expect(c.score).toBe(100);
    expect(c.disclaimer).toMatch(/bukan ukuran akurasi/);
  });
});
