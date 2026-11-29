import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { mod } from "@/modules/core/math";

export const TZOLKIN_NAMES = ["Imix", "Ik'", "Ak'b'al", "K'an", "Chikchan", "Kimi", "Manik'", "Lamat", "Muluk", "Ok", "Chuwen", "Eb'", "B'en", "Ix", "Men", "K'ib'", "Kab'an", "Etz'nab'", "Kawak", "Ajaw"];
export const HAAB_MONTHS = ["Pop", "Wo'", "Sip", "Sotz'", "Sek", "Xul", "Yaxk'in", "Mol", "Ch'en", "Yax", "Sak'", "Keh", "Mak", "K'ank'in", "Muwan", "Pax", "K'ayab", "Kumk'u", "Wayeb'"];

export function mayan(jdn: number, correlation: number) {
  const days = jdn - correlation;
  const baktun = Math.floor(days / 144000);
  let r = mod(days, 144000);
  const katun = Math.floor(r / 7200); r %= 7200;
  const tun = Math.floor(r / 360); r %= 360;
  const winal = Math.floor(r / 20);
  const kin = r % 20;
  const number = mod(days + 3, 13) + 1;
  const sign = mod(days + 19, 20);
  const haab = mod(days + 348, 365);
  return {
    days,
    longCount: `${baktun}.${katun}.${tun}.${winal}.${kin}`,
    tzolkin: { number, sign: TZOLKIN_NAMES[sign], signIndex: sign },
    haab: { day: haab % 20, month: HAAB_MONTHS[Math.floor(haab / 20)] },
  };
}

export type MayanData = ReturnType<typeof mayan> & { correlation: number };

export const mayanCalendar: SystemDefinition<MayanData> = {
  id: "mayan",
  name: "Kalender Maya",
  family: "Kalender Mesoamerika",
  en: { name: "Maya Calendar", family: "Mesoamerican Calendar" },
  version: "1.0.0",
  requires: { time: false, location: false, sex: false },
  methodology: {
    summary: "Long Count, Tzolk'in and Haab' from the Julian Day Number with a configurable correlation constant.",
    conventions: ["Default GMT correlation 584283 (alternatives: 584285 'astronomical'); configurable.", "Civil birth date is used (Maya day boundary conventions are not modelled)."],
    formula: ["days = JDN − correlation", "Tzolk'in number = ((days + 3) mod 13) + 1; sign = (days + 19) mod 20", "Haab' = (days + 348) mod 365"],
    references: [{ title: "Validation: 2012-12-21 = 13.0.0.0.0 4 Ajaw 3 K'ank'in (GMT 584283)", verification: "documented" }],
    limitations: ["Modern 'Dreamspell' day-signs are a different, non-traditional count and are not used."],
  },
  calculate(ctx: CalcContext) {
    const m = mayan(ctx.jdn, ctx.options.mayanCorrelation);
    return {
      status: "available",
      data: { ...m, correlation: ctx.options.mayanCorrelation },
      summary: `${m.tzolkin.number} ${m.tzolkin.sign}, ${m.haab.day} ${m.haab.month}`,
      highlights: { "Long Count": m.longCount, "Tzolk'in": `${m.tzolkin.number} ${m.tzolkin.sign}`, "Haab'": `${m.haab.day} ${m.haab.month}`, [ctx.options.lang === "en" ? "Correlation" : "Korelasi"]: ctx.options.mayanCorrelation },
      warnings: [],
      arithmetic: [`days = JDN ${ctx.jdn} − ${ctx.options.mayanCorrelation} = ${m.days}`],
    };
  },
};
