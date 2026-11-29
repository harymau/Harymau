/**
 * Character portrait (Gambaran Karakter) — a transparent, rule-based synthesis of calculated results.
 *
 * Each calculated factor (sun/moon/rising element and modality, BaZi Day
 * Master, Life Path, Human Design type, sidereal Moon) adds points to six
 * trait dimensions using commonly published keywords of each tradition.
 * Every contribution is recorded so the user can see exactly where a trait
 * came from. This is symbolic synthesis (label SYNTHESIS), not a
 * psychological assessment. Available in Indonesian and English.
 */
import type { CalculationRun, SystemResult } from "@/modules/core/types";
import type { WesternData } from "@/modules/astrology-western";
import type { BaziData } from "@/modules/bazi";
import type { JyotishData } from "@/modules/jyotish";
import type { NumerologyData } from "@/modules/numerology";
import type { HumanDesignData } from "@/modules/human-design";
import { SIGNS } from "@/modules/core/zodiac";
import { sId, eId } from "@/modules/core/i18n";

type Lang = "id" | "en";
export type TraitKey = "inisiatif" | "ekspresi" | "struktur" | "empati" | "intelek" | "visi";

const TRAITS: Record<Lang, Record<TraitKey, { label: string; noun: string; adj: string; desc: string }>> = {
  id: {
    inisiatif: { label: "Inisiatif", noun: "Perintis", adj: "Berani", desc: "mendorong hal baru dan bergerak lebih dulu" },
    ekspresi: { label: "Ekspresi", noun: "Kreator", adj: "Ekspresif", desc: "mengungkapkan diri, kreatif dan menghidupkan suasana" },
    struktur: { label: "Ketekunan", noun: "Arsitek", adj: "Teguh", desc: "membangun sesuatu yang rapi, stabil dan bisa diandalkan" },
    empati: { label: "Empati", noun: "Penjaga Hati", adj: "Hangat", desc: "peka terhadap perasaan orang dan suka merawat" },
    intelek: { label: "Nalar", noun: "Pemikir", adj: "Cerdas", desc: "menganalisis, belajar dan berkomunikasi dengan jernih" },
    visi: { label: "Visi", noun: "Visioner", adj: "Bebas", desc: "melihat gambaran besar dan menjaga kemandirian" },
  },
  en: {
    inisiatif: { label: "Initiative", noun: "Pioneer", adj: "Bold", desc: "pushes new things forward and moves first" },
    ekspresi: { label: "Expression", noun: "Creator", adj: "Expressive", desc: "expresses themselves, creates and brings energy to a room" },
    struktur: { label: "Diligence", noun: "Architect", adj: "Steady", desc: "builds things that are orderly, stable and dependable" },
    empati: { label: "Empathy", noun: "Guardian", adj: "Warm", desc: "is sensitive to how people feel and likes to care for them" },
    intelek: { label: "Reason", noun: "Thinker", adj: "Sharp", desc: "analyses, learns and communicates clearly" },
    visi: { label: "Vision", noun: "Visionary", adj: "Free-spirited", desc: "sees the big picture and guards their independence" },
  },
};
/** Indonesian trait metadata (kept for backwards compatibility). */
export const TRAIT_META = TRAITS;

export const signId = sId;
export const elementId = eId;
const ELEMENT_EN: Record<string, string> = { Fire: "Fire", Earth: "Earth", Air: "Air", Water: "Water", Wood: "Wood", Metal: "Metal" };
const el = (lang: Lang, e: string) => (lang === "en" ? ELEMENT_EN[e] ?? e : eId(e));
const sg = (lang: Lang, s: string) => (lang === "en" ? s : sId(s));

