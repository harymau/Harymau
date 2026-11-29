/**
 * Core contracts shared by every calculation system.
 *
 * Rule: calculation modules are pure, deterministic functions of a
 * `CalcContext`. They never call an LLM and never fabricate outputs: when a
 * value cannot be computed, the module reports a status instead.
 */

export type SystemStatus =
  | "available"
  | "partial"
  | "requires_data"
  | "research_required"
  | "not_supported";

export type StatementLabel =
  | "CALCULATED"
  | "TRADITIONAL"
  | "SYNTHESIS"
  | "SPECULATIVE"
  | "UNVERIFIED";

export type TimeAccuracy = "exact" | "estimated" | "unknown";
export type Sex = "male" | "female";

export interface BirthInput {
  fullName: string;
  preferredName?: string | null;
  alternativeNames?: string[];
  /** Local civil date, YYYY-MM-DD */
  date: string;
  /** Local civil clock time, HH:mm (24h). Null when unknown. */
  time: string | null;
  timeAccuracy: TimeAccuracy;
  /** IANA time zone in force at the birthplace, e.g. "Asia/Jakarta" */
  timezone: string;
  latitude: number | null;
  longitude: number | null;
  /** Only used by methods whose traditional formula depends on it. */
  sex: Sex | null;
  arabicName?: string | null;
  hebrewName?: string | null;
}

export interface CalcOptions {
  houseSystem: "placidus" | "whole_sign";
  baziDayBoundary: "midnight" | "zi23";
  baziSolarTime: "clock" | "true_solar";
  numerologyY: "consonant" | "vowel";
  mayanCorrelation: number; // GMT 584283 by default
  /** Reference year for annual cycles (Personal Year, annual pillar, ...) */
  targetYear: number;
  /** Display language for summaries/warnings. Not part of the calculation hash. */
  lang?: "id" | "en";
}

export const DEFAULT_OPTIONS: CalcOptions = {
  houseSystem: "placidus",
  baziDayBoundary: "midnight",
  baziSolarTime: "clock",
  numerologyY: "consonant",
  mayanCorrelation: 584283,
  targetYear: new Date().getUTCFullYear(),
};

export interface CalcContext {
  input: BirthInput;
  options: CalcOptions;
  /** Birth instant in UTC (local noon when time is unknown). */
  utc: Date;
  /** Julian Day (UT) of `utc`. */
  jdUT: number;
  /** Local civil date parts */
  local: { year: number; month: number; day: number; hour: number; minute: number };
  /** UTC offset in minutes at the birth instant (historical tz data). */
  offsetMinutes: number;
  /** Chronological Julian Day Number of the local civil date. */
  jdn: number;
  hasTime: boolean;
  hasLocation: boolean;
}

export interface MethodReference {
  title: string;
  url?: string;
  note?: string;
  /** "documented" = we have a stable public reference; "pending" = needs research verification. */
  verification: "documented" | "pending";
}

export interface Methodology {
  summary: string;
  conventions: string[];
  formula: string[];
  references: MethodReference[];
  limitations: string[];
}

export interface Requirements {
  time: boolean;
  location: boolean;
  sex: boolean;
}

export interface SystemOutput<D = unknown> {
  status: SystemStatus;
  data: D | null;
  /** One-line human readable summary used for cross-system tables and sensitivity checks. */
  summary: string;
  /** Machine readable highlights (key -> value) */
  highlights: Record<string, string | number>;
  warnings: string[];
  /** Step-by-step arithmetic shown to the user where meaningful. */
  arithmetic?: string[];
  /** Fields that are disabled because inputs are missing. */
  missing?: string[];
}

export interface SystemDefinition<D = unknown> {
  id: string;
  name: string;
  family: string;
  /** English display name/family (name/family are Indonesian). */
  en?: { name: string; family: string };
  version: string;
  requires: Requirements;
  /** Optional data that enrich (but are not needed for) a result. */
  optional?: Partial<Requirements>;
  methodology: Methodology;
  calculate(ctx: CalcContext): SystemOutput<D>;
}

export interface SystemResult<D = unknown> extends SystemOutput<D> {
  systemId: string;
  name: string;
  family: string;
  version: string;
  /** True when an estimated birth time shifts this result within ±60 minutes. */
  timeSensitive?: boolean;
}

export interface CalculationRun {
  engineVersion: string;
  inputHash: string;
  createdAt: string;
  context: Omit<CalcContext, "input" | "options"> & { utcISO: string };
  options: CalcOptions;
  results: SystemResult[];
  completeness: CompletenessReport;
}

export interface CompletenessReport {
  score: number; // 0..100
  items: { field: string; present: boolean; weight: number; why: string }[];
  disclaimer: string;
}
