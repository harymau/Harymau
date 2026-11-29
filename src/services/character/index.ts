/**
 * Gambaran Karakter — a transparent, rule-based synthesis of calculated results.
 *
 * Each calculated factor (sun/moon/rising element and modality, BaZi Day
 * Master, Life Path, Human Design type, sidereal Moon) adds points to six
 * trait dimensions using commonly published keywords of each tradition.
 * Every contribution is recorded so the user can see exactly where a trait
 * came from. This is symbolic synthesis (label SYNTHESIS), not a
 * psychological assessment.
 */
import type { CalculationRun, SystemResult } from "@/modules/core/types";
import type { WesternData } from "@/modules/astrology-western";
import type { BaziData } from "@/modules/bazi";
import type { JyotishData } from "@/modules/jyotish";
import type { NumerologyData } from "@/modules/numerology";
import type { HumanDesignData } from "@/modules/human-design";
import { SIGNS } from "@/modules/core/zodiac";
import { sId, eId } from "@/modules/core/i18n";

export const TRAITS = {
  inisiatif: { label: "Inisiatif", noun: "Perintis", adj: "Berani", desc: "mendorong hal baru dan bergerak lebih dulu" },
  ekspresi: { label: "Ekspresi", noun: "Kreator", adj: "Ekspresif", desc: "mengungkapkan diri, kreatif dan menghidupkan suasana" },
  struktur: { label: "Ketekunan", noun: "Arsitek", adj: "Teguh", desc: "membangun sesuatu yang rapi, stabil dan bisa diandalkan" },
  empati: { label: "Empati", noun: "Penjaga Hati", adj: "Hangat", desc: "peka terhadap perasaan orang dan suka merawat" },
  intelek: { label: "Nalar", noun: "Pemikir", adj: "Cerdas", desc: "menganalisis, belajar dan berkomunikasi dengan jernih" },
  visi: { label: "Visi", noun: "Visioner", adj: "Bebas", desc: "melihat gambaran besar dan menjaga kemandirian" },
} as const;
export type TraitKey = keyof typeof TRAITS;

export const signId = sId;
export const elementId = eId;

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

const STRENGTH: Record<TraitKey, string> = {
  inisiatif: "Berani memulai dan mengambil keputusan",
  ekspresi: "Mudah menghidupkan suasana dan menyampaikan ide",
  struktur: "Konsisten, tekun, dan bisa diandalkan",
  empati: "Peka, suportif, dan mampu menjaga hubungan",
  intelek: "Analitis, cepat belajar, dan komunikatif",
  visi: "Berpikir jauh ke depan dan berani berbeda",
};
const GROWTH: Record<TraitKey, string> = {
  inisiatif: "Belajar menahan diri dan mendengar sebelum bergerak",
  ekspresi: "Menjaga fokus agar energi kreatif tidak terpecah",
  struktur: "Memberi ruang untuk perubahan dan spontanitas",
  empati: "Menjaga batas diri agar tidak kelelahan secara emosi",
  intelek: "Tidak terlalu lama menganalisis sebelum bertindak",
  visi: "Menyambungkan ide besar dengan langkah kecil yang nyata",
};
const KEYWORDS: Record<TraitKey, string[]> = {
  inisiatif: ["berani", "pemimpin", "dinamis"],
  ekspresi: ["kreatif", "ceria", "komunikatif"],
  struktur: ["tekun", "stabil", "teliti"],
  empati: ["hangat", "peduli", "intuitif"],
  intelek: ["analitis", "penasaran", "jernih"],
  visi: ["visioner", "mandiri", "idealis"],
};

