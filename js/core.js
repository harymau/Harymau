// State helpers shared by the engine and the event library.
import { clamp, rint, uid } from "./util.js";
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
import { ETHNIC, makeName, familyNameOf } from "./data.js";

export const STAT_KEYS = ["sehat", "bahagia", "ilmu", "penampilan", "karisma", "nama"];
export const STAT_LABEL = { sehat: "Sehat", bahagia: "Bahagia", ilmu: "Ilmu", penampilan: "Penampilan", karisma: "Karisma", nama: "Nama Baik" };

export const currentYear = (s) => s.birthYear + s.age;

/** Marks an activity as done this year and sets the diminishing-returns scale for its effects. */
const SCALE = [1, 0.6, 0.35, 0.2, 0.1];
export function repeat(s, key) {
  s.used ??= {};
  const n = (s.used[key] = (s.used[key] ?? 0) + 1);
  s._scale = SCALE[Math.min(n - 1, SCALE.length - 1)];
  return n;
}
export const doneThisYear = (s, key) => (s.used?.[key] ?? 0) > 0;

/** Adds a line to this year's diary entry. tone: good | bad | neutral | big */
export function log(s, text, tone = "neutral") {
  let entry = s.log[s.log.length - 1];
  if (!entry || entry.age !== s.age) {
    entry = { age: s.age, year: currentYear(s), lines: [] };
    s.log.push(entry);
  }
  entry.lines.push({ text, tone });
  return text;
}

/** Changes stats, e.g. bump(s, { sehat: -5, bahagia: 3 }). Returns a short "+3 Bahagia" summary. */
export function bump(s, delta) {
  const parts = [];
  for (let [k, v] of Object.entries(delta)) {
    if (!v) continue;
    if (v > 0 && s._scale != null) v = Math.round(v * s._scale); // repeating an activity in the same year gives less
    if (!v) continue;
    const before = s.stats[k];
    s.stats[k] = clamp(Math.round(before + v));
    const d = s.stats[k] - before;
    if (d) parts.push(`${d > 0 ? "+" : ""}${d} ${STAT_LABEL[k]}`);
  }
  return parts.join(", ");
}

export function pay(s, amount) {
  s.money = Math.round(s.money - amount);
}
export function earn(s, amount) {
  s.money = Math.round(s.money + amount);
  if (amount > 0) stat(s, "earned", amount);
}

// ---- hidden & extra attributes ------------------------------------------------------------
export const TRAIT_KEYS = ["karma", "kesuburan", "tekad", "disiplin", "ketenaran", "reputasiJalanan"];
export const TRAIT_LABEL = { karma: "Karma", kesuburan: "Kesuburan", tekad: "Tekad", disiplin: "Disiplin", ketenaran: "Ketenaran", reputasiJalanan: "Reputasi jalanan" };
/** Changes a trait (0–100) and returns a short "+2 Karma" text, or "" when hidden. */
export function trait(s, k, d, show = false) {
  s.traits ??= {};
  const before = s.traits[k] ?? 50;
  s.traits[k] = clamp(Math.round(before + d));
  const v = s.traits[k] - before;
  return show && v ? `${v > 0 ? "+" : ""}${v} ${TRAIT_LABEL[k]}` : "";
}
/** Lifetime counters for the life statistics page. */
export function stat(s, k, n = 1) {
  s.lifeStats ??= {};
  s.lifeStats[k] = (s.lifeStats[k] ?? 0) + n;
}
export function statMax(s, k, v) {
  s.lifeStats ??= {};
  s.lifeStats[k] = Math.max(s.lifeStats[k] ?? 0, v);
}

export const people = (s, ...roles) => s.people.filter((p) => p.alive && (!roles.length || roles.includes(p.role)));
export const person = (s, id) => s.people.find((p) => p.id === id);
export const parents = (s) => people(s, "ayah", "ibu");
export const partner = (s) => people(s, "pasangan")[0] ?? null;
export const sweetheart = (s) => people(s, "pacar")[0] ?? null;