type Pts = Partial<Record<TraitKey, number>>;
const WESTERN_ELEMENT: Record<string, Pts> = { Fire: { inisiatif: 2, ekspresi: 1 }, Earth: { struktur: 2, empati: 0.5 }, Air: { intelek: 2, visi: 1 }, Water: { empati: 2, visi: 0.5 } };
const MODALITY: Pts[] = [{ inisiatif: 1 }, { struktur: 1 }, { intelek: 0.5, visi: 0.5 }]; // cardinal, fixed, mutable
const DAY_MASTER: Record<string, Pts> = { Wood: { visi: 2, ekspresi: 0.5 }, Fire: { ekspresi: 2, inisiatif: 1 }, Earth: { struktur: 2, empati: 1 }, Metal: { struktur: 1, inisiatif: 1.5 }, Water: { intelek: 1.5, empati: 1 } };
const LIFE_PATH: Record<number, Pts> = {
  1: { inisiatif: 2, visi: 1 }, 2: { empati: 2, struktur: 0.5 }, 3: { ekspresi: 2, intelek: 1 }, 4: { struktur: 2.5 }, 5: { visi: 1.5, inisiatif: 1 },
  6: { empati: 2, struktur: 1 }, 7: { intelek: 2.5 }, 8: { inisiatif: 1.5, struktur: 1.5 }, 9: { empati: 1.5, visi: 1.5 },
  11: { visi: 2, empati: 1 }, 22: { struktur: 2, visi: 1.5 }, 33: { empati: 2, ekspresi: 1 },
};
const HD_TYPE: Record<string, Pts> = {
  Generator: { struktur: 1.5, empati: 0.5 }, "Manifesting Generator": { inisiatif: 1, ekspresi: 1 }, Manifestor: { inisiatif: 1.5, visi: 0.5 },
  Projector: { intelek: 1, empati: 1 }, Reflector: { empati: 1, visi: 1 },
};

const STRENGTH: Record<Lang, Record<TraitKey, string>> = {
  id: {
    inisiatif: "Berani memulai dan mengambil keputusan",
    ekspresi: "Mudah menghidupkan suasana dan menyampaikan ide",
    struktur: "Konsisten, tekun, dan bisa diandalkan",
    empati: "Peka, suportif, dan mampu menjaga hubungan",
    intelek: "Analitis, cepat belajar, dan komunikatif",
    visi: "Berpikir jauh ke depan dan berani berbeda",
  },
  en: {
    inisiatif: "Starts things and makes decisions with confidence",
    ekspresi: "Lifts the mood and gets ideas across easily",
    struktur: "Consistent, diligent and dependable",
    empati: "Sensitive, supportive and good at keeping relationships",
    intelek: "Analytical, a fast learner and a clear communicator",
    visi: "Thinks far ahead and dares to be different",
  },
};
const GROWTH: Record<Lang, Record<TraitKey, string>> = {
  id: {
    inisiatif: "Belajar menahan diri dan mendengar sebelum bergerak",
    ekspresi: "Menjaga fokus agar energi kreatif tidak terpecah",
    struktur: "Memberi ruang untuk perubahan dan spontanitas",
    empati: "Menjaga batas diri agar tidak kelelahan secara emosi",
    intelek: "Tidak terlalu lama menganalisis sebelum bertindak",
    visi: "Menyambungkan ide besar dengan langkah kecil yang nyata",
  },
  en: {
    inisiatif: "Learning to pause and listen before moving",
    ekspresi: "Keeping focus so creative energy is not scattered",
    struktur: "Making room for change and spontaneity",
    empati: "Keeping healthy boundaries to avoid emotional burnout",
    intelek: "Not over-analysing before taking action",
    visi: "Connecting big ideas with small, concrete steps",
  },
};
const KEYWORDS: Record<Lang, Record<TraitKey, string[]>> = {
  id: {
    inisiatif: ["berani", "pemimpin", "dinamis"],
    ekspresi: ["kreatif", "ceria", "komunikatif"],
    struktur: ["tekun", "stabil", "teliti"],
    empati: ["hangat", "peduli", "intuitif"],
    intelek: ["analitis", "penasaran", "jernih"],
    visi: ["visioner", "mandiri", "idealis"],
  },
  en: {
    inisiatif: ["bold", "leader", "dynamic"],
    ekspresi: ["creative", "cheerful", "expressive"],
    struktur: ["diligent", "steady", "meticulous"],
    empati: ["warm", "caring", "intuitive"],
    intelek: ["analytical", "curious", "clear"],
    visi: ["visionary", "independent", "idealistic"],
  },
};

