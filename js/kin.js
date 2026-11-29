// Extended family: grandparents, uncles and aunts, cousins, plus clear sibling labels.
// Every relative gets a plain description ("Kakak perempuan", "Paman · kakak ayah") and the
// form of address the player actually uses for them, which differs by culture: Pakde/Bulik in
// Java, Uwa/Mang in Sunda, Tulang/Namboru among the Batak, Mamak in Minang, Encang in Betawi.
import { pick, rint } from "./util.js";
import { ETHNIC, JOBS, makeName } from "./data.js";
import { addPerson, parents, uniqueName } from "./core.js";

export const KIN_ROLES = ["kakek", "nenek", "paman", "bibi", "sepupu"];

const GRAND = {
  jawa: ["Mbah Kakung", "Mbah Putri"], sunda: ["Aki", "Nini"], batak: ["Ompung Doli", "Ompung Boru"], minang: ["Inyiak", "Nenek"],
  bugis: ["Lato'", "Nene'"], bali: ["Pekak", "Dadong"], betawi: ["Engkong", "Nyai"], tionghoa: ["Akong", "Ama"],
};
export const grandCall = (ethnic, gender) => (GRAND[ethnic] ?? ["Kakek", "Nenek"])[gender === "L" ? 0 : 1];

/** How you address an uncle/aunt: depends on culture, their gender, which parent they are related to, and whether they are older than that parent. */
export function uncleCall(ethnic, gender, side, older) {
  const m = gender === "L";
  switch (ethnic) {
    case "jawa": return m ? (older ? "Pakde" : "Paklik") : older ? "Bude" : "Bulik";
    case "sunda": return older ? "Uwa" : m ? "Mang" : "Bi";
    case "batak": return side === "ibu" ? (m ? "Tulang" : older ? "Inangtua" : "Inanguda") : m ? (older ? "Amangtua" : "Amanguda") : "Namboru";
    case "minang": return m ? (side === "ibu" ? "Mamak" : older ? "Pak Tuo" : "Pak Etek") : older ? "Mak Tuo" : "Etek";
    case "betawi": return older ? "Encang" : "Encing";
    default: return m ? "Om" : "Tante";
  }
}
const ELDER = {
  jawa: ["Mas", "Mbak"], sunda: ["Aa", "Teteh"], minang: ["Uda", "Uni"], betawi: ["Bang", "Mpok"], batak: ["Bang", "Kak"],
  tionghoa: ["Koko", "Cici"], bugis: ["Kak", "Kak"], bali: ["Bli", "Mbok"],
};
const SKIP = ["I", "Ni", "Muhammad", "Siti", "Andi", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"];
export const shortName = (name) => name.split(" ").find((w) => !SKIP.includes(w)) ?? name.split(" ")[0];

const sideTxt = (side) => (side === "ibu" ? "ibu" : "ayah");

/** Plain description of who this person is to the player. */
export function relLabel(s, p) {
  const g = p.gender === "L";
  switch (p.role) {
    case "saudara": {
      const twin = p.age === s.age;
      if (twin) return g ? "Saudara kembar laki-laki" : "Saudara kembar perempuan";
      return `${p.age > s.age ? "Kakak" : "Adik"} ${g ? "laki-laki" : "perempuan"}`;
    }
    case "kakek": case "nenek": return `${p.role === "kakek" ? "Kakek" : "Nenek"} · orang tua ${sideTxt(p.side)}`;
    case "paman": case "bibi": return `${p.role === "paman" ? "Paman" : "Bibi"} · ${p.older ? "kakak" : "adik"} ${sideTxt(p.side)}`;
    case "sepupu": return `Sepupu · anak ${p.parentCall ?? `saudara ${sideTxt(p.side)}`}`;
    case "anak": return p.step ? "Anak tiri" : p.adopted ? "Anak angkat" : "Anak kandung";
    case "cucu": return `Cucu · anak ${p.parentName ? p.parentName.split(" ")[0] : "anakmu"}`;
    case "mertua": return g ? "Ayah mertua" : "Ibu mertua";
    case "ipar": return g ? "Saudara ipar (laki-laki)" : "Saudara ipar (perempuan)";
    case "musuh": return "Musuh";
    case "teman": return p.bestie ? "Sahabat" : null;
    default: return null;
  }
}

/** What the player calls this person in conversation. */
export function callOf(s, p) {
  switch (p.role) {
    case "kakek": case "nenek": return grandCall(s.ethnic, p.gender);
    case "mertua": return p.gender === "L" ? "Bapak" : "Ibu";
    case "ipar": return p.age > s.age ? `${(ELDER[s.ethnic] ?? ["Kak", "Kak"])[p.gender === "L" ? 0 : 1]} ${shortName(p.name)}` : shortName(p.name);
    case "paman": case "bibi": return `${uncleCall(s.ethnic, p.gender, p.side, p.older)} ${shortName(p.name)}`;
    case "saudara": case "sepupu": return p.age > s.age ? `${(ELDER[s.ethnic] ?? ["Kak", "Kak"])[p.gender === "L" ? 0 : 1]} ${shortName(p.name)}` : shortName(p.name);
    default: return null;
  }
}

const job = (rng, age) => {
  if (age < 20) return {};
  const j = pick(rng, JOBS.filter((x) => x.salary < 12e6 && !x.viral && !x.campaign && !x.term));
  return age >= 60 ? { job: "pensiunan", salary: Math.round(j.salary * 0.3) } : { job: j.title, salary: Math.round(j.salary * (0.8 + rng() * 0.5)) };
};

/**
 * Adds grandparents, uncles/aunts and cousins. `ageNow` lets old saves get relatives of the
 * right age; `parentAges` are the parents' ages when the player was born.
 */
export function addExtendedFamily(s, rng, parentAges) {
  const e = ETHNIC[s.ethnic];
  const fam = (name) => name.split(" ").slice(-1)[0];
  const [ay, ib] = [parents(s).find((p) => p.role === "ayah") ?? s.people.find((p) => p.role === "ayah"), parents(s).find((p) => p.role === "ibu") ?? s.people.find((p) => p.role === "ibu")];
  const out = [];
  for (const side of ["ayah", "ibu"]) {
    const par = side === "ayah" ? ay : ib;
    const parAge = (side === "ayah" ? parentAges[0] : parentAges[1]) + s.age;
    const famName = par && ["batak", "tionghoa"].includes(s.ethnic) ? fam(par.name) : null;
    const nameFor = (g) => uniqueName(s, () => (famName ? `${pick(rng, e[g === "L" ? "male" : "female"])} ${famName}` : makeName(rng, s.ethnic, g)));
    // grandparents
    for (const g of ["L", "P"]) {
      const age = parAge + rint(rng, 22, 34) + (g === "L" ? rint(rng, 1, 5) : 0);
      const alive = age < 88 && rng() < 0.92 - Math.max(0, age - 60) / 40;
      if (!alive) continue;
      out.push(addPerson(s, rng, { role: g === "L" ? "kakek" : "nenek", gender: g, age, rel: rint(rng, 60, 90), name: g === "L" ? nameFor("L") : uniqueName(s, () => makeName(rng, s.ethnic, "P")), extra: { side, job: "pensiunan", salary: Math.round(rint(rng, 8, 30) * 100000) } }));
    }
    // uncles & aunts, with a cousin or two
    const n = rint(rng, 1, 2);
    for (let i = 0; i < n; i++) {
      const g = rng() < 0.5 ? "L" : "P";
      const age = Math.max(16, parAge + rint(rng, -9, 9));
      const u = addPerson(s, rng, { role: g === "L" ? "paman" : "bibi", gender: g, age, rel: rint(rng, 40, 75), name: nameFor(g), extra: { side, older: age > parAge, ...job(rng, age) } });
      out.push(u);
      const kids = age >= 24 ? rint(rng, 0, 2) : 0;
      for (let k = 0; k < kids; k++) {
        const cg = rng() < 0.5 ? "L" : "P";
        const cAge = age - rint(rng, 22, 32);
        if (cAge < 0) continue;
        // cousins carry their father's family name: the uncle's own, or the aunt's husband's
        u.spouseFam ??= e.family.length ? pick(rng, e.family) : null;
        const cFam = ["batak", "tionghoa"].includes(s.ethnic) ? (g === "L" ? fam(u.name) : u.spouseFam) : null;
        const cName = uniqueName(s, () => (cFam ? `${pick(rng, e[cg === "L" ? "male" : "female"])} ${cFam}` : makeName(rng, s.ethnic, cg)));
        out.push(addPerson(s, rng, { role: "sepupu", gender: cg, age: cAge, rel: rint(rng, 40, 70), name: cName, extra: { side, parentCall: `${uncleCall(s.ethnic, g, side, u.older)} ${shortName(u.name)}`, ...job(rng, cAge) } }));
      }
    }
  }
  s.flags.kin = true;
  return out;
}
