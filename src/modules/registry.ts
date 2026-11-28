import type { SystemDefinition, SystemStatus } from "./core/types";
import { westernAstrology } from "./astrology-western";
import { jyotish } from "./jyotish";
import { bazi } from "./bazi";
import { chineseZodiac } from "./chinese-calendar/zodiac-system";
import { ziWeiDouShu } from "./zi-wei-dou-shu";
import { fengShuiKua } from "./feng-shui-kua";
import { nineStarKi } from "./nine-star-ki";
import { humanDesign } from "./human-design";
import { numerology } from "./numerology";
import { nameAnalysis } from "./name-analysis";
import { primbon } from "./primbon";
import { mayanCalendar } from "./mayan-calendar";
import { tarot } from "./tarot";
import { moonPhase } from "./moon-phase";

/**
 * Modular system registry. Adding a system = writing a module that
 * implements `SystemDefinition` and appending it here.
 */
export const SYSTEMS: SystemDefinition[] = [
  westernAstrology,
  jyotish,
  bazi,
  chineseZodiac,
  ziWeiDouShu,
  fengShuiKua,
  nineStarKi,
  humanDesign,
  numerology,
  nameAnalysis,
  primbon,
  mayanCalendar,
  tarot,
  moonPhase,
] as SystemDefinition[];

/** Systems that are catalogued but intentionally not calculated yet. */
export const FUTURE_SYSTEMS: { id: string; name: string; family: string; status: SystemStatus; reason: string }[] = [
  { id: "celtic-tree", name: "Celtic Tree Astrology", family: "Modern", status: "research_required", reason: "Widely published date ranges are a 20th-century construction (Robert Graves); historical basis must be documented before inclusion." },
  { id: "egyptian", name: "Egyptian Astrology", family: "Modern", status: "research_required", reason: "Popular 'Egyptian zodiac' tables lack a traceable ancient source." },
  { id: "tibetan", name: "Tibetan Astrology (Kalachakra)", family: "Tibetan", status: "research_required", reason: "Requires the Phugpa calendar implementation." },
  { id: "javanese-lunar", name: "Javanese Lunar Calendar (Sultan Agung)", family: "Javanese Calendar", status: "research_required", reason: "Year/month/Windu cycle (Aboge vs Asapon conventions) not yet implemented." },
  { id: "birthstone", name: "Birthstones & Birth Flowers", family: "Folk Tradition", status: "not_supported", reason: "Lists differ by country and trade association; no single canonical source." },
];

export const getSystem = (id: string) => SYSTEMS.find((s) => s.id === id);