export interface CharacterContribution {
  systemId: string;
  factor: string;
  traits: TraitKey[];
}

export interface CharacterProfile {
  archetype: string;
  tagline: string;
  scores: { key: TraitKey; label: string; score: number }[]; // 0–100, relative within this person
  top: TraitKey[];
  keywords: string[];
  strengths: string[];
  growth: string[];
  dominantElement: { western: string | null; bazi: string | null };
  summary: string;
  contributions: CharacterContribution[];
  basis: string;
  sufficient: boolean;
}

const get = <T,>(run: CalculationRun, id: string) => {
  const r = run.results.find((x) => x.systemId === id) as SystemResult | undefined;
  return r && (r.status === "available" || r.status === "partial") && r.data ? (r.data as T) : null;
};

export function characterProfile(run: CalculationRun, lang: Lang = run.options.lang ?? "id"): CharacterProfile {
  const T = TRAITS[lang];
  const en = lang === "en";
  const score: Record<TraitKey, number> = { inisiatif: 0, ekspresi: 0, struktur: 0, empati: 0, intelek: 0, visi: 0 };
  const contributions: CharacterContribution[] = [];
  const add = (systemId: string, factor: string, pts: Pts, weight = 1) => {
    const keys = Object.keys(pts) as TraitKey[];
    keys.forEach((k) => (score[k] += (pts[k] ?? 0) * weight));
    contributions.push({ systemId, factor, traits: keys.sort((a, b) => (pts[b] ?? 0) - (pts[a] ?? 0)) });
  };

  const w = get<WesternData>(run, "western");
  let westernElement: string | null = null;
  if (w) {
    const pts: { name: string; sign: string; weight: number }[] = [
      { name: en ? "Sun" : "Matahari", sign: w.points[0].sign, weight: 3 },
      { name: en ? "Moon" : "Bulan", sign: w.points[1].sign, weight: 2 },
      ...(w.angles ? [{ name: "Ascendant", sign: w.angles.ascendant.sign, weight: 2 }] : []),
    ];
    const MOD = en ? ["cardinal", "fixed", "mutable"] : ["kardinal", "tetap", "mutabel"];
    for (const p of pts) {
      const i = SIGNS.indexOf(p.sign as (typeof SIGNS)[number]);
      const e = ["Fire", "Earth", "Air", "Water"][i % 4];
      add("western", en ? `${p.name} in ${p.sign} (${e} element)` : `${p.name} di ${sId(p.sign)} (unsur ${eId(e)})`, WESTERN_ELEMENT[e], p.weight / 2);
      add("western", en ? `${p.name} in ${p.sign} (${MOD[i % 3]} modality)` : `${p.name} di ${sId(p.sign)} (sifat ${MOD[i % 3]})`, MODALITY[i % 3], p.weight / 3);
    }
    const counts: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    w.points.filter((p) => p.name !== "North Node").forEach((p) => (counts[["Fire", "Earth", "Air", "Water"][SIGNS.indexOf(p.sign) % 4]] += 1));
    westernElement = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  const b = get<BaziData>(run, "bazi");
  let baziElement: string | null = null;
  if (b) {
    add("bazi", `Day Master ${b.dayMaster.polarity} ${el(lang, b.dayMaster.element)}`, DAY_MASTER[b.dayMaster.element], 1.5);
    add("bazi", en ? `${b.dayMaster.polarity} polarity` : `Polaritas ${b.dayMaster.polarity}`, b.dayMaster.polarity === "Yang" ? { inisiatif: 0.75 } : { empati: 0.75 });
    baziElement = Object.entries(b.elementsWithHidden).sort((x, y) => y[1] - x[1])[0][0];
  }

  const n = get<NumerologyData>(run, "numerology");
  if (n) {
    const lp = n.pythagorean["Life Path"].value;
    if (LIFE_PATH[lp]) add("numerology", `Life Path ${lp}`, LIFE_PATH[lp], 1.5);
  }

  const hd = get<HumanDesignData>(run, "human-design");
  if (hd && HD_TYPE[hd.type]) add("human-design", en ? `Human Design ${hd.type} (experimental)` : `Human Design ${hd.type} (eksperimental)`, HD_TYPE[hd.type], 0.75);

  const j = get<JyotishData>(run, "jyotish");
  if (j) {
    const i = SIGNS.indexOf(j.grahas[1].sign as (typeof SIGNS)[number]);
    add("jyotish", en ? `Sidereal Moon in ${j.grahas[1].rashi}` : `Bulan sidereal di ${j.grahas[1].rashi}`, WESTERN_ELEMENT[["Fire", "Earth", "Air", "Water"][i % 4]], 0.75);
  }

  const max = Math.max(...Object.values(score), 0.0001);
  const scores = (Object.keys(score) as TraitKey[])
    .map((key) => ({ key, label: T[key].label, score: Math.round((score[key] / max) * 100) }))
    .sort((a, b) => b.score - a.score);
  const top = scores.slice(0, 3).map((s) => s.key);
  const [t1, t2, t3] = top;
  const low = scores[scores.length - 1].key;
  const archetype = en ? `The ${T[t2].adj} ${T[t1].noun}` : `Sang ${T[t1].noun} yang ${T[t2].adj}`;
  const tagline = `${T[t1].label} · ${T[t2].label} · ${T[t3].label}`;
  const K = KEYWORDS[lang];
  const keywords = [K[t1][0], K[t2][0], K[t3][0], K[t1][1], K[t2][1]];
  const systemsUsed = new Set(contributions.map((c) => c.systemId)).size;
  const G = GROWTH[lang];
  const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

  const summary = en
    ? `Across the ${systemsUsed} systems calculated, the pattern that appears most often is ${T[t1].label.toLowerCase()} and ${T[t2].label.toLowerCase()}: a picture of someone who ${T[t1].desc}, and who also ${T[t2].desc}. ` +
      `${T[t3].label} adds a third colour, balancing this with a side that ${T[t3].desc}. ` +
      (westernElement && baziElement ? `The dominant elements are ${el(lang, westernElement)} (Western astrology) and ${el(lang, baziElement)} (BaZi) — two different schemes that do not prove each other. ` : "") +
      `Growth areas these traditions point to: ${lc(G[t1])}, and practising the ${T[low].label.toLowerCase()} side that shows up least.`
    : `Dari ${systemsUsed} sistem yang dihitung, pola yang paling sering muncul adalah ${T[t1].label.toLowerCase()} dan ${T[t2].label.toLowerCase()}: ` +
      `gambaran seseorang yang ${T[t1].desc}, sekaligus ${T[t2].desc}. ` +
      `${T[t3].label} menjadi warna ketiga, sehingga kecenderungan ini diimbangi kemampuan ${T[t3].desc}. ` +
      (westernElement && baziElement ? `Unsur yang menonjol adalah ${el(lang, westernElement)} (astrologi Barat) dan ${el(lang, baziElement)} (BaZi) — dua skema berbeda yang tidak saling membuktikan. ` : "") +
      `Ruang bertumbuh yang disarankan tradisi-tradisi ini: ${lc(G[t1])}, serta melatih sisi ${T[low].label.toLowerCase()} yang paling jarang muncul.`;

  return {
    archetype,
    tagline,
    scores,
    top,
    keywords,
    strengths: top.map((k) => STRENGTH[lang][k]),
    growth: [G[t1], G[low]],
    dominantElement: { western: westernElement ? el(lang, westernElement) : null, bazi: baziElement ? el(lang, baziElement) : null },
    summary,
    contributions,
    basis: en
      ? "Rule-based synthesis of keywords commonly published in each tradition. Symbolic — not a psychological test, a prediction or a scientific fact."
      : "Sintesis berbasis aturan dari kata kunci yang umum dipublikasikan dalam tiap tradisi. Bersifat simbolis — bukan tes psikologi, ramalan, atau fakta ilmiah.",
    sufficient: systemsUsed >= 2,
  };
}