export function characterProfile(run: CalculationRun): CharacterProfile {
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
      { name: "Matahari", sign: w.points[0].sign, weight: 3 },
      { name: "Bulan", sign: w.points[1].sign, weight: 2 },
      ...(w.angles ? [{ name: "Ascendant", sign: w.angles.ascendant.sign, weight: 2 }] : []),
    ];
    for (const p of pts) {
      const i = SIGNS.indexOf(p.sign as (typeof SIGNS)[number]);
      const el = ["Fire", "Earth", "Air", "Water"][i % 4];
      add("western", `${p.name} di ${signId(p.sign)} (unsur ${elementId(el)})`, { ...WESTERN_ELEMENT[el], ...{} }, p.weight / 2);
      add("western", `${p.name} di ${signId(p.sign)} (sifat ${["kardinal", "tetap", "mutabel"][i % 3]})`, MODALITY[i % 3], p.weight / 3);
    }
    const counts: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    w.points.filter((p) => p.name !== "North Node").forEach((p) => (counts[["Fire", "Earth", "Air", "Water"][SIGNS.indexOf(p.sign) % 4]] += 1));
    westernElement = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  const b = get<BaziData>(run, "bazi");
  let baziElement: string | null = null;
  if (b) {
    add("bazi", `Day Master ${b.dayMaster.polarity} ${elementId(b.dayMaster.element)}`, DAY_MASTER[b.dayMaster.element], 1.5);
    add("bazi", `Polaritas ${b.dayMaster.polarity}`, b.dayMaster.polarity === "Yang" ? { inisiatif: 0.75 } : { empati: 0.75 });
    baziElement = Object.entries(b.elementsWithHidden).sort((x, y) => y[1] - x[1])[0][0];
  }

  const n = get<NumerologyData>(run, "numerology");
  if (n) {
    const lp = n.pythagorean["Life Path"].value;
    if (LIFE_PATH[lp]) add("numerology", `Life Path ${lp}`, LIFE_PATH[lp], 1.5);
  }

  const hd = get<HumanDesignData>(run, "human-design");
  if (hd && HD_TYPE[hd.type]) add("human-design", `Human Design ${hd.type} (eksperimental)`, HD_TYPE[hd.type], 0.75);

  const j = get<JyotishData>(run, "jyotish");
  if (j) {
    const i = SIGNS.indexOf(j.grahas[1].sign as (typeof SIGNS)[number]);
    add("jyotish", `Bulan sidereal di ${j.grahas[1].rashi}`, WESTERN_ELEMENT[["Fire", "Earth", "Air", "Water"][i % 4]], 0.75);
  }

  const max = Math.max(...Object.values(score), 0.0001);
  const scores = (Object.keys(score) as TraitKey[])
    .map((key) => ({ key, label: TRAITS[key].label, score: Math.round((score[key] / max) * 100) }))
    .sort((a, b) => b.score - a.score);
  const top = scores.slice(0, 3).map((s) => s.key);
  const [t1, t2, t3] = top;
  const archetype = `Sang ${TRAITS[t1].noun} yang ${TRAITS[t2].adj}`;
  const tagline = `${TRAITS[t1].label} · ${TRAITS[t2].label} · ${TRAITS[t3].label}`;
  const keywords = [KEYWORDS[t1][0], KEYWORDS[t2][0], KEYWORDS[t3][0], KEYWORDS[t1][1], KEYWORDS[t2][1]];
  const low = scores[scores.length - 1].key;
  const systemsUsed = new Set(contributions.map((c) => c.systemId)).size;

  const summary =
    `Dari ${systemsUsed} sistem yang dihitung, pola yang paling sering muncul adalah ${TRAITS[t1].label.toLowerCase()} dan ${TRAITS[t2].label.toLowerCase()}: ` +
    `gambaran seseorang yang ${TRAITS[t1].desc}, sekaligus ${TRAITS[t2].desc}. ` +
    `${TRAITS[t3].label} menjadi warna ketiga, sehingga kecenderungan ini diimbangi kemampuan ${TRAITS[t3].desc}. ` +
    (westernElement && baziElement ? `Unsur yang menonjol adalah ${elementId(westernElement)} (astrologi Barat) dan ${elementId(baziElement)} (BaZi) — dua skema berbeda yang tidak saling membuktikan. ` : "") +
    `Ruang bertumbuh yang disarankan tradisi-tradisi ini: ${GROWTH[t1].charAt(0).toLowerCase()}${GROWTH[t1].slice(1)}, serta melatih sisi ${TRAITS[low].label.toLowerCase()} yang paling jarang muncul.`;

  return {
    archetype,
    tagline,
    scores,
    top,
    keywords,
    strengths: top.map((k) => STRENGTH[k]),
    growth: [GROWTH[t1], GROWTH[low]],
    dominantElement: { western: westernElement ? elementId(westernElement) : null, bazi: baziElement ? elementId(baziElement) : null },
    summary,
    contributions,
    basis: "Sintesis berbasis aturan dari kata kunci yang umum dipublikasikan dalam tiap tradisi. Bersifat simbolis — bukan tes psikologi, ramalan, atau fakta ilmiah.",
    sufficient: systemsUsed >= 2,
  };
}
