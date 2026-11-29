import { tr } from "@/modules/core/i18n";
import type { CalcContext, SystemDefinition } from "@/modules/core/types";
import { norm360 } from "@/modules/core/math";
import { PLANETS, eclipticLongitude, meanNorthNode, searchSunLongitude } from "@/services/astronomy/ephemeris";

/** Gate order around the Rave Mandala starting at 302° (2° Aquarius) with Gate 41. */
export const GATE_ORDER = [41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60];
const GATE_SPAN = 360 / 64;
const START = 302;

export const CENTERS: Record<string, number[]> = {
  Head: [64, 61, 63],
  Ajna: [47, 24, 4, 17, 43, 11],
  Throat: [62, 23, 56, 35, 12, 45, 33, 8, 31, 20, 16],
  G: [7, 1, 13, 25, 46, 2, 15, 10],
  Heart: [21, 40, 26, 51],
  Sacral: [34, 5, 14, 29, 59, 9, 3, 42, 27],
  "Solar Plexus": [6, 37, 22, 36, 30, 55, 49],
  Spleen: [48, 57, 44, 50, 32, 28, 18],
  Root: [53, 60, 52, 19, 39, 41, 58, 38, 54],
};
export const CHANNELS: [number, number][] = [
  [1, 8], [2, 14], [3, 60], [4, 63], [5, 15], [6, 59], [7, 31], [9, 52], [10, 20], [10, 34], [10, 57], [11, 56],
  [12, 22], [13, 33], [16, 48], [17, 62], [18, 58], [19, 49], [20, 34], [20, 57], [21, 45], [23, 43], [24, 61],
  [25, 51], [26, 44], [27, 50], [28, 38], [29, 46], [30, 41], [32, 54], [34, 57], [35, 36], [37, 40], [39, 55],
  [42, 53], [47, 64],
];
const MOTORS = ["Sacral", "Solar Plexus", "Heart", "Root"];

export const centerOfGate = (g: number) => Object.entries(CENTERS).find(([, gs]) => gs.includes(g))![0];

export function gateLine(lon: number) {
  const off = norm360(lon - START);
  const idx = Math.floor(off / GATE_SPAN);
  const within = off - idx * GATE_SPAN;
  return { gate: GATE_ORDER[idx], line: Math.floor(within / (GATE_SPAN / 6)) + 1 };
}

export interface Activation {
  body: string;
  longitude: number;
  gate: number;
  line: number;
}

function activations(date: Date): Activation[] {
  const list: { body: string; lon: number }[] = [];
  const sun = eclipticLongitude("Sun", date);
  list.push({ body: "Sun", lon: sun }, { body: "Earth", lon: norm360(sun + 180) });
  const node = meanNorthNode(date);
  list.push({ body: "North Node", lon: node }, { body: "South Node", lon: norm360(node + 180) });
  for (const p of PLANETS.filter((x) => x !== "Sun")) list.push({ body: p, lon: eclipticLongitude(p, date) });
  return list.map((a) => ({ body: a.body, longitude: a.lon, ...gateLine(a.lon) }));
}

export interface HumanDesignData {
  designDateUTC: string;
  personality: Activation[];
  design: Activation[];
  definedGates: number[];
  channels: string[];
  definedCenters: string[];
  type: string;
  strategy: string;
  authority: string;
  profile: string;
  definition: string;
  incarnationCross: { angle: string; gates: string; name: null };
  validation: string;
}

export function analyseBodygraph(gates: Set<number>) {
  const channels = CHANNELS.filter(([a, b]) => gates.has(a) && gates.has(b));
  const defined = new Set<string>();
  const edges: [string, string][] = channels.map(([a, b]) => [centerOfGate(a), centerOfGate(b)]);
  edges.forEach(([x, y]) => (defined.add(x), defined.add(y)));
  // components
  const parent = new Map<string, string>();
  const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
  defined.forEach((c) => parent.set(c, c));
  edges.forEach(([x, y]) => parent.set(find(x), find(y)));
  const comps = new Set([...defined].map(find));
  const connected = (a: string, b: string) => defined.has(a) && defined.has(b) && find(a) === find(b);
  const motorToThroat = MOTORS.some((m) => connected(m, "Throat"));
  const sacral = defined.has("Sacral");
  let type: string;
  if (defined.size === 0) type = "Reflector";
  else if (sacral && motorToThroat) type = "Manifesting Generator";
  else if (sacral) type = "Generator";
  else if (motorToThroat) type = "Manifestor";
  else type = "Projector";
  const strategy = { Reflector: "Wait a lunar cycle", "Manifesting Generator": "Wait to respond, then inform", Generator: "Wait to respond", Manifestor: "Inform", Projector: "Wait for the invitation" }[type]!;
  const hasChannel = (a: number, b: number) => channels.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  let authority: string;
  if (type === "Reflector") authority = "Lunar";
  else if (defined.has("Solar Plexus")) authority = "Emotional (Solar Plexus)";
  else if (sacral) authority = "Sacral";
  else if (defined.has("Spleen")) authority = "Splenic";
  else if (defined.has("Heart")) authority = hasChannel(21, 45) ? "Ego Manifested" : "Ego Projected";
  else if (defined.has("G") && connected("G", "Throat")) authority = "Self-Projected";
  else authority = "Mental / Environmental (no inner authority)";
  const definition = ["No Definition", "Single Definition", "Split Definition", "Triple Split Definition", "Quadruple Split Definition"][comps.size] ?? `${comps.size}-part definition`;
  return { channels: channels.map(([a, b]) => `${a}-${b}`), definedCenters: [...defined], type, strategy, authority, definition };
}

