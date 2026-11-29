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
export const FUTURE_SYSTEMS: { id: string; name: string; family: string; status: SystemStatus; reason: string; en: { name: string; family: string; reason: string } }[] = [
  { id: "celtic-tree", name: "Astrologi Pohon Kelt", family: "Modern", status: "research_required", reason: "Rentang tanggal yang populer adalah konstruksi abad ke-20 (Robert Graves); dasar historisnya perlu didokumentasikan dulu.", en: { name: "Celtic Tree Astrology", family: "Modern", reason: "Widely published date ranges are a 20th-century construction (Robert Graves); historical basis must be documented before inclusion." } },
  { id: "egyptian", name: "Astrologi Mesir", family: "Modern", status: "research_required", reason: "Tabel 'zodiak Mesir' yang populer tidak punya sumber kuno yang bisa ditelusuri.", en: { name: "Egyptian Astrology", family: "Modern", reason: "Popular 'Egyptian zodiac' tables lack a traceable ancient source." } },
  { id: "tibetan", name: "Astrologi Tibet (Kalachakra)", family: "Tibet", status: "research_required", reason: "Membutuhkan implementasi kalender Phugpa.", en: { name: "Tibetan Astrology (Kalachakra)", family: "Tibetan", reason: "Requires the Phugpa calendar implementation." } },
  { id: "javanese-lunar", name: "Kalender Jawa Sultan Agung", family: "Kalender Jawa", status: "research_required", reason: "Siklus tahun/bulan/windu (konvensi Aboge vs Asapon) belum diimplementasikan.", en: { name: "Javanese Lunar Calendar (Sultan Agung)", family: "Javanese Calendar", reason: "Year/month/Windu cycle (Aboge vs Asapon conventions) not yet implemented." } },
  { id: "birthstone", name: "Batu & Bunga Kelahiran", family: "Tradisi rakyat", status: "not_supported", reason: "Daftarnya berbeda per negara dan asosiasi dagang; tidak ada sumber kanonik tunggal.", en: { name: "Birthstones & Birth Flowers", family: "Folk Tradition", reason: "Lists differ by country and trade association; no single canonical source." } },
];

export const getSystem = (id: string) => SYSTEMS.find((s) => s.id === id);

/** Localised system name/family for UI lists. */
export const sysName = (s: { name: string; en?: { name: string } }, lang: "id" | "en") => (lang === "en" && s.en ? s.en.name : s.name);
export const sysFamily = (s: { family: string; en?: { family: string } }, lang: "id" | "en") => (lang === "en" && s.en ? s.en.family : s.family);
export const futureReason = (s: { reason: string; en: { reason: string } }, lang: "id" | "en") => (lang === "en" ? s.en.reason : s.reason);
