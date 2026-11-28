import { describe, expect, it } from "vitest";
import { gregorianToJDN, jdnToGregorian, weekdayFromJDN } from "@/modules/core/math";
import { resolveBirthMoment } from "@/services/timezone";
import { chineseNewYear, dayPillarFromJDN, hourBranch, lunarDate, monthPillar, solarYear, yearPillar } from "@/modules/chinese-calendar";
import { mayan } from "@/modules/mayan-calendar";
import { PASARAN, SAPTAWARA, WUKU, pasaranIndex, wukuIndex } from "@/modules/primbon";

describe("Julian Day Number", () => {
  it("matches J2000 and round-trips", () => {
    expect(gregorianToJDN(2000, 1, 1)).toBe(2451545);
    expect(jdnToGregorian(2451545)).toEqual({ year: 2000, month: 1, day: 1 });
    expect(gregorianToJDN(2012, 12, 21)).toBe(2456283);
  });
  it("handles leap years", () => {
    expect(gregorianToJDN(2000, 3, 1) - gregorianToJDN(2000, 2, 28)).toBe(2); // 2000 is leap
    expect(gregorianToJDN(1900, 3, 1) - gregorianToJDN(1900, 2, 28)).toBe(1); // 1900 is not
    expect(gregorianToJDN(2024, 3, 1) - gregorianToJDN(2024, 2, 28)).toBe(2);
  });
  it("gives correct weekdays", () => {
    expect(weekdayFromJDN(gregorianToJDN(1945, 8, 17))).toBe(5); // Friday
    expect(weekdayFromJDN(gregorianToJDN(2024, 7, 14))).toBe(0); // Sunday
  });
});

describe("Historical time zones", () => {
  it("uses +07:00 for Jakarta in 1998", () => {
    const m = resolveBirthMoment("1998-11-28", "01:30", "Asia/Jakarta");
    expect(m.offsetMinutes).toBe(420);
    expect(m.utc.toISOString()).toBe("1998-11-27T18:30:00.000Z");
  });
  it("uses +07:30 for Jakarta in 1955 (historical offset)", () => {
    expect(resolveBirthMoment("1955-06-01", "12:00", "Asia/Jakarta").offsetMinutes).toBe(450);
  });
  it("applies DST in New York", () => {
    expect(resolveBirthMoment("2020-07-01", "12:00", "America/New_York").offsetMinutes).toBe(-240);
    expect(resolveBirthMoment("2020-01-01", "12:00", "America/New_York").offsetMinutes).toBe(-300);
  });
  it("flags non-existent DST-gap times", () => {
    const m = resolveBirthMoment("2021-03-14", "02:30", "America/New_York");
    expect(m.warnings.length).toBeGreaterThan(0);
  });
  it("rejects invalid zones", () => {
    expect(() => resolveBirthMoment("2000-01-01", "00:00", "Mars/Olympus")).toThrow();
  });
});

describe("Javanese weton anchors", () => {
  const weton = (y: number, m: number, d: number) => {
    const j = gregorianToJDN(y, m, d);
    return `${SAPTAWARA[weekdayFromJDN(j)]} ${PASARAN[pasaranIndex(j)]}`;
  };
  it("17 Aug 1945 = Jumat Legi", () => expect(weton(1945, 8, 17)).toBe("Jumat Legi"));
  it("14 Jul 2024 = Minggu Pahing, Wuku Sinta", () => {
    expect(weton(2024, 7, 14)).toBe("Minggu Pahing");
    expect(WUKU[wukuIndex(gregorianToJDN(2024, 7, 14))]).toBe("Sinta");
  });
  it("17 Jul 2024 = Rabu Kliwon (independent cross-check)", () => expect(weton(2024, 7, 17)).toBe("Rabu Kliwon"));
  it("wuku cycle repeats every 210 days", () => {
    const j = gregorianToJDN(2001, 5, 5);
    expect(wukuIndex(j)).toBe(wukuIndex(j + 210));
  });
});

describe("Maya calendar", () => {
  it("2012-12-21 = 13.0.0.0.0 4 Ajaw 3 K'ank'in (GMT 584283)", () => {
    const m = mayan(2456283, 584283);
    expect(m.longCount).toBe("13.0.0.0.0");
    expect(m.tzolkin).toMatchObject({ number: 4, sign: "Ajaw" });
    expect(m.haab).toEqual({ day: 3, month: "K'ank'in" });
  });
});

describe("Chinese calendar", () => {
  it("day pillar anchor 2000-01-01 = Wu Wu", () => expect(dayPillarFromJDN(2451545).name).toBe("Wu Wu"));
  it("1984 = Jia Zi year", () => expect(yearPillar(1984).name).toBe("Jia Zi"));
  it("Li Chun boundary decides the solar year", () => {
    // Li Chun 2024 ≈ 2024-02-04 08:27 UTC
    expect(solarYear(new Date("2024-02-04T06:00:00Z"), 2024).year).toBe(2023);
    expect(solarYear(new Date("2024-02-04T12:00:00Z"), 2024).year).toBe(2024);
  });
  it("Five Tigers month stems", () => {
    expect(monthPillar(0, 0).name).toBe("Bing Yin"); // Jia year
    expect(monthPillar(4, 9).name).toBe("Gui Hai"); // Wu year, Hai month
  });
  it("hour branches", () => {
    expect(hourBranch(23, 30)).toBe(0);
    expect(hourBranch(0, 59)).toBe(0);
    expect(hourBranch(1, 0)).toBe(1);
    expect(hourBranch(22, 59)).toBe(11);
  });
  it("Chinese New Year dates", () => {
    expect(chineseNewYear(2024)).toBe("2024-02-10");
    expect(chineseNewYear(2023)).toBe("2023-01-22");
    expect(chineseNewYear(1998)).toBe("1998-01-28");
    expect(chineseNewYear(1999)).toBe("1999-02-16");
    expect(chineseNewYear(2033)).toBe("2033-01-31");
  });
  it("leap months", () => {
    // 2023 has a leap 2nd month starting 2023-03-22
    expect(lunarDate(2023, 3, 22)).toMatchObject({ month: 2, leap: true, day: 1 });
    // 2020 has a leap 4th month starting 2020-05-23
    expect(lunarDate(2020, 5, 23)).toMatchObject({ month: 4, leap: true, day: 1 });
  });
  it("Mid-Autumn 2024 (8/15) = 2024-09-17", () => {
    expect(lunarDate(2024, 9, 17)).toMatchObject({ lunarYear: 2024, month: 8, day: 15, leap: false });
  });
});