export const humanDesign: SystemDefinition<HumanDesignData> = {
  id: "human-design",
  name: "Human Design",
  family: "Sintesis Modern",
  en: { name: "Human Design", family: "Modern Synthesis" },
  version: "0.9.0",
  requires: { time: true, location: false, sex: false },
  methodology: {
    summary: "Personality activations at the birth instant and Design activations at the instant the Sun was 88° of solar arc earlier, mapped to the 64-gate Rave Mandala.",
    conventions: [
      "Mandala starts at 302° (2° Aquarius) with Gate 41; each gate spans 5.625°, each line 0.9375°.",
      "Nodes: mean lunar node (several reference programs use the true node — results near gate edges may differ).",
      "Type/Authority derived from defined channels using the standard center rules.",
    ],
    formula: ["Design instant: λ_sun(t_d) = λ_sun(t_birth) − 88°", "gate index = floor((λ − 302°) mod 360 / 5.625°)"],
    references: [{ title: "Ra Uru Hu — The Definitive Book of Human Design (2011)", verification: "pending" }],
    limitations: [
      "Not yet validated against a reference implementation (status: partial). Incarnation Cross names are not included.",
      "Color/tone/base sub-structure is not computed.",
    ],
  },
  calculate(ctx: CalcContext) {
    const t = tr(ctx);
    const sun = eclipticLongitude("Sun", ctx.utc);
    const designDate = searchSunLongitude(norm360(sun - 88), new Date(ctx.utc.getTime() - 100 * 86400e3), 30)!;
    const personality = activations(ctx.utc);
    const design = activations(designDate);
    const gates = new Set([...personality, ...design].map((a) => a.gate));
    const bg = analyseBodygraph(gates);
    const pSun = personality[0];
    const dSun = design[0];
    const profile = `${pSun.line}/${dSun.line}`;
    const angle = ["5/1", "5/2", "6/2", "6/3"].includes(profile) ? "Left Angle" : profile === "4/1" ? "Juxtaposition" : "Right Angle";
    const warnings = [t("Hasil Human Design masih eksperimental dan belum divalidasi terhadap program BodyGraph referensi.", "Human Design results are experimental in this version and have not been validated against a reference BodyGraph program.")];
    const nearEdge = [...personality, ...design].filter((a) => {
      const off = norm360(a.longitude - START) % (GATE_SPAN / 6);
      return off < 0.02 || GATE_SPAN / 6 - off < 0.02;
    });
    if (nearEdge.length) warnings.push(t(`${nearEdge.length} aktivasi berada dalam 0,02° dari batas garis.`, `${nearEdge.length} activation(s) lie within 0.02° of a line boundary.`));
    return {
      status: "partial",
      data: {
        designDateUTC: designDate.toISOString(),
        personality,
        design,
        definedGates: [...gates].sort((a, b) => a - b),
        ...bg,
        profile,
        incarnationCross: { angle, gates: `${pSun.gate}/${personality[1].gate} | ${dSun.gate}/${design[1].gate}`, name: null },
        validation: "unvalidated",
      },
      summary: `${bg.type}, ${bg.authority}, ${t("profil", "profile")} ${profile}`,
      highlights: { Type: bg.type, Strategy: bg.strategy, Authority: bg.authority, Profile: profile, Definition: bg.definition, Cross: `${angle} ${pSun.gate}/${personality[1].gate} | ${dSun.gate}/${design[1].gate}` },
      warnings,
      missing: [t("Nama Incarnation Cross", "Incarnation Cross name"), t("Variabel (color/tone/base)", "Variables (color/tone/base)")],
    };
  },
};
