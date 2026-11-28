import { DateTime, IANAZone } from "luxon";
import { dateToJD, gregorianToJDN } from "@/modules/core/math";

export interface ResolvedBirthMoment {
  utc: Date;
  jdUT: number;
  offsetMinutes: number;
  jdn: number;
  local: { year: number; month: number; day: number; hour: number; minute: number };
  hasTime: boolean;
  warnings: string[];
}

export const isValidZone = (zone: string): boolean => IANAZone.isValidZone(zone);

/**
 * Converts a local civil birth date/time into a UTC instant using the IANA
 * time zone database bundled with the runtime (ICU). The database contains
 * historical offsets, e.g. Asia/Jakarta was UTC+07:30 between 1950 and 1964.
 *
 * Unknown time -> local noon is used ONLY as a date anchor; systems that need
 * an exact time are disabled by the engine.
 */
export function resolveBirthMoment(date: string, time: string | null, zone: string): ResolvedBirthMoment {
  const warnings: string[] = [];
  if (!isValidZone(zone)) throw new Error(`Unknown IANA time zone: ${zone}`);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error("Date must be YYYY-MM-DD");
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let hour = 12;
  let minute = 0;
  const hasTime = !!time;
  if (time) {
    const t = /^(\d{2}):(\d{2})$/.exec(time);
    if (!t) throw new Error("Time must be HH:mm");
    hour = Number(t[1]);
    minute = Number(t[2]);
    if (hour > 23 || minute > 59) throw new Error("Invalid time");
  }
  const dt = DateTime.fromObject({ year, month, day, hour, minute }, { zone });
  if (!dt.isValid) throw new Error(`Invalid local date/time: ${dt.invalidExplanation ?? ""}`);
  if (dt.hour !== hour || dt.minute !== minute) {
    warnings.push(
      `The local time ${time} does not exist in ${zone} on ${date} (daylight-saving gap); luxon shifted it to ${dt.toFormat("HH:mm")}.`,
    );
  }
  // Ambiguous (repeated) hour detection
  const before = DateTime.fromMillis(dt.toMillis() - 3600000, { zone });
  const after = DateTime.fromMillis(dt.toMillis() + 3600000, { zone });
  if (after.offset < before.offset) {
    warnings.push(
      "This local time falls next to a backward clock change and may be ambiguous (repeated hour); luxon used the earlier offset.",
    );
  }
  const utc = dt.toUTC().toJSDate();
  return {
    utc,
    jdUT: dateToJD(utc),
    offsetMinutes: dt.offset,
    jdn: gregorianToJDN(year, month, day),
    local: { year, month, day, hour, minute },
    hasTime,
    warnings,
  };
}

export function formatOffset(minutes: number): string {
  const sign = minutes >= 0 ? "+" : "-";
  const a = Math.abs(minutes);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

/** Local civil date (Y-M-D) of a UTC instant in a fixed offset (minutes). */
export function civilDayNumber(utc: Date, offsetMinutes: number): number {
  return Math.floor((utc.getTime() + offsetMinutes * 60000) / 86400000);
}
