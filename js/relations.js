// Relationship engine extras: in-laws and stepchildren on marriage, grandchildren as real people,
// long-distance and rich partners, partners cheating on you, enemies, parenting styles, and
// estranged family. Called from the engine; no UI here.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { ETHNIC, makeName } from "./data.js";
import { addPerson, bump, earn, log, people, trait, uniqueName } from "./core.js";

const fmt = rupiah;

/** On marriage: the partner's parents and a sibling or two join your family, and maybe their kids. */
export function addInLaws(s, p, rng = Math.random) {
  const eth = p.ethnic ?? s.ethnic;
  const fam = ["batak", "tionghoa"].includes(eth) ? p.name.split(" ").slice(-1)[0] : null;
  const nm = (g) => uniqueName(s, () => (fam && g === "L" ? `${pick(rng, ETHNIC[eth].male)} ${fam}` : makeName(rng, eth, g)));
  const out = [];
  for (const g of ["L", "P"]) {
    const age = p.age + rint(rng, 22, 34);
    if (age > 88 || rng() < Math.max(0, age - 62) / 40) continue;
    out.push(addPerson(s, rng, { role: "mertua", gender: g, age, ethnic: eth, rel: rint(rng, 45, 70), name: nm(g), extra: { of: p.id } }));
  }
  for (let i = 0; i < rint(rng, 0, 2); i++) {
    const g = rng() < 0.5 ? "L" : "P";
    out.push(addPerson(s, rng, { role: "ipar", gender: g, age: Math.max(15, p.age + rint(rng, -8, 8)), ethnic: eth, rel: rint(rng, 40, 65), name: nm(g), extra: { of: p.id } }));
  }
  // a partner who already has children brings them along
  if (p.age >= 27 && rng() < (p.previouslyMarried ? 0.6 : 0.12)) {
    const n = rint(rng, 1, 2);
    for (let i = 0; i < n; i++) {
      const g = rng() < 0.5 ? "L" : "P";
      out.push(addPerson(s, rng, { role: "anak", gender: g, age: rint(rng, 1, Math.min(14, p.age - 20)), ethnic: eth, rel: rint(rng, 35, 60), extra: { step: true, ilmu: rint(rng, 40, 65) } }));
    }
  }
  return out;
}

/** A grandchild: the child of one of your children. */
export function addGrandchild(s, parent, rng = Math.random) {
  const g = rng() < 0.5 ? "L" : "P";
  const fam = parent.gender === "L" && ["batak", "tionghoa"].includes(s.ethnic) ? parent.name.split(" ").slice(-1)[0] : null;
  const name = uniqueName(s, () => (fam ? `${pick(rng, ETHNIC[s.ethnic][g === "L" ? "male" : "female"])} ${fam}` : makeName(rng, s.ethnic, g)));
  return addPerson(s, rng, { role: "cucu", gender: g, age: 0, rel: 75, name, extra: { parentId: parent.id, parentName: parent.name } });
}

/** Yearly relationship upkeep. */
export function relationsYear(s, rng = Math.random) {
  const sp = people(s, "pasangan")[0];
  const pc = people(s, "pacar")[0];
  const love = sp ?? pc;
  if (sp) sp.married = (sp.married ?? 0) + 1;
  if (love) {
    // distance makes it harder; chemistry makes it easier
    if (love.city && love.city !== s.place && !s.touched?.[love.id]) love.rel = clamp(love.rel - rint(rng, 3, 8));
    love.rel = clamp(love.rel + Math.round(((love.compat ?? 60) - 55) / 20));
    // a rich partner spoils you, a little
    if (love.rich && chance(rng, 0.5)) { const n = rint(rng, 5, 40) * 1e6; earn(s, n); log(s, `${love.name} memberimu hadiah ${pick(rng, ["jam tangan", "liburan singkat", "tas baru", "transfer"])} senilai ${fmt(n)}.`, "good"); }
    // partners can cheat too
    if (!love.open && (love.loyal ?? 70) < 45 && love.rel < 55 && chance(rng, 0.12)) {
      love.cheated = true;
      s.queue.push({ id: "dikhianati", ctx: { pid: love.id, name: love.name }, text: `Kamu menemukan chat mesra di HP ${love.name} dengan orang lain. ${love.name} tidak bisa mengelak.`, choices: ["Maafkan, beri kesempatan kedua", "Akhiri hubungan", "Balas dengan diam dan menjauh"] });
    }
  }
  // enemies make trouble
  for (const e of people(s, "musuh")) {
    if (chance(rng, 0.25)) log(s, `${e.name} menyebarkan gosip tentangmu. ${bump(s, { nama: -2, bahagia: -1 })}`, "bad");
    else if (s.job && chance(rng, 0.15) && e.prevRole === "rekan") { s.job.perf = clamp(s.job.perf - 6); log(s, `${e.name} melaporkan kesalahanmu ke atasan. Kinerjamu tercoreng.`, "bad"); }
  }
  // best friends stay close
  for (const b of s.people.filter((p) => p.bestie && p.alive)) b.rel = clamp(b.rel + 1);
  // estranged family: no contact, no drift
  for (const p of s.people.filter((x) => x.estranged)) p.rel = 0;
  // parenting style shapes the children
  const style = s.parenting ?? "demokratis";
  for (const k of people(s, "anak").filter((x) => x.age < 18)) {
    if (style === "otoriter") { k.ilmu = clamp((k.ilmu ?? 50) + 1); k.rel = clamp(k.rel - 1); }
    if (style === "permisif") { k.ilmu = clamp((k.ilmu ?? 50) - 1); k.rel = clamp(k.rel + 1); if (k.age >= 13 && chance(rng, 0.06)) log(s, `${k.name} pulang larut malam tanpa kabar. Pola asuh yang terlalu bebas mulai terasa.`, "bad"); }
  }
}

export const DIKHIANATI = {
  id: "dikhianati",
  choices: [
    { label: "Maafkan, beri kesempatan kedua", run: (s, rng, c) => { const p = s.people.find((x) => x.id === c.pid); if (p) { p.trust = clamp((p.trust ?? 70) - 20); p.loyal = clamp((p.loyal ?? 50) + 20); p.rel = clamp(p.rel + 5); } trait(s, "karma", 2); return log(s, `Kamu memaafkan ${c.name}. Tidak mudah, tapi kalian mencoba lagi. ${bump(s, { bahagia: -6 })}`); } },
    { label: "Akhiri hubungan", run: (s, rng, c) => { const p = s.people.find((x) => x.id === c.pid); if (p) { if (p.role === "pasangan") s.flags.divorced = true; p.role = "mantan"; } return log(s, `Kamu mengakhiri hubungan dengan ${c.name}. Sakit, tapi kamu memilih menghargai diri sendiri. ${bump(s, { bahagia: -10 })}`, "bad"); } },
    { label: "Balas dengan diam dan menjauh", run: (s, rng, c) => { const p = s.people.find((x) => x.id === c.pid); if (p) p.rel = clamp(p.rel - 25); return log(s, `Kamu tidak bilang apa-apa, tapi rumah terasa dingin berbulan-bulan. ${bump(s, { bahagia: -8 })}`, "bad"); } },
  ],
};
