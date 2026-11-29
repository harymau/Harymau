/**
 * Kata kunci ringkas yang dipakai ketika penyedia AI tidak dikonfigurasi.
 * Ini kata kunci yang umum dipublikasikan; sampai mesin riset menautkan sumber
 * terverifikasi, pernyataan berbasis glosarium diberi label BELUM TERVERIFIKASI.
 */
export const SIGN_KEYWORDS: Record<string, string> = {
  Aries: "inisiatif, keterusterangan, keberanian",
  Taurus: "keteguhan, kenikmatan indrawi, ketekunan",
  Gemini: "rasa ingin tahu, komunikasi, keluwesan",
  Cancer: "kepedulian, rasa memiliki, ingatan emosional",
  Leo: "ekspresi diri, kehangatan, kepemimpinan",
  Virgo: "analisis, pelayanan, keterampilan",
  Libra: "keseimbangan, kemitraan, estetika",
  Scorpio: "intensitas, kedalaman, transformasi",
  Sagittarius: "penjelajahan, pencarian makna, kejujuran",
  Capricorn: "struktur, ambisi, tanggung jawab",
  Aquarius: "kemandirian, gagasan, komunitas",
  Pisces: "imajinasi, empati, kepekaan",
};

export const ELEMENT_KEYWORDS: Record<string, string> = {
  Wood: "pertumbuhan, perencanaan, kebajikan",
  Fire: "keterlihatan, antusiasme, kesopanan",
  Earth: "stabilitas, keandalan, sifat mengasuh",
  Metal: "ketegasan, disiplin, keadilan",
  Water: "kemampuan beradaptasi, wawasan, kebijaksanaan",
};

export const LIFE_PATH_KEYWORDS: Record<number, string> = {
  1: "kemandirian, inisiatif",
  2: "kerja sama, kepekaan",
  3: "ekspresi, kreativitas, komunikasi",
  4: "struktur, ketekunan",
  5: "kebebasan, perubahan, pengalaman",
  6: "tanggung jawab, kepedulian, harmoni",
  7: "analisis, introspeksi",
  8: "otoritas, penguasaan materi",
  9: "welas asih, penyelesaian",
  11: "intuisi, inspirasi (angka master)",
  22: "membangun dalam skala besar (angka master)",
  33: "mengajar, melayani (angka master)",
};

export const TEN_GOD_THEME: Record<string, string> = {
  Friend: "rekan sebaya dan kemandirian",
  "Rob Wealth": "persaingan dan sumber daya bersama",
  "Eating God": "kreativitas dan kenikmatan",
  "Hurting Officer": "ekspresi yang tidak konvensional",
  "Indirect Wealth": "sumber daya yang oportunistik",
  "Direct Wealth": "sumber daya yang diperoleh dengan stabil",
  "Seven Killings": "tekanan dan tantangan",
  "Direct Officer": "aturan, status, tanggung jawab",
  "Indirect Resource": "pembelajaran tidak konvensional",
  "Direct Resource": "dukungan, pembelajaran, perlindungan",
};

/* English glossary */
export const SIGN_KEYWORDS_EN: Record<string, string> = {
  Aries: "initiative, directness, courage",
  Taurus: "steadiness, sensuality, persistence",
  Gemini: "curiosity, communication, versatility",
  Cancer: "care, belonging, emotional memory",
  Leo: "self-expression, warmth, leadership",
  Virgo: "analysis, service, craft",
  Libra: "balance, partnership, aesthetics",
  Scorpio: "intensity, depth, transformation",
  Sagittarius: "exploration, meaning, candour",
  Capricorn: "structure, ambition, responsibility",
  Aquarius: "independence, ideas, community",
  Pisces: "imagination, empathy, permeability",
};

export const ELEMENT_KEYWORDS_EN: Record<string, string> = {
  Wood: "growth, planning, benevolence",
  Fire: "visibility, enthusiasm, propriety",
  Earth: "stability, reliability, nurturing",
  Metal: "definition, discipline, righteousness",
  Water: "adaptability, insight, wisdom",
};

export const LIFE_PATH_KEYWORDS_EN: Record<number, string> = {
  1: "independence, initiative",
  2: "cooperation, sensitivity",
  3: "expression, creativity, communication",
  4: "structure, diligence",
  5: "freedom, change, experience",
  6: "responsibility, care, harmony",
  7: "analysis, introspection",
  8: "authority, material mastery",
  9: "compassion, completion",
  11: "intuition, inspiration (master number)",
  22: "large-scale building (master number)",
  33: "teaching, service (master number)",
};

export const TEN_GOD_THEME_EN: Record<string, string> = {
  Friend: "peers and self-reliance",
  "Rob Wealth": "competition and shared resources",
  "Eating God": "creativity and enjoyment",
  "Hurting Officer": "unconventional expression",
  "Indirect Wealth": "opportunistic resources",
  "Direct Wealth": "steady earned resources",
  "Seven Killings": "pressure and challenge",
  "Direct Officer": "rules, status, responsibility",
  "Indirect Resource": "unconventional learning",
  "Direct Resource": "support, learning, protection",
};

export const glossary = (lang: "id" | "en") =>
  lang === "en"
    ? { SIGN: SIGN_KEYWORDS_EN, ELEMENT: ELEMENT_KEYWORDS_EN, LIFE_PATH: LIFE_PATH_KEYWORDS_EN, TEN_GOD: TEN_GOD_THEME_EN }
    : { SIGN: SIGN_KEYWORDS, ELEMENT: ELEMENT_KEYWORDS, LIFE_PATH: LIFE_PATH_KEYWORDS, TEN_GOD: TEN_GOD_THEME };