const TITLES = ["I", "Ni", "Muhammad", "Siti", "Andi", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"];
const given = (n) => n.split(" ").find((w) => !TITLES.includes(w)) ?? n;
/** Calls gen() until it gives a first name nobody in the family/circle already has. */
export function uniqueName(s, gen) {
  const taken = new Set([s.name, ...(s.people ?? []).map((p) => p.name)].filter(Boolean).map(given));
  let n = gen();
  for (let i = 0; i < 15 && taken.has(given(n)); i++) n = gen();
  return n;
}

/** Gender of a love interest, following the player's orientation. */
export function loveGender(s, rng = Math.random) {
  const other = s.gender === "L" ? "P" : "L";
  return s.orient === "sesama" ? s.gender : s.orient === "keduanya" ? (rng() < 0.5 ? other : s.gender) : other;
}
const ROMANCE = ["gebetan", "pacar", "selingkuhan", "kenalan"];
const CITIES = ["Jakarta", "Surabaya", "Bandung", "Medan", "Makassar", "Yogyakarta", "Denpasar", "Balikpapan", "Batam"];

export function addPerson(s, rng, { role, gender, age, ethnic = s.ethnic, rel = 60, name, extra = {} }) {
  const g = gender ?? (rng() < 0.5 ? "L" : "P");
  const p = {
    id: uid("p"),
    role,
    name: name ?? uniqueName(s, () => makeName(rng, ethnic, g, rint(rng, 0, 3))),
    gender: g,
    age,
    ethnic,
    rel: clamp(rel),
    alive: true,
    neptu: rint(rng, 7, 18),
    ...extra,
  };
  if (ROMANCE.includes(role) && p.compat == null) {
    // what makes a match: chemistry, trust and loyalty (hidden), and who they are
    p.compat = rint(rng, 25, 95);
    p.trust = 70;
    p.loyal = rint(rng, 25, 95);
    if (rng() < 0.08) { p.rich = true; p.job = pick(["anak pengusaha", "pengusaha muda", "pewaris usaha keluarga", "direktur perusahaan"], rng); p.salary = rint(rng, 40, 200) * 1e6; }
    if (rng() < 0.15 && s.place) p.city = pick(CITIES.filter((c) => c !== s.place), rng);
  }
  s.people.push(p);
  return p;
}

/** Child name: keeps Batak marga / Tionghoa / Minang family names; Balinese birth order. */
export function childName(s, rng, gender) {
  const kids = s.people.filter((p) => p.role === "anak").length;
  const base = makeName(rng, s.ethnic, gender, kids);
  const fam = familyNameOf(s.name, s.ethnic);
  if (!fam || s.ethnic === "minang") return base; // Minang lineage follows the mother's suku, keep generated name
  return `${base.split(" ")[0]} ${fam}`;
}

export const ethnicLabel = (e) => ETHNIC[e]?.label ?? e;

/** Every outstanding debt: loans from people, warung, pinjol, bank, koperasi, pegadaian. */
export const totalDebt = (s) => (s.debts ?? []).reduce((t, d) => t + d.amount, 0) + (s.loan ?? 0);

export function addDebt(s, { type, label, amount, rate = 0, lender = null }) {
  s.debts ??= [];
  const d = { id: `d${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`, type, label, amount: Math.round(amount), rate, lender, since: s.age };
  s.debts.push(d);
  return d;
}

export function netWorth(s) {
  const invest = Object.values(s.portfolio ?? {}).reduce((t, v) => t + v, 0);
  const biz = (s.businesses ?? []).reduce((t, b) => t + (b.value ?? 0), 0);
  const items = (s.items ?? []).reduce((t, i) => t + (i.fake ? i.value * 0.2 : i.value), 0);
  const sum = (arr) => (arr ?? []).reduce((t, x) => t + (x.value ?? 0), 0);
  return s.money + s.assets.reduce((t, a) => t + a.value, 0) + items + invest + biz + sum(s.properties) + sum(s.vehicles) + sum(s.collection) - totalDebt(s);
}

export function lifeStage(age) {
  if (age < 6) return "Balita";
  if (age < 13) return "Anak-anak";
  if (age < 18) return "Remaja";
  if (age < 30) return "Dewasa muda";
  if (age < 55) return "Dewasa";
  return "Lansia";
}

export const inSchool = (s) => !!s.edu.current;
export const hasAsset = (s, id) => s.assets.some((a) => a.id === id) || (s.vehicles ?? []).some((v) => v.kind === id) || (id === "rumah" && (s.properties ?? []).length > 0);
