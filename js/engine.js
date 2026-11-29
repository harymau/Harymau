// Game rules: creating a life, advancing a year, actions, jobs, assets, relationships.
// Pure logic on a plain JSON state — no DOM — so it can be tested in Node.
import { chance, clamp, pick, rint, rupiah, weightedPick } from "./util.js";
import { ASSETS, EDU_LABEL, EDU_RANK, ETHNIC, JOBS, MAJORS, PARENT_JOBS, RANKS, SAVINGS_RATE, SCHOOL, jodohWeton, makeName, weton } from "./data.js";
import { uniqueName, STAT_LABEL, repeat, doneThisYear, addDebt, totalDebt, addPerson, bump, childName, currentYear, earn, hasAsset, inSchool, log, netWorth, parents, partner, pay, people, person, sweetheart } from "./core.js";
import { EVENTS, avgWealth, getEvent, retire } from "./events.js";
import { ACTIONS, CATEGORIES, GIGS, gigBoard, doGig, adoptPet, formatFollowers, vicesYear } from "./activities.js";
import { PETS, SKILLS } from "./data.js";

import { flow, LIFESTYLES, pph21, bpjsEmployee, insurancePremium, growPortfolio, lifestyleEffect, setLifestyle, invest, withdraw, toggleInsurance, INVESTMENTS, portfolioValue, emergencyMonths } from "./economy.js";
import * as Biz from "./business.js";
import { runBusinesses, runStaff } from "./business.js";
import { storyFor } from "./stories.js";
import * as Life from "./lifestyle.js";
import { addExtendedFamily, KIN_ROLES, relLabel } from "./kin.js";
import * as Social from "./social.js";
import * as Legacy from "./legacy.js";
import * as Rel from "./relations.js";
import * as Edu from "./edu.js";
import * as Careers from "./careers.js";
import * as Assets from "./assets.js";
import { trait, stat } from "./core.js";
import { CRIMES, crimeOptions, commitCrime, TRIAL, PRISON_ACTIONS, prisonYear, fmtMonths } from "./crime.js";
import * as Crime from "./crime.js";
import * as Health from "./health.js";
import * as Pol from "./politics.js";

export { ACTIONS, CATEGORIES, GIGS, gigBoard, adoptPet, formatFollowers, PETS, SKILLS };
export { Life, Social, Legacy, Edu, Careers, Assets, Crime, Pol, Health };
export { LIFESTYLES, INVESTMENTS, insurancePremium, portfolioValue, emergencyMonths, pph21, CRIMES, crimeOptions, fmtMonths, Biz };
export const ENERGY = 6; // "waktu luang": actions per year

/** Fills fields added in later versions so old saves keep working. */
export function migrate(s) {
  s.skills ??= { musik: 0, bola: 0, masak: 0, seni: 0, kode: 0 };
  s.social ??= { followers: 0 };
  s.docs ??= { sim: false, paspor: false };
  s.stats.penampilan ??= 55;
  s.stats.karisma ??= 50;
  s.debts ??= [];
  s.lifestyle ??= "sederhana";
  s.portfolio ??= {};
  s.businesses ??= [];
  s.staff ??= [];
  s.records ??= [];
  s.items ??= [];
  s.hobbies ??= {};
  s.traits ??= { karma: 50, kesuburan: 60, tekad: 50, disiplin: 50, ketenaran: 0, reputasiJalanan: 0 };
  s.lifeStats ??= {};
  s.orient ??= "lawan";
  s.country ??= "Indonesia";
  s.citizenship ??= "WNI";
  s.dynasty ??= { name: s.name.split(" ").slice(-1)[0], generation: 1, lineage: [] };
  Social.ensureSchool(s);
  if (s.alive && (s.edu.current?.stage ?? null) !== s.school.stage) Social.syncSchool(s);
  if (!s.flags.kin && s.people.some((p) => p.role === "ayah")) {
    // saves from before grandparents/uncles/cousins existed
    const atBirth = (role, d) => { const p = s.people.find((x) => x.role === role); return p?.alive ? p.age - s.age : d; };
    addExtendedFamily(s, Math.random, [atBirth("ayah", 30), atBirth("ibu", 27)]);
  }
  if (s.debt > 0) { addDebt(s, { type: "pinjol", label: "Pinjol", amount: s.debt, rate: 0.5 }); s.debt = 0; }
  return s;
}
const fmt = rupiah;

// ============================ New life ============================
export function newLife(opts = {}, rng = Math.random) {
  const ethnic = opts.ethnic ?? pick(rng, Object.keys(ETHNIC));
  const e = ETHNIC[ethnic];
  const gender = opts.gender ?? (rng() < 0.5 ? "L" : "P");
  const place = opts.place ?? pick(rng, e.places);
  const birthYear = opts.birthYear ?? new Date().getFullYear();
  const birthDate = new Date(Date.UTC(birthYear, rint(rng, 0, 11), rint(rng, 1, 28)));
  const w = weton(birthDate);

  const s = {
    v: 1,
    name: "",
    gender,
    ethnic,
    place,
    birthYear,
    birthDate: birthDate.toISOString().slice(0, 10),
    weton: w,
    age: 0,
    alive: true,
    cause: null,
    stats: { sehat: rint(rng, 72, 100), bahagia: rint(rng, 65, 95), ilmu: rint(rng, 25, 70), penampilan: rint(rng, 25, 92), karisma: rint(rng, 20, 80), nama: 50 },
    debts: [],
    money: 0,
    debt: 0, // high-interest (pinjol)
    loan: 0, // bank credit for houses/vehicles
    pension: 0,
    people: [],
    edu: { level: "none", current: null, major: null },
    skills: { musik: 0, bola: 0, masak: 0, seni: 0, kode: 0 },
    social: { followers: 0 },
    docs: { sim: false, paspor: false },
    job: null,
    assets: [],
    sick: null,
    pregnant: false,
    flags: {},
    seen: {},
    touched: {},
    energy: ENERGY,
    queue: [],
    log: [],
  };

  const ayahJob = pick(rng, PARENT_JOBS.filter((j) => !["ibu rumah tangga", "bidan"].includes(j.title)));
  const ibuJob = pick(rng, PARENT_JOBS);
  const fam = e.family.length ? pick(rng, e.family) : null;
  const ayahName = ethnic === "bali" ? makeName(rng, ethnic, "L", rint(rng, 0, 3)) : fam && ethnic !== "minang" ? `${pick(rng, e.male)} ${fam}` : makeName(rng, ethnic, "L");
  addPerson(s, rng, { role: "ayah", gender: "L", age: rint(rng, 24, 38), rel: rint(rng, 65, 90), name: ayahName, extra: { job: ayahJob.title, wealth: ayahJob.wealth } });
  addPerson(s, rng, { role: "ibu", gender: "P", age: rint(rng, 21, 34), rel: rint(rng, 70, 95), extra: { job: ibuJob.title, wealth: ibuJob.wealth } });
  const older = rint(rng, 0, 3);
  for (let i = 0; i < older; i++) {
    const g = rng() < 0.5 ? "L" : "P";
    const nm = uniqueName(s, () => (ethnic === "bali" ? makeName(rng, ethnic, g, i) : fam && ["batak", "tionghoa"].includes(ethnic) ? `${pick(rng, e[g === "L" ? "male" : "female"])} ${fam}` : makeName(rng, ethnic, g)));
    addPerson(s, rng, { role: "saudara", gender: g, age: rint(rng, 1 + i * 2, 3 + i * 3), rel: rint(rng, 50, 85), name: nm });
  }
  if (opts.name) s.name = opts.name;
  else s.name = uniqueName({ people: s.people }, () => (ethnic === "bali" ? makeName(rng, ethnic, gender, older) : fam && ["batak", "tionghoa"].includes(ethnic) ? `${pick(rng, e[gender === "L" ? "male" : "female"])} ${fam}` : makeName(rng, ethnic, gender)));

  const [ay, ib] = parents(s);
  const kin = addExtendedFamily(s, rng, [ay.age, ib.age]);
  s.traits = { karma: 50, kesuburan: rint(rng, 35, 95), tekad: rint(rng, 25, 75), disiplin: rint(rng, 25, 75), ketenaran: 0, reputasiJalanan: 0 };
  s.orient = opts.orient ?? "lawan";
  s.country = "Indonesia";
  s.citizenship = "WNI";
  s.lifeStats = {};
  s.flags.poorStart = avgWealth(s) < 0.85;
  s.dynasty = opts.dynasty ?? { name: s.name.split(" ").slice(-1)[0], generation: 1, lineage: [] };
  if (opts.challenge) s.challenge = { id: opts.challenge, met: [] };
  log(s, `Kamu lahir di ${place} sebagai anak ${gender === "L" ? "laki-laki" : "perempuan"} keluarga ${e.label}, pada hari ${w.name} (neptu ${w.neptu}). Namamu ${s.name}.`, "big");
  log(s, `Ayahmu ${ay.name} (${ay.age} th) bekerja sebagai ${ay.job}; ibumu ${ib.name} (${ib.age} th) ${ib.job === "ibu rumah tangga" ? "ibu rumah tangga" : `bekerja sebagai ${ib.job}`}.${older ? ` Kamu anak ke-${older + 1} dari ${older + 1} bersaudara.` : " Kamu anak pertama."}`);
  const gp = kin.filter((p) => ["kakek", "nenek"].includes(p.role));
  if (gp.length) log(s, `${gp.length === 4 ? "Keempat" : gp.length === 1 ? "Satu" : gp.length === 2 ? "Dua" : "Tiga"} kakek-nenekmu masih ada dan langsung datang menjengukmu. Kamu juga punya ${kin.filter((p) => ["paman", "bibi"].includes(p.role)).length} paman/bibi dan ${kin.filter((p) => p.role === "sepupu").length} sepupu.`);
  if (ethnic === "bali") log(s, "Namamu mengikuti urutan kelahiran khas Bali.");
  return s;
}

// ============================ Built-in milestone events ============================
const BUILTIN = [
  {
    id: "lulus_sma",
    text: (s) => `Kamu lulus ${SCHOOL.sma.label}! Nilai rata-rata ijazahmu ${Math.round(60 + s.stats.ilmu * 0.38)}. Langkah selanjutnya?`,
    choices: [
      { label: "Kuliah: ikut seleksi masuk PTN", run: (s) => { s.queue.unshift(makeItem(s, getDef("pilih_jurusan"), {}, Math.random)); return log(s, "Kamu mendaftar seleksi masuk perguruan tinggi."); } },
      { label: "Langsung kerja", run: (s) => log(s, `Kamu memutuskan langsung mencari kerja. Cek tab Kerja. ${bump(s, { nama: 1 })}`) },
      { label: "Ikut pelatihan kerja (BLK)", run: (s) => log(s, `Kamu ikut pelatihan las & listrik di Balai Latihan Kerja. ${bump(s, { ilmu: 6, nama: 2 })}`) },
      { label: "Merantau ke kota besar", run: (s, rng) => { const from = s.place; s.place = pick(rng, ["Jakarta", "Surabaya", "Batam", "Medan", "Makassar"].filter((x) => x !== from)); s.flags.rantau = from; return log(s, `Kamu merantau dari ${from} ke ${s.place} dengan bekal tas ransel dan doa orang tua. ${bump(s, { bahagia: 2, nama: 2 })}`, "big"); } },
    ],
  },
  {
    id: "pilih_jurusan",
    text: () => "Pilih jurusan kuliah. Nilai seleksi menentukan apakah kamu diterima di PTN (murah) atau kampus swasta (lebih mahal).",
    choices: MAJORS.map((m) => ({
      label: m.label,
      run: (s, rng) => {
        const adm = Social.admissionBonus(s);
        const score = s.stats.ilmu + rint(rng, -8, 8) + adm.score;
        const ptn = score >= m.minIlmu;
        const kip = ptn && ((s.stats.ilmu >= 80 && avgWealth(s) < 1.1) || adm.scholarship);
        const fee = kip ? 0 : ptn ? rint(rng, 5, 12) * 1e6 : rint(rng, 14, 28) * 1e6 * (m.id === "kedokteran" ? 4 : 1);
        if (!ptn && m.id === "kedokteran" && avgWealth(s) < 1.3 && s.money < 50e6) {
          return log(s, "Kamu tidak lolos Kedokteran PTN, dan biaya kedokteran swasta terlalu mahal bagi keluargamu. Coba jurusan lain tahun depan atau kerja dulu.", "bad");
        }
        s.edu.current = { stage: "kuliah", yearsLeft: m.years ?? 4, major: m.id, campus: ptn ? "PTN" : "swasta", fee };
        const via = adm.score && ptn ? ` Prestasi${adm.rec ? " dan surat rekomendasi wali kelasmu" : "mu"} di sekolah ikut membantu (jalur prestasi).` : "";
        const out = log(s, `${ptn ? "Selamat! Kamu diterima" : "Kamu tidak lolos PTN, jadi masuk"} jurusan ${m.label} di kampus ${ptn ? "negeri" : "swasta"}.${via}${kip ? ` Kamu juga dapat beasiswa${adm.scholarship ? " prestasi" : " KIP Kuliah"}: kuliah gratis!` : ` Biaya kuliah ${fmt(fee)}/tahun.`}`, ptn ? "big" : "neutral");
        Social.syncSchool(s, rng);
        return out;
      },
    })),
  },
];

const getDef = (id) => BUILTIN.find((b) => b.id === id) ?? ({ dikhianati: Rel.DIKHIANATI, wawancara: INTERVIEW, tawaran_kerja: OFFER, penyelidikan: Crime.INVESTIGATION, operasi: Health.SURGERY, kontroversi: Pol.CONTROVERSY }[id] ?? null) ?? (id === TRIAL.id ? TRIAL : getEvent(id));

function makeItem(s, def, ctx, rng) {
  return { id: def.id, icon: def.icon, ctx, text: def.text(s, ctx), choices: def.choices.map((c) => c.label) };
}

// ============================ Year advance ============================
export function ageUp(s, rng = Math.random) {
  if (!s.alive) throw new Error("dead");
  if (s.queue.length) throw new Error("pending choice");
  migrate(s);
  delete s._scale;
  s.age += 1;

  agePeople(s, rng);
  Social.networkYear(s);
  yearlyTraits(s, rng);
  s.crisis = s.crisis ? chance(rng, 0.35) : chance(rng, 0.03);
  if (s.crisis && s.age >= 16) log(s, "Krisis ekonomi melanda: harga-harga naik, banyak usaha sepi, dan pasar saham anjlok.", "bad");
  Rel.relationsYear(s, rng);
  if (s.pregnant) birthOfChild(s, rng);
  const wasInPrison = !!s.prison;
  if (wasInPrison) prisonYear(s, rng);
  else { prisonYear(s, rng); Social.schoolYear(s, rng); schooling(s, rng); Social.syncSchool(s, rng); } // prisonYear also handles fugitives
  finances(s, rng);
  health(s, rng);
  Health.healthYear(s, rng, flow);
  s.energy = ENERGY;
  s.used = {};
  if (!s.alive) return s;
  if (!s.prison && !wasInPrison) randomEvents(s, rng);
  s.touched = {};
  cleanupPeople(s);
  checkDeath(s, rng);
  return s;
}

function yearlyTraits(s, rng) {
  // fame fades unless kept up; followers keep a floor under it
  const f = s.social?.followers ?? 0;
  const floor = f >= 1e6 ? 70 : f >= 1e5 ? 45 : f >= 1e4 ? 20 : 0;
  s.traits.ketenaran = Math.max(floor, Math.round((s.traits.ketenaran ?? 0) * 0.92));
  if (s.prison && !s.prison.counted) { s.prison.counted = true; stat(s, "jailed"); trait(s, "reputasiJalanan", 8); }
  if (s.job) s.flags.lastJob = s.job.title;
  Legacy.yearlyLegacy(s);
  if (Legacy.trackChallenge(s)) {
    const c = Legacy.CHALLENGES.find((x) => x.id === s.challenge.id);
    log(s, `🏆 Tantangan "${c.label}" selesai!`, "big");
  }
}

function agePeople(s, rng) {
  for (const p of s.people) {
    if (!p.alive) continue;
    p.age += 1;
    if (!s.touched[p.id] && ["teman", "pacar", "pasangan", "saudara", "anak", "ayah", "ibu", "peliharaan", ...KIN_ROLES].includes(p.role)) p.rel = clamp(p.rel - rint(rng, 0, 3));
    if (p.role === "peliharaan") {
      if (!s.touched[p.id] && p.rel < 35 && chance(rng, 0.3)) { p.lifespan -= 1; log(s, `${p.name} kurang terurus: makannya tidak teratur dan jarang diajak main. Kondisinya menurun.`, "bad"); }
      if (p.age >= p.lifespan) personDies(s, p, rng);
      continue;
    }
    if (["saudara", "teman", "anak", "pasangan", "sepupu", "sekelas"].includes(p.role) && !p.salary && p.age >= 20 && p.age < 60 && chance(rng, 0.4)) {
      const j = pick(rng, JOBS.filter((x) => x.salary < 12e6 && !x.viral && !x.campaign && !x.term));
      p.job = j.title;
      p.salary = Math.round(j.salary * (0.8 + rng() * 0.5));
    }
    if (p.salary && p.age >= 60 && p.role !== "pasangan") { p.job = "pensiunan"; p.salary = Math.round(p.salary * 0.3); }
    if (p.role === "anak") {
      p.ilmu = clamp((p.ilmu ?? 50) + rint(rng, -2, 3));
      if (p.age === 7) log(s, `${p.name} mulai masuk SD.`, "good");
      if (p.age === 18) log(s, p.ilmu >= 65 ? `${p.name} lulus SMA dan diterima di perguruan tinggi negeri! ${bump(s, { bahagia: 8, nama: 3 })}` : `${p.name} lulus SMA dan mulai mencari kerja.`, p.ilmu >= 65 ? "big" : "good");
    }
    const frailty = p.age > 62 ? Math.pow((p.age - 62) / 38, 3) * 0.55 - (p.health ?? 0) / 300 : p.age > 45 ? 0.002 : 0.0004;
    if (chance(rng, Math.max(0, frailty)) || p.age > 106) personDies(s, p, rng);
  }
  // breakups that happen on their own
  const pc = sweetheart(s);
  if (pc && pc.rel < 18) { pc.role = "mantan"; log(s, `${pc.name} memutuskan hubungan kalian. ${bump(s, { bahagia: -10 })}`, "bad"); }
  const sp = partner(s);
  if (sp && sp.rel < 10 && chance(rng, 0.5)) { sp.role = "mantan"; log(s, `Pernikahanmu dengan ${sp.name} berakhir dengan perceraian. ${bump(s, { bahagia: -18, nama: -4 })}`, "bad"); }
  // teen siblings can bring younger siblings into the family early on
  if (s.age >= 1 && s.age <= 10 && parents(s).length === 2 && parents(s)[1].age < 40 && chance(rng, 0.08)) {
    const g = rng() < 0.5 ? "L" : "P";
    const order = people(s, "saudara").length + 1;
    const fam = s.name.split(" ").slice(-1)[0];
    const gen = () => (s.ethnic === "bali" ? makeName(rng, "bali", g, order) : ["batak", "tionghoa"].includes(s.ethnic) ? `${pick(rng, ETHNIC[s.ethnic][g === "L" ? "male" : "female"])} ${fam}` : makeName(rng, s.ethnic, g));
    // don't give the baby the same given name as someone already in the family
    const taken = new Set([s.name, ...s.people.map((p) => p.name)].map((n) => n.split(" ").filter((w) => !["I", "Ni", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"].includes(w))[0]));
    let nm = gen();
    for (let i = 0; i < 12 && taken.has(nm.split(" ").filter((w) => !["I", "Ni", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"].includes(w))[0]); i++) nm = gen();
    const a = addPerson(s, rng, { role: "saudara", gender: g, age: 0, rel: 70, name: nm });
    log(s, `Kamu punya adik baru: ${a.name}. ${bump(s, { bahagia: 4 })}`, "big");
  }
}

function personDies(s, p, rng) {
  p.alive = false;
  if (p.role === "peliharaan") {
    log(s, `${p.job} kesayanganmu, ${p.name}, mati di usia ${p.age} tahun. Kamu menguburnya di halaman belakang. ${bump(s, { bahagia: -6 })}`, "bad");
    return;
  }
  const kinTxt = relLabel(s, p);
  const roleTxt = kinTxt ? `${kinTxt.split(" · ")[0]}mu` : { ayah: "Ayahmu", ibu: "Ibumu", saudara: "Saudaramu", pasangan: "Pasanganmu", anak: "Anakmu", teman: "Temanmu", pacar: "Kekasihmu", atasan: "Atasanmu", rekan: "Rekan kerjamu" }[p.role] ?? "Kenalanmu";
  const hit = { ayah: -15, ibu: -15, pasangan: -22, anak: -28, saudara: -10, pacar: -12, kakek: -7, nenek: -7, paman: -4, bibi: -4, sepupu: -4 }[p.role] ?? -3;
  log(s, `${roleTxt} ${p.name} meninggal dunia di usia ${p.age} tahun. Tahlilan/doa bersama diadakan dan tetangga datang melayat. ${bump(s, { bahagia: hit })}`, "bad");
  if ((p.role === "ayah" || p.role === "ibu") && (p.wealth ?? 0) >= 1 && s.age >= 15 && !p.estranged) {
    const heirs = 1 + people(s, "saudara").length;
    const amt = Math.round((rint(rng, 15, 120) * 1e6 * p.wealth) / heirs);
    earn(s, amt);
    log(s, `Kamu menerima warisan ${fmt(amt)} setelah dibagi dengan saudara.`, "good");
  }
}

function birthOfChild(s, rng) {
  s.pregnant = false;
  const g = rng() < 0.5 ? "L" : "P";
  const k = addPerson(s, rng, { role: "anak", gender: g, age: 0, rel: 90, name: childName(s, rng, g), extra: { ilmu: 45 + rint(rng, 0, 20) } });
  log(s, `Anakmu lahir! ${g === "L" ? "Laki-laki" : "Perempuan"}, diberi nama ${k.name}. Diadakan syukuran${s.ethnic === "jawa" ? " dan brokohan" : s.ethnic === "bali" ? " dan upacara kelahiran" : ""}. ${bump(s, { bahagia: 14 })}`, "big");
}

function schooling(s, rng) {
  const cur = s.edu.current;
  if (!cur && s.edu.level === "none" && s.age === 7) {
    s.edu.current = { stage: "sd", yearsLeft: SCHOOL.sd.years };
    log(s, `Hari pertama masuk SD! Kamu pakai seragam merah-putih kebesaran. ${bump(s, { bahagia: 2 })}`, "big");
    return;
  }
  if (!cur) return;
  Edu.gradeYear(s, rng);
  if (!s.edu.current) return;
  cur.yearsLeft -= 1;
  bump(s, { ilmu: rint(rng, 1, 4) + ((s.traits?.disiplin ?? 50) >= 65 ? 1 : 0) });
  if (Edu.isPostgrad(cur.stage)) {
    pay(s, cur.fee);
    if (cur.fee) log(s, `Biaya ${Edu.PROGRAM[cur.stage].label} ${fmt(cur.fee)} tahun ini.`);
    bump(s, { ilmu: rint(rng, 2, 4) });
  }
  if (cur.stage === "kuliah") {
    const share = parents(s).length ? Math.min(1, avgWealth(s) * 0.6) : 0;
    const cost = cur.fee + 9.6e6; // tuition + living (kos & makan)
    const yours = Math.round(cost * (1 - share));
    const paid = Math.min(yours, Math.max(0, s.money));
    pay(s, paid);
    if (yours > paid && parents(s).length) {
      parents(s).forEach((p) => (p.rel = clamp(p.rel + 3)));
      log(s, `Biaya kuliah & kos tahun ini ${fmt(cost)}. Uangmu kurang, jadi orang tua ${pick(rng, ["menjual sepetak sawah", "menggadaikan perhiasan", "meminjam ke saudara", "kerja tambahan"])} untuk menutup kekurangannya. ${bump(s, { bahagia: -2 })}`);
    } else if (yours > paid) {
      pay(s, yours - paid);
      log(s, `Biaya kuliah & kos ${fmt(cost)} kamu tanggung sendiri, walau harus berutang.`, "bad");
    } else if (share < 1) log(s, `Biaya kuliah & kos tahun ini ${fmt(cost)}; ${share > 0 ? `orang tua menanggung ${Math.round(share * 100)}%, sisanya kamu bayar` : "kamu bayar sendiri"}.`);
  }
  if (cur.yearsLeft > 0) return;
  // stage finished
  s.edu.current = null;
  if (cur.stage === "sd") {
    s.edu.level = "sd";
    log(s, "Kamu lulus SD dan lanjut ke SMP.", "good");
    s.edu.current = { stage: "smp", yearsLeft: SCHOOL.smp.years };
  } else if (cur.stage === "smp") {
    s.edu.level = "smp";
    log(s, "Kamu lulus SMP dan lanjut ke SMA/SMK.", "good");
    s.edu.current = { stage: "sma", yearsLeft: SCHOOL.sma.years };
  } else if (cur.stage === "sma") {
    s.edu.level = "sma";
    s.queue.push(makeItem(s, getDef("lulus_sma"), {}, rng));
  } else if (Edu.isPostgrad(cur.stage)) {
    Edu.finishProgram(s, cur.stage);
  } else if (cur.stage === "kuliah") {
    s.edu.level = "s1";
    s.edu.major = cur.major;
    const m = MAJORS.find((x) => x.id === cur.major);
    if (cur.major === "kedokteran") { s.edu.certs ??= []; s.edu.certs.push("dokter"); }
    log(s, `Wisuda! Kamu resmi ${cur.major === "kedokteran" ? "dokter (lulus pendidikan profesi)" : `Sarjana ${m.label}`}.${Edu.graduationNote(s, cur)} Orang tua datang berkebaya dan berbatik, foto keluarga dipajang di ruang tamu. ${bump(s, { bahagia: 10, nama: 6 })}`, "big");
  }
}

function independent(s) {
  return (s.age >= 18 && !inSchool(s)) || s.age >= 25;
}

function finances(s, rng) {
  s.ledgerNow ??= {}; // keeps mid-year flows (bonuses, fines, crime) in this year's report
  const lines = [];
  let yearIncome = 0;
  const married = !!partner(s);
  const kidsCount = people(s, "anak").filter((k) => k.age < 22).length;
  // pocket money for kids, mostly spent
  if (s.age >= 7 && s.age < 18 && !s.prison) flow(s, "Uang saku dari orang tua", 12 * rint(rng, 10, 40) * 1000 * avgWealth(s));
  // salary (formal jobs: PPh 21 + BPJS withheld; informal: BPJS mandiri, no withholding)
  if (s.job) {
    const j = JOBS.find((x) => x.id === s.job.id) ?? { id: s.job.id, title: s.job.title, informal: true, noPromo: true };
    const vol = j.volatile ? Math.max(0, 1 + (rng() * 2 - 1) * j.volatile) : 1;
    const partTime = inSchool(s) && !j.viral;
    const abroad = s.country && s.country !== "Indonesia" && !s.job.special ? Pol.COUNTRIES.find((c) => c.id === s.country)?.pay ?? 1 : 1;
    let income = s.job.salary * 12 * vol * (partTime ? 0.5 : 1) * abroad;
    if (j.viral && chance(rng, 0.04 + s.stats.nama / 1500)) {
      income += rint(rng, 5, 60) * 1e6;
      log(s, `Salah satu kontenmu meledak! Brand berebut endorse. ${bump(s, { nama: 6, bahagia: 6 })}`, "big");
    }
    flow(s, partTime ? "Gaji paruh waktu" : j.informal ? "Pendapatan usaha/kerja lepas" : "Gaji", income);
    yearIncome += income;
    if (!j.informal && !partTime) {
      const tax = pph21(income, married, kidsCount);
      const bpjs = bpjsEmployee(s.job.salary);
      flow(s, "PPh 21 (dipotong kantor)", -tax);
      flow(s, "BPJS (potongan gaji)", -bpjs);
      s.jht = (s.jht ?? 0) + bpjs * 0.5 + s.job.salary * 12 * 0.037; // JHT balance: employee 2% + employer 3,7%
      yearIncome -= tax + bpjs;
    }
    s.job.years += 1;
    s.job.perf = clamp(s.job.perf + rint(rng, -8, 8) + (s.stats.ilmu - 50) / 25 + (s.stats.sehat - 50) / 50);
    if (j.sehatCost) bump(s, { sehat: -rint(rng, 0, j.sehatCost) });
    if (j.nama) bump(s, { nama: rint(rng, 0, j.nama) });
    if (!j.noPromo && !j.informal && s.job.perf >= 72 && s.job.rank < Careers.maxRank(j) && s.job.years >= 2 && !Careers.rankBlock(s, j, s.job.rank + 1) && chance(rng, 0.35)) {
      s.job.rank += 1;
      stat(s, "promotions");
      s.job.salary = Math.round(s.job.salary * 1.3);
      s.job.title = Careers.rankTitle(j, s.job.rank);
      s.job.perf = 55;
      log(s, `Kamu naik jabatan menjadi ${s.job.title}! Gaji naik jadi ${fmt(s.job.salary)}/bulan. ${bump(s, { bahagia: 8, nama: 4 })}`, "big");
    } else if (chance(rng, 0.5)) {
      s.job.salary = Math.round(s.job.salary * (1 + rint(rng, 2, 6) / 100));
    }
  }
  // BPJS Kesehatan mandiri for adults without a formal employer (PBI/free for the poor)
  const formal = s.job && !s.job.special && !JOBS.find((x) => x.id === s.job.id)?.informal;
  if (s.age >= 21 && !formal && !s.prison && s.money > 5e6) flow(s, "BPJS Kesehatan mandiri", -(100000 * 12));
  if (s.insurance) flow(s, "Premi asuransi kesehatan", -insurancePremium(s));
  // social media
  if (s.social) {
    if (!s.social.posted) s.social.followers = Math.round(s.social.followers * 0.9);
    s.social.posted = false;
    if (s.job?.id === "kreator" && s.social.followers > 0) yearIncome += flow(s, "Pendapatan konten", Math.round(s.social.followers * 180));
  }
  for (const pet of people(s, "peliharaan")) {
    flow(s, "Biaya peliharaan", -(PETS.find((x) => x.id === pet.species)?.upkeep ?? 0));
    bump(s, { bahagia: 1 });
  }
  if (s.job?.term && s.job.years >= s.job.term) {
    s.job.years = 0;
    if (chance(rng, 0.3 + s.stats.nama / 200)) log(s, `Kamu terpilih kembali untuk periode berikutnya! ${bump(s, { nama: 4, bahagia: 5 })}`, "big");
    else { log(s, `Masa jabatanmu sebagai ${s.job.title} berakhir dan kamu tidak terpilih lagi. ${bump(s, { bahagia: -6 })}`, "bad"); s.job = null; }
  }
  if (s.pension) yearIncome += flow(s, "Uang pensiun", s.pension * 12);
  const sp = partner(s);
  if (sp?.salary) yearIncome += flow(s, "Kontribusi pasangan", sp.salary * 12 * 0.35);
  // assets (upkeep, value change, legacy small businesses)
  for (const a of s.assets) {
    const def = ASSETS.find((x) => x.id === a.id);
    flow(s, "Perawatan aset", -def.upkeep);
    a.value = Math.max(0, Math.round(a.value * (1 - def.depreciate + (rng() - 0.5) * 0.06)));
    if (def.business) yearIncome += flow(s, `Pendapatan ${a.label.toLowerCase()}`, def.business.income * 12 * Math.max(0, 1 + (rng() * 2 - 1) * def.business.volatile));
  }
  // businesses & household staff
  const before = s.money;
  runBusinesses(s, rng);
  yearIncome += Math.max(0, s.money - before);
  runStaff(s, rng);
  if (!s.prison) vicesYear(s, rng, flow);
  Careers.careerYear(s, rng, flow);
  Crime.underworldYear(s, rng);
  Pol.politicsYear(s, rng);
  Pol.fameYear(s, rng);
  Assets.propertyYear(s, rng, flow);
  Assets.vehicleYear(s, rng, flow);
  Assets.collectionYear(s, rng);
  Careers.specialYear(s, rng);
  Life.lifestyleYear(s, rng, flow);
  // cost of living, driven by the chosen lifestyle (none while in prison)
  if (independent(s) && !s.prison) {
    const ls = LIFESTYLES[s.lifestyle ?? "sederhana"];
    const noIncome = yearIncome <= 0 && !s.pension && !sp?.salary;
    const living = s.country && s.country !== "Indonesia" ? Pol.COUNTRIES.find((c) => c.id === s.country)?.cost ?? 1 : 1;
    const base = living * (noIncome ? 12 * ((parents(s).length ? 0.4e6 : 0.9e6) + kidsCount * 0.6e6) : 12 * (2.1e6 + kidsCount * 0.9e6 + (sp && !sp.salary ? 1.2e6 : 0)));
    const cost = base * (noIncome ? 1 : ls.base) + Math.max(0, yearIncome - base) * (noIncome ? 0 : ls.share);
    flow(s, `Biaya hidup (${noIncome ? (parents(s).length ? "menumpang orang tua" : "seadanya") : ls.label.toLowerCase()})`, -cost);
    if (!noIncome) lifestyleEffect(s);
  }
  // debts
  for (const d of s.debts ?? []) {
    const years = s.age - d.since;
    if (d.rate) { const i = Math.round(d.amount * d.rate); d.amount += i; s.ledgerNow["Bunga utang (bertambah)"] = (s.ledgerNow["Bunga utang (bertambah)"] ?? 0) - i; }
    if (["bank", "koperasi", "gadai"].includes(d.type) && s.money > 0) {
      const inst = Math.min(d.amount, Math.round(d.amount * 0.3), s.money);
      flow(s, "Cicilan pinjaman", -inst);
      d.amount -= inst;
    }
    if (d.type === "pinjol" && d.amount > 0) {
      log(s, `Utang pinjol membengkak jadi ${fmt(d.amount)}. Debt collector menelepon keluarga dan temanmu. ${bump(s, { bahagia: -6, nama: -4 })}`, "bad");
      parents(s).forEach((x) => (x.rel = clamp(x.rel - 4)));
      if (years >= 2 && !s.flags.blacklist) { s.flags.blacklist = true; log(s, "Namamu masuk daftar hitam kredit. Bank tidak akan memberimu pinjaman.", "bad"); }
    }
    if (d.type === "warung" && years >= 1) log(s, `Ibu warung mulai menagih kasbon ${fmt(d.amount)} di depan tetangga. ${bump(s, { nama: -3 })}`, "bad");
    if (d.type === "orang" && years >= 1) {
      const lender = person(s, d.lender);
      if (lender?.alive) { lender.rel = clamp(lender.rel - 6); if (years >= 2) log(s, `${lender.name} menanyakan utang ${fmt(d.amount)} yang belum kamu bayar.`, "bad"); }
    }
    if (d.type === "gadai" && years >= 2 && d.amount > 0) {
      const i = s.assets.findIndex((a) => a.uid === d.collateral);
      if (i >= 0) { log(s, `Gadaian tidak ditebus, ${s.assets[i].label} dilelang pegadaian.`, "bad"); s.assets.splice(i, 1); }
      d.amount = 0;
    }
  }
  if (s.debts) s.debts = s.debts.filter((d) => d.amount > 0);
  if (s.loan > 0) {
    const inst = Math.min(s.loan, Math.round(s.loan * 0.2 + s.loan * 0.09));
    flow(s, "Cicilan kredit aset", -inst);
    s.loan = Math.max(0, Math.round(s.loan * 0.8));
    if (s.loan < 1e5) s.loan = 0;
  }
  growPortfolio(s, rng);
  if (s.money > 0) flow(s, "Bunga tabungan", s.money * SAVINGS_RATE);
  else if (s.money < 0) {
    flow(s, "Bunga saldo minus", s.money * 0.06);
    bump(s, { bahagia: -4 });
    log(s, `Saldo minus ${fmt(-s.money)}: kamu terpaksa gali lubang tutup lubang.`, "bad");
  }
  // Insolvency: assets and investments are liquidated, the rest is settled through mediation.
  const owed = Math.max(0, -s.money) + (s.debts ?? []).reduce((t, d) => t + d.amount, 0);
  const cap = Math.max(60e6, (s.job?.salary ?? 2e6) * 18);
  if (owed > cap) {
    for (const a of [...s.assets]) { flow(s, "Likuidasi aset", Math.round(a.value * 0.8)); s.assets.splice(s.assets.indexOf(a), 1); }
    for (const k of Object.keys(s.portfolio ?? {})) { flow(s, "Likuidasi investasi", s.portfolio[k]); s.portfolio[k] = 0; }
    for (const d of s.debts) { if (s.money <= 0) break; const q = Math.min(d.amount, s.money); flow(s, "Pelunasan utang", -q); d.amount -= q; }
    s.debts = s.debts.filter((d) => d.amount > 0);
    const left = Math.max(0, -s.money) + s.debts.reduce((t, d) => t + d.amount, 0);
    if (left > cap) { s.money = -Math.round(cap / 2); s.debts = []; }
    log(s, `Kamu bangkrut. Aset dan investasi dijual, sisa utang dirundingkan lewat mediasi keluarga. ${bump(s, { bahagia: -12, nama: -8 })}`, "bad");
  }
  const items = s.ledgerNow;
  s.ledger = { year: currentYear(s), items };
  delete s.ledgerNow;
  const net = Object.values(items).reduce((t, v) => t + v, 0);
  if (s.age >= 18 && Object.keys(items).length) log(s, `Arus kas tahun ini: ${net >= 0 ? "+" : "-"}${fmt(Math.abs(net))} (detail di tab Harta → Keuangan).`, net >= 0 ? "neutral" : "bad");
}

const ILLNESS = [
  { name: "tifus", minAge: 5, sev: 6 }, { name: "maag akut", minAge: 15, sev: 4 }, { name: "tipes kambuh", minAge: 15, sev: 5 },
  { name: "darah tinggi", minAge: 38, sev: 5 }, { name: "diabetes", minAge: 40, sev: 6 }, { name: "asam urat", minAge: 35, sev: 3 },
  { name: "sakit jantung", minAge: 50, sev: 10 }, { name: "gejala stroke ringan", minAge: 55, sev: 12 },
];

function health(s, rng) {
  if (s.age >= 30) bump(s, { sehat: -rint(rng, 0, 1 + Math.floor((s.age - 30) / 12)) });
  else bump(s, { sehat: rint(rng, 0, 2) });
  bump(s, { bahagia: Math.round((55 - s.stats.bahagia) * 0.12) });
  if (s.age >= 35) bump(s, { penampilan: -rint(rng, 0, s.age >= 55 ? 2 : 1) });
  if (s.age >= 13 && s.age <= 18) bump(s, { penampilan: rint(rng, -2, 3) }); // puberty is a lottery
  if (s.age > 65) bump(s, { ilmu: -rint(rng, 0, 2) });
  if (s.sick && s.age < 18 && parents(s).length) {
    log(s, `Orang tuamu membawamu ke puskesmas dan ${s.sick.name}-mu sembuh. ${bump(s, { sehat: -2 })}`, "good");
    s.sick = null;
  } else if (s.sick && s.sick.sev <= 6 && chance(rng, 0.4)) {
    log(s, `${s.sick.name[0].toUpperCase() + s.sick.name.slice(1)} yang kamu derita sembuh dengan sendirinya.`, "good");
    s.sick = null;
  } else if (s.sick) {
    bump(s, { sehat: -s.sick.sev, bahagia: -2 });
    log(s, `Penyakit ${s.sick.name}-mu belum diobati dan makin parah. Coba berobat.`, "bad");
  } else if (chance(rng, 0.03 + Math.max(0, s.age - 35) / 900 + (60 - s.stats.sehat) / 1200)) {
    const ill = pick(rng, ILLNESS.filter((i) => s.age >= i.minAge)) ?? ILLNESS[0];
    s.sick = { name: ill.name, sev: ill.sev };
    log(s, `Kamu didiagnosis ${ill.name}. ${bump(s, { sehat: -ill.sev, bahagia: -3 })}`, "bad");
  }
}

function eligible(s, e) {
  if (s.age < (e.minAge ?? 0) || s.age > (e.maxAge ?? 200)) return false;
  if (e.once && s.seen[e.id]) return false;
  if (e.when && !e.when(s)) return false;
  if (e.season && Pol.currentSeason()?.id !== e.season) return false;
  return true;
}

function randomEvents(s, rng) {
  const n = chance(rng, 0.9) ? (chance(rng, 0.45) ? 2 : 1) : 0;
  const used = new Set();
  for (let i = 0; i < n; i++) {
    const pool = EVENTS.filter((e) => !used.has(e.id) && eligible(s, e));
    const e = weightedPick(rng, pool, (x) => x.weight ?? 1);
    if (!e) break;
    used.add(e.id);
    if (e.once) s.seen[e.id] = true;
    if (e.auto) e.auto(s, rng);
    else {
      const ctx = e.prepare ? e.prepare(s, rng) : {};
      s.queue.push(makeItem(s, e, ctx, rng));
    }
  }
}

/** Resolves the first pending choice. Returns the outcome text. */
export function choose(s, index, rng = Math.random) {
  const item = s.queue.shift();
  if (!item) throw new Error("no pending choice");
  const def = getDef(item.id);
  const c = def.choices[index];
  if (!c) throw new Error("bad choice");
  const out = c.run(s, rng, item.ctx) ?? "";
  if (s.flags.retry) { delete s.seen[s.flags.retry]; delete s.flags.retry; }
  cleanupPeople(s);
  if (s.stats.sehat <= 0) die(s, "luka dan sakit yang terlalu berat");
  return out;
}

function checkDeath(s, rng) {
  if (s.stats.sehat <= 0) return die(s, s.cause ? s.cause : (s.chronic ?? []).length && s.age > 50 ? `komplikasi ${s.chronic[0]}` : s.sick ? `komplikasi ${s.sick.name}` : "kondisi tubuh yang terus melemah");
  const base = s.age < 50 ? 0.0007 : Math.pow((s.age - 50) / 50, 4) * 0.7;
  const p = base * (1.7 - s.stats.sehat / 100) + (hasAsset(s, "motor") && s.age > 16 ? 0.0006 : 0);
  if (s.age >= 116 || chance(rng, p)) {
    const cause = s.age >= 70 ? pick(rng, ["usia lanjut, dengan tenang dalam tidur", "usia lanjut, dikelilingi keluarga"]) : s.sick ? `komplikasi ${s.sick.name}` : pick(rng, ["kecelakaan lalu lintas", "serangan jantung mendadak"]);
    die(s, cause);
  }
}

export function die(s, cause) {
  if (!s.alive) return;
  s.alive = false;
  s.cause = cause;
  s.queue = [];
  log(s, `Kamu meninggal dunia di usia ${s.age} tahun karena ${cause}.`, "big");
}

function cleanupPeople(s) {
  Social.keepColleagues(s);
  // drop crushes that went nowhere, and coworkers once the job ends
  s.people = s.people.filter((p) => !(p.role === "kenalan" && p.rel < 45) && !(["atasan", "rekan"].includes(p.role) && (!s.job || p.jobId !== s.job.id)));
}

// ============================ Actions ============================
const can = (s) => { delete s._scale; return s.alive && !s.queue.length; };

export function availableActions(s) {
  migrate(s);
  if (s.prison) return PRISON_ACTIONS.filter((a) => !a.when || a.when(s)).map((a) => ({ ...a, cat: "lapas" }));
  return [...ACTIONS, ...Health.HEALTH_ACTIONS].filter((a) => s.age >= a.minAge && (!a.maxAge || s.age <= a.maxAge) && (!a.when || a.when(s)));
}

/** How everyday choices shape character: karma, willpower, discipline, fame. */
const ACTION_TRAITS = {
  berbagi: { karma: 4 }, donor: { karma: 3 }, relawan: { karma: 5 }, ibadah: { karma: 1, tekad: 1 }, kerja_bakti: { karma: 2 }, ronda: { disiplin: 1 },
  belajar: { disiplin: 2 }, perpus: { disiplin: 1 }, bolos: { disiplin: -3, karma: -1 }, begadang: { disiplin: -2 }, yoga: { tekad: 2 }, gym: { disiplin: 1, tekad: 1 },
  olahraga: { disiplin: 1 }, diet: { tekad: 2 }, rehab: { tekad: 5 }, selingkuh: { karma: -8 }, psk: { karma: -3 }, balap: { reputasiJalanan: 3 }, miras: { tekad: -1 }, rokok: { tekad: -1 },
  posting: { ketenaran: 1 }, live: { ketenaran: 2 }, endorse: { ketenaran: 2 }, mengaji: { karma: 1, disiplin: 1 }, calistung: { disiplin: 1 },
};

export function doAction(s, id, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const a = availableActions(s).find((x) => x.id === id);
  if (!a) return { ok: false, msg: "Belum bisa dilakukan." };
  if (a.once && doneThisYear(s, a.id)) return { ok: false, msg: "Sudah dilakukan tahun ini. Coba lagi tahun depan." };
  if (a.cost && s.money < a.cost) return { ok: false, msg: `Uangmu kurang (butuh ${fmt(a.cost)}).` };
  if (a.cost) pay(s, a.cost);
  const n = repeat(s, a.id);
  let msg = a.run(s, rng);
  delete s._scale;
  const tr = ACTION_TRAITS[a.id];
  if (tr && n <= 3) { const t = Object.entries(tr).map(([k, v]) => trait(s, k, v, k !== "karma")).filter(Boolean); if (t.length) msg += ` ${t.join(", ")}`; }
  if (n === 3) msg += " (Efeknya makin kecil kalau diulang terus tahun ini.)";
  log(s, msg, "neutral");
  return { ok: true, msg };
}

// ============================ Side gigs ============================
export function gig(s, id, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  if (s.prison) return { ok: false, msg: "Kamu sedang di dalam lapas." };
  migrate(s);
  const g = gigBoard(s).find((x) => x.id === id);
  if (!g || !g.ok) return { ok: false, msg: g?.reason ?? "Tidak tersedia." };
  if (doneThisYear(s, `gig:${id}`)) return { ok: false, msg: "Kerja sampingan ini sudah diambil tahun ini." };
  repeat(s, `gig:${id}`);
  delete s._scale;
  const msg = doGig(s, g, rng);
  log(s, msg, "good");
  return { ok: true, msg };
}

export function adopt(s, id, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  return adoptPet(s, id, rng);
}

// ============================ People ============================
const TALES = ["Malin Kundang", "Timun Mas", "Sangkuriang", "Bawang Merah Bawang Putih", "Si Kancil", "Lutung Kasarung", "Danau Toba", "Keong Mas", "Roro Jonggrang"];

export function personActions(s, p) {
  const L = [];
  const add = (id, label) => L.push({ id, label });
  if (p.role === "peliharaan") {
    add("main_pet", "Ajak main");
    add("makan_pet", "Beri makanan enak (Rp 100 rb)");
    add("vet", "Bawa ke dokter hewan (Rp 300 rb)");
    add("lepas", "Serahkan ke penampungan");
    return L;
  }
  if (s.prison) {
    if (["ayah", "ibu", "pasangan", "anak", "saudara", "teman", "pacar", "kakek", "nenek"].includes(p.role)) { add("ngobrol", "Ngobrol saat jam besuk"); add("curhat", "Curhat saat jam besuk"); }
    return L;
  }
  // Babies and toddlers can't hold a conversation: what they can do depends on their age.
  if (s.age < 2) {
    if (p.age >= 5) add("manja", p.age >= 12 ? "Minta digendong" : "Ajak main cilukba");
    add("senyum", "Senyum & tertawa");
    return L;
  }
  if (s.age < 5) {
    add("manja", ["ayah", "ibu"].includes(p.role) || p.age >= 14 ? "Minta digendong & dipeluk" : "Gelendotan manja");
    if (s.age >= 3) add("ngobrol", "Ngoceh");
    add("main", "Main bareng");
    if (["ayah", "ibu", "saudara", "kakek", "nenek"].includes(p.role) && p.age >= 5) add("ngambek", "Merengek minta sesuatu");
    return L;
  }
  if (p.age < 2) {
    add("timang", "Gendong & ajak bercanda");
    if (s.age >= 15) add("hadiah", "Belikan mainan (Rp 500 rb)");
    return L;
  }
  add("ngobrol", p.age < 5 ? "Ajak ngoceh" : "Ngobrol");
  if (s.age >= 10) add("curhat", "Curhat");
  if (s.age >= 12) add("ajak", "Ajak makan bareng (Rp 150 rb)");
  if (s.age >= 15) add("hadiah", "Beri hadiah (Rp 500 rb)");
  if (s.age >= 18 && s.money >= 1e6 && p.role !== "atasan" && p.age >= 10) add("kasih_uang", "Kasih uang (Rp 1 jt)");
  if (["ayah", "ibu"].includes(p.role)) {

    if (s.age >= 10) add("pijat", "Pijat orang tua");
    if (s.age >= 18) add("liburan_bareng", "Ajak liburan (Rp 5 jt)");
  }
  if (p.role === "saudara" || (p.role === "sepupu" && Math.abs(p.age - s.age) <= 12)) add("main", "Main bareng");
  if (["kakek", "nenek"].includes(p.role) && s.age >= 10) add("pijat", `Pijat ${p.role}`);
  if (p.role === "teman") add("main", "Nongkrong bareng");
  if (hasIncome(p) && s.age >= 6) add("minta_uang", "Minta uang");
  if (hasIncome(p) && s.age >= 17 && !["atasan"].includes(p.role)) add("pinjam", "Pinjam uang (utang)");
  const owe = (s.debts ?? []).find((d) => d.lender === p.id);
  if (owe) add("bayar", `Bayar utang ${fmt(owe.amount)}`);
  if (p.role === "anak") {
    if (p.age < 12) add("main", "Ajak main");
    if (p.age >= 2 && p.age < 9) add("dongeng", "Bacakan dongeng");
    if (p.age >= 6 && p.age <= 17) add("ajari", "Ajari PR");
    if (p.age >= 6 && p.age <= 22) add("jajan", "Kasih uang jajan / kuliah (Rp 1 jt)");
    if (p.age >= 5) add("nasihat", "Beri nasihat");
    if (s.age >= 18 && p.age >= 6) add("liburan_bareng", "Ajak liburan (Rp 5 jt)");
  }
  if (p.role === "sekelas" && !p.alumni && s.edu.current) { add("belajar_bareng", "Belajar bareng"); add("main", "Nongkrong bareng"); }
  if (p.role === "guru" && !p.alumni && s.edu.current) {
    add("tanya_guru", s.edu.current.stage === "kuliah" ? "Konsultasi ke dosen" : "Tanya pelajaran");
    if (s.edu.current.yearsLeft <= 1 && ["sma", "kuliah"].includes(s.edu.current.stage) && !p.recGiven) add("rekomendasi", "Minta surat rekomendasi");
  }
  if (["sekelas", "mantan_rekan", "teman", "sepupu", "paman", "bibi"].includes(p.role) && s.age >= 18 && p.age >= 20 && (p.salary || p.contact) && !(s.flags.ref?.until >= s.age)) add("minta_referensi", "Minta info lowongan / dititipkan");
  if (p.role === "guru") return L.filter((a) => !["ajak", "kasih_uang", "debat", "minta_uang", "pinjam", "main"].includes(a.id));
  if (p.role === "atasan") { add("cari_muka", "Bawakan oleh-oleh & cari perhatian"); add("minta_promosi", "Minta promosi"); }
  if (p.role === "rekan") { add("ngopi", "Ngopi bareng"); add("gosip", "Gosipin kantor"); }
  if (["gebetan", "kenalan"].includes(p.role) && s.age >= 13) { add("pdkt", "PDKT: chat tiap malam"); add("tembak", p.taaruf ? "Lanjut ke tahap kenal lebih jauh" : "Ungkapkan perasaan"); }
  if (p.role === "selingkuhan") { add("kencan", "Ketemuan diam-diam (Rp 250 rb)"); add("putus", "Akhiri hubungan gelap"); return L; }
  if (p.role === "pacar") { add("kencan", "Kencan"); if (s.age >= 18) add("liburan_bareng", "Ajak liburan (Rp 5 jt)"); }
  if ((p.role === "pacar" || (p.role === "gebetan" && p.taaruf)) && s.age >= 19) add("lamar", `Lamar (adat ${ETHNIC[p.ethnic].wedding.name})`);
  if (["pacar", "gebetan"].includes(p.role)) add("weton", "Hitung weton jodoh");
  if (p.role === "pasangan") {
    add("kencan", "Kencan romantis");
    if (!s.flags.bulanMadu) add("bulan_madu", "Bulan madu (Rp 10 jt)");
    else add("liburan_bareng", "Liburan berdua (Rp 5 jt)");
    if (!s.pregnant) add("anak", "Program punya anak");
  }
  if (p.rel < 40 && !["atasan"].includes(p.role)) add("maaf", "Minta maaf");
  // everyday relationship moves
  if (s.age >= 6 && p.age >= 5 && p.role !== "musuh") add("puji", "Puji");
  if (s.age >= 8 && p.age >= 5) add("hina", p.role === "musuh" ? "Balas sindir" : "Sindir / hina");
  const FAMILY = ["ayah", "ibu", "kakek", "nenek", "paman", "bibi", "saudara", "sepupu", "mertua", "ipar", "anak", "cucu"];
  if (FAMILY.includes(p.role) && s.age >= 18 && !(["anak", "cucu"].includes(p.role) && p.age < 18)) add("kunjungi", `Kunjungi${p.city ? ` di ${p.city}` : ""} (Rp 500 rb)`);
  if (["teman", "sekelas"].includes(p.role) && p.rel >= 80 && !p.bestie && s.people.filter((x) => x.bestie && x.alive).length < 2) add("sahabat", "Jadikan sahabat");
  if (["teman", "sekelas", "kenalan"].includes(p.role)) add("unfriend", "Akhiri pertemanan");
  if (p.role === "musuh") add("damai", "Ajak berdamai");
  if (FAMILY.includes(p.role) && s.age >= 18 && !p.estranged) add("putus_keluarga", "Putus hubungan");
  if (p.estranged) add("rekonsiliasi", "Coba berdamai (rekonsiliasi)");
  if (["pacar", "pasangan"].includes(p.role) && p.city && p.city !== s.place) { add("video_call", "Video call (LDR)"); add("kunjungi", `Terbang ke ${p.city} (Rp 2 jt)`); }
  if (["pacar", "pasangan"].includes(p.role) && !p.open && s.age >= 20) add("buka_hubungan", "Usulkan hubungan terbuka");
  if (p.role === "anak" && p.age >= 3 && p.age < 18) add("pola_asuh", `Pola asuh: ${{ otoriter: "tegas", demokratis: "demokratis", permisif: "bebas" }[s.parenting ?? "demokratis"]} (ubah)`);
  if (p.role === "cucu") { if (p.age < 2) add("timang", "Gendong & ajak bercanda"); else add("main", "Ajak main"); if (p.age >= 2 && p.age < 9) add("dongeng", "Bacakan dongeng"); if (p.age >= 6 && p.age <= 22) add("jajan", "Kasih uang jajan (Rp 1 jt)"); }
  if (p.role === "pacar") add("putus", "Putus");
  if (p.role === "pasangan") add("cerai", "Cerai");
  add("debat", "Bertengkar");
  if (p.age < 5) {
    // a toddler can't be argued with, reasoned with or asked for money
    const drop = new Set(["curhat", "debat", "maaf", "nasihat", "kasih_uang", "ajak", "minta_uang", "pinjam"]);
    return L.filter((a) => !drop.has(a.id));
  }
  return L;
}

/** Person interaction with a short narrated scene attached (r.story). */
export function interact(s, pid, act, rng = Math.random) {
  const p = person(s, pid);
  const before = p ? { rel: p.rel, role: p.role, money: s.money, preg: s.pregnant } : null;
  const r = interactCore(s, pid, act, rng);
  if (!r.ok || !p || ["weton", "minta_promosi", "lepas"].includes(act)) return r;
  const ok = ["rekomendasi", "minta_referensi"].includes(act) ? !!r.success : act === "ngambek" ? /menyerah/.test(r.msg) : ["minta_uang", "pinjam"].includes(act) ? s.money > before.money : act === "tembak" ? p.role === "pacar" : act === "anak" ? s.pregnant && !before.preg : act === "lamar" ? p.role === "pasangan" : true;
  r.story = storyFor(s, p, act, { ok, msg: r.msg, relDelta: p.rel - before.rel });
  if (ok && act === "tembak") stat(s, "partners");
  if (ok && act === "lamar") stat(s, "marriages");
  if (act === "kasih_uang" || act === "hadiah") trait(s, "karma", 1);
  return r;
}

function interactCore(s, pid, act, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const p = person(s, pid);
  if (!p || !p.alive) return { ok: false, msg: "Tidak ada." };
  const need = (n) => (s.money < n ? { ok: false, msg: `Uangmu kurang (butuh ${fmt(n)}).` } : null);
  const key = `${p.id}:${act}`;
  if (["minta_uang", "pinjam", "bulan_madu"].includes(act) && doneThisYear(s, key)) return { ok: false, msg: `Kamu sudah ${act === "pinjam" ? "meminjam ke" : "meminta uang ke"} ${p.name} tahun ini.` };
  const times = repeat(s, key);
  let msg;
  const up = (n) => { const v = n > 0 ? Math.round(n * (s._scale ?? 1)) : n; p.rel = clamp(p.rel + v); s.touched[p.id] = true; };
  if (times > 4 && ["ngobrol", "curhat", "nasihat", "gosip", "pdkt"].includes(act)) { delete s._scale; return { ok: true, msg: `${p.name} mulai bosan karena kamu terus-terusan mengajaknya bicara tahun ini.` }; }
  switch (act) {
    case "puji": {
      const ok = chance(rng, 0.65 + (s.stats.karisma - 50) / 200);
      if (ok) { up(rint(rng, 3, 8)); msg = `Kamu memuji ${p.name} ${pick(rng, ["soal penampilannya", "soal kerja kerasnya", "soal masakannya", "soal caranya mendidik anak", "soal selera musiknya"])}. Dia tersipu. ${bump(s, { karisma: 1 })}`; }
      else { up(-2); msg = `Pujianmu ke ${p.name} terdengar seperti basa-basi. Dia cuma tersenyum tipis.`; }
      break;
    }
    case "hina": {
      up(-rint(rng, 10, 25));
      trait(s, "karma", -2);
      if (p.role === "musuh") { msg = `Kamu membalas sindiran ${p.name} di depan banyak orang. ${chance(rng, 0.5) ? `Dia malu dan pergi. ${bump(s, { bahagia: 3 })}` : `Dia balik menyerang dan kamu yang jadi bahan omongan. ${bump(s, { nama: -3 })}`}`; break; }
      msg = `Kamu menyindir ${p.name} soal ${pick(rng, ["penampilannya", "pekerjaannya", "keluarganya", "kebiasaannya"])}. Suasana langsung dingin. ${bump(s, { nama: -1 })}`;
      if (p.rel < 15 && ["teman", "sekelas", "rekan", "kenalan", "ipar", "sepupu"].includes(p.role)) { p.prevRole = p.role; p.role = "musuh"; p.rel = 10; msg += ` ${p.name} sekarang menganggapmu musuh.`; }
      break;
    }
    case "kunjungi": {
      const cost = ["pacar", "pasangan"].includes(p.role) ? 2e6 : 500000;
      const e = need(cost); if (e) return e;
      pay(s, cost); up(rint(rng, 8, 14));
      msg = ["pacar", "pasangan"].includes(p.role) ? `Kamu terbang ke ${p.city} untuk menemui ${p.name}. Rindunya terbayar. ${bump(s, { bahagia: 6 })}` : `Kamu berkunjung ke rumah ${p.name} membawa ${pick(rng, ["buah tangan", "martabak", "kue lapis", "sekotak bakpia"])}. ${p.age >= 60 ? "Dia senang sekali dikunjungi." : "Kalian ngobrol sampai sore."} ${bump(s, { bahagia: 4 })}`;
      break;
    }
    case "sahabat": p.bestie = true; up(5); msg = `Kamu dan ${p.name} resmi jadi sahabat. Tempat cerita apa saja, kapan saja. ${bump(s, { bahagia: 5 })}`; break;
    case "unfriend": p.gone = true; s.people = s.people.filter((x) => !x.gone); trait(s, "karma", -1); return { ok: true, msg: log(s, `Kamu memutuskan pertemanan dengan ${p.name} dan berhenti mengikuti media sosialnya.`) };
    case "damai": if (chance(rng, 0.3 + s.stats.karisma / 250)) { p.role = p.prevRole ?? "kenalan"; p.rel = 40; trait(s, "karma", 3); msg = `Kamu dan ${p.name} akhirnya berdamai. Tidak jadi sahabat, tapi tidak lagi saling sindir. ${bump(s, { bahagia: 3 })}`; } else { up(-3); msg = `${p.name} menolak berdamai. "Telat," katanya.`; } break;
    case "putus_keluarga": p.estranged = true; p.rel = 0; msg = `Kamu memutuskan hubungan dengan ${p.name}. Nomornya kamu blokir, dan kamu tidak datang lagi ke acara keluarga. ${bump(s, { bahagia: -4, nama: -2 })}`; break;
    case "rekonsiliasi": if (chance(rng, 0.35 + s.stats.karisma / 300 + (s.traits?.karma ?? 50) / 400)) { delete p.estranged; p.rel = 40; trait(s, "karma", 4); msg = `Setelah bertahun-tahun, kamu dan ${p.name} duduk bersama dan saling memaafkan. ${bump(s, { bahagia: 8 })}`; } else msg = `${p.name} belum mau bicara denganmu. Mungkin butuh waktu lebih lama.`; break;
    case "video_call": up(rint(rng, 3, 7)); msg = `Kamu dan ${p.name} video call sampai tertidur. Jarak memang berat, tapi masih bisa dijalani. ${bump(s, { bahagia: 2 })}`; break;
    case "buka_hubungan": {
      if (chance(rng, 0.12)) { p.open = true; msg = `${p.name} setuju menjalani hubungan terbuka, dengan aturan yang kalian sepakati berdua.`; }
      else { up(-20); p.trust = clamp((p.trust ?? 70) - 25); msg = `${p.name} tersinggung berat: "Kamu pikir aku apa?" Kepercayaannya padamu turun. ${bump(s, { bahagia: -4 })}`; }
      break;
    }
    case "pola_asuh": {
      const order = ["demokratis", "otoriter", "permisif"];
      s.parenting = order[(order.indexOf(s.parenting ?? "demokratis") + 1) % 3];
      return { ok: true, msg: log(s, `Kamu mengubah pola asuh jadi ${{ otoriter: "tegas: aturan ketat, nilai harus bagus", demokratis: "demokratis: aturan dibicarakan bersama", permisif: "bebas: anak boleh melakukan hampir apa saja" }[s.parenting]}.`) };
    }
    case "belajar_bareng": up(rint(rng, 6, 10)); msg = `Kamu belajar bareng ${p.name} sampai materi yang susah akhirnya masuk. ${bump(s, { ilmu: rint(rng, 2, 3) })}`; break;
    case "tanya_guru": up(rint(rng, 5, 9)); msg = `Kamu bertanya ke ${p.name} soal materi yang belum kamu pahami. ${bump(s, { ilmu: rint(rng, 1, 3) })}`; break;
    case "rekomendasi": {
      if (p.rel >= 70) { p.recGiven = true; s.school.recs = (s.school.recs ?? 0) + 1; up(2); return { ok: true, success: true, msg: log(s, `${p.name} bersedia menulis surat rekomendasi untukmu. Ini bisa membantu seleksi kampus, beasiswa, atau lamaran kerja.`, "good") }; }
      up(-2); return { ok: true, success: false, msg: log(s, `${p.name} belum cukup mengenalmu untuk menulis surat rekomendasi. Coba lebih aktif di kelas dulu.`) };
    }
    case "minta_referensi": {
      if (chance(rng, p.rel / 110)) { s.flags.ref = { name: p.name.split(" ")[0], until: s.age + 1 }; up(-1); return { ok: true, success: true, msg: log(s, `${p.name} siap menitipkan namamu kalau ada lowongan. Lamaran kerjamu tahun ini dan tahun depan lebih berpeluang diterima.`, "good") }; }
      up(-3); return { ok: true, success: false, msg: log(s, `${p.name} bilang di tempatnya sedang tidak ada lowongan.`) };
    }
    case "manja": up(rint(rng, 4, 8)); msg = s.age < 2 ? `${p.name} ${p.age >= 12 ? "menggendongmu sambil bersenandung sampai kamu tertidur" : "main cilukba denganmu sampai kamu tertawa keras"}. ${bump(s, { bahagia: 3 })}` : `Kamu gelendotan manja ke ${p.name}. ${bump(s, { bahagia: 3 })}`; break;
    case "senyum": up(rint(rng, 3, 6)); msg = `Kamu tertawa lebar setiap ${p.name} mengajakmu bercanda. ${bump(s, { bahagia: 2 })}`; break;
    case "timang": up(rint(rng, 5, 10)); msg = `Kamu menggendong ${p.name} dan mengajaknya bercanda sampai dia tertawa. ${bump(s, { bahagia: 3 })}`; break;
    case "ngambek": {
      const want = pick(rng, ["es krim", "mainan di minimarket", "main HP", "balon", "jajan permen"]);
      if (chance(rng, 0.45)) { up(-1); msg = `Kamu merengek minta ${want} sampai guling-guling di lantai. ${p.name} akhirnya menyerah. ${bump(s, { bahagia: 3 })}`; }
      else { up(-3); msg = `Kamu merengek minta ${want}, tapi ${p.name} tetap bilang tidak. Kamu menangis sampai tertidur. ${bump(s, { bahagia: -2 })}`; }
      break;
    }
    case "ngobrol": up(rint(rng, 3, 8)); msg = `Kamu ngobrol panjang dengan ${p.name}. ${bump(s, { bahagia: 2 })}`; break;
    case "curhat": up(rint(rng, 4, 9)); msg = `Kamu curhat ke ${p.name} dan merasa jauh lebih lega. ${bump(s, { bahagia: 4 })}`; break;
    case "ajak": { const e = need(150000); if (e) return e; pay(s, 150000); up(rint(rng, 6, 12)); msg = `Kamu mengajak ${p.name} makan ${pick(rng, ["bakso", "sate padang", "seblak", "pecel lele", "mie ayam", "nasi padang", "gudeg", "coto Makassar"])}. ${bump(s, { bahagia: 3 })}`; break; }
    case "hadiah": { const e = need(500000); if (e) return e; pay(s, 500000); up(rint(rng, 8, 15)); msg = `${p.name} senang sekali dengan hadiahmu.`; break; }
    case "kasih_uang": { const e = need(1e6); if (e) return e; pay(s, 1e6); up(rint(rng, 8, 14)); msg = `Kamu memberi ${p.name} ${fmt(1e6)}. ${bump(s, { nama: 2 })}`; break; }
    case "minta_uang": {
      const parent = ["ayah", "ibu"].includes(p.role);
      const odds = (parent ? 0.25 : 0.08) + p.rel / 250 + (s.stats.karisma - 50) / 300 - (s.age >= 25 && parent ? 0.1 : 0);
      if (chance(rng, odds)) {
        const n = parent
          ? Math.round(rint(rng, 1, 10) * 100000 * (p.wealth ?? 1) * (s.age >= 18 ? 3 : 1))
          : Math.round((income(p) * rint(rng, 5, 25)) / 100 / 1000) * 1000;
        earn(s, n);
        up(parent ? -2 : -5);
        msg = `${p.name} memberimu ${fmt(n)}.`;
      } else {
        up(-6);
        msg = parent ? `${p.name} menolak: "Belajar hemat, Nak."` : `${p.name} menolak: "${pick(rng, ["Aku juga lagi bokek.", "Tanggal tua, maaf ya.", "Kok minta terus sih?", "Nanti ya kalau gajian."])}"`;
      }
      break;
    }
    case "pijat": up(rint(rng, 6, 10)); p.health = (p.health ?? 0) + 2; msg = `Kamu memijat pundak ${p.name} yang pegal. "Pinter kamu, Nak."`; break;
    case "liburan_bareng": { const e = need(5e6); if (e) return e; pay(s, 5e6); up(rint(rng, 15, 22)); msg = `Kamu liburan bareng ${p.name} ke ${pick(rng, ["Jogja", "Bali", "Bandung", "Malang", "Bukittinggi", "Lombok"])}. ${bump(s, { bahagia: 8 })}`; break; }
    case "main": up(rint(rng, 5, 10)); msg = `Kamu ${p.role === "anak" ? "bermain" : "menghabiskan waktu"} bareng ${p.name}. ${bump(s, { bahagia: 4 })}`; break;
    case "pinjam": {
      if ((s.debts ?? []).some((d) => d.lender === p.id)) return { ok: false, msg: `Utangmu ke ${p.name} belum lunas.` };
      if (chance(rng, p.rel / 140 + (s.stats.karisma - 50) / 300 + (s.stats.nama - 50) / 300)) {
        const n = Math.max(500000, Math.round((income(p) * rint(rng, 5, 30)) / 10 / 100000) * 100000);
        earn(s, n);
        addDebt(s, { type: "orang", label: `Pinjaman dari ${p.name}`, amount: n, rate: 0, lender: p.id });
        up(-4);
        msg = `${p.name} meminjamkanmu ${fmt(n)}. Jangan lupa dikembalikan.`;
      } else { up(-8); msg = `${p.name} bilang sedang tidak ada uang.`; }
      break;
    }
    case "bayar": {
      const d = s.debts.find((x) => x.lender === p.id);
      if (!d) return { ok: false, msg: "Tidak ada utang." };
      if (s.money < d.amount) return { ok: false, msg: `Uangmu kurang (butuh ${fmt(d.amount)}).` };
      pay(s, d.amount);
      s.debts = s.debts.filter((x) => x !== d);
      up(8);
      msg = `Kamu melunasi utang ${fmt(d.amount)} ke ${p.name}. ${bump(s, { nama: 3 })}`;
    }
    case "dongeng": up(rint(rng, 6, 10)); p.ilmu = clamp((p.ilmu ?? 50) + 2); msg = `Kamu membacakan dongeng ${pick(rng, TALES)} sampai ${p.name} tertidur. ${bump(s, { bahagia: 3 })}`; break;
    case "ajari": up(rint(rng, 2, 6)); p.ilmu = clamp((p.ilmu ?? 50) + rint(rng, 3, 6)); msg = `Kamu menemani ${p.name} mengerjakan PR ${pick(rng, ["matematika", "IPA", "bahasa Inggris", "IPS"])}.`; break;
    case "jajan": { const e = need(1e6); if (e) return e; pay(s, 1e6); up(rint(rng, 6, 10)); msg = `Kamu memberi ${p.name} uang saku.`; break; }
    case "nasihat": up(rint(rng, 2, 6)); msg = `Kamu menasihati ${p.name} soal ${pick(rng, ["sopan santun", "pentingnya sekolah", "menabung", "menghormati orang tua", "pilih teman"])}.`; break;
    case "cari_muka": { up(rint(rng, 5, 10)); if (s.job) s.job.perf = clamp(s.job.perf + rint(rng, 2, 6)); msg = `Kamu membawakan ${p.name} oleh-oleh ${pick(rng, ["bakpia", "dodol Garut", "bika ambon", "pempek", "kue lapis legit"])}. Dia tersenyum. ${bump(s, { nama: -1 })}`; break; }
    case "minta_promosi": up(0); return work(s, "promosi", rng);
    case "ngopi": up(rint(rng, 5, 10)); if (s.job) s.job.perf = clamp(s.job.perf + 1); msg = `Ngopi sore dengan ${p.name} membuat kerja tim makin kompak. ${bump(s, { bahagia: 2 })}`; break;
    case "gosip": up(rint(rng, 4, 8)); msg = `Kamu dan ${p.name} bergosip soal ${pick(rng, ["siapa yang mau dimutasi", "atasan yang galak", "rekan yang suka telat", "bonus akhir tahun"])}. ${bump(s, { bahagia: 2, nama: -2 })}`; break;
    case "pdkt": up(rint(rng, 5, 11)); msg = `Kamu dan ${p.name} chat sampai jam dua pagi. ${bump(s, { bahagia: 3 })}`; break;
    case "kencan": { const e = need(250000); if (e) return e; pay(s, 250000); up(rint(rng, 7, 13)); msg = `Kamu dan ${p.name} ${pick(rng, ["makan malam di kafe rooftop", "nonton bioskop", "jalan-jalan di alun-alun", "lihat sunset di pantai", "naik bianglala pasar malam"])}. ${bump(s, { bahagia: 5 })}`; break; }
    case "bulan_madu": { const e = need(10e6); if (e) return e; pay(s, 10e6); s.flags.bulanMadu = true; up(20); msg = `Kamu dan ${p.name} berbulan madu di ${pick(rng, ["Bali", "Lombok", "Labuan Bajo", "Raja Ampat"])}. ${bump(s, { bahagia: 12 })}`; break; }
    case "maaf": up(rint(rng, 8, 16)); msg = `Kamu meminta maaf dengan tulus kepada ${p.name}. Hubungan kalian membaik.`; break;
    case "tembak": {
      if (chance(rng, (p.rel - 20) / 70 + s.stats.nama / 500 + (s.stats.penampilan - 50) / 250 + (s.stats.karisma - 50) / 300 + ((p.compat ?? 60) - 60) / 200 - (p.rich ? 0.1 : 0) + (p.rich ? (netWorth(s) > 1e9 ? 0.15 : 0) : 0))) { p.role = "pacar"; up(10); msg = `${p.name} menerima perasaanmu. Kalian resmi bersama! ${bump(s, { bahagia: 10 })}`; }
      else { up(-15); msg = `${p.name} belum bisa menerima. Dekati lagi pelan-pelan. ${bump(s, { bahagia: -6 })}`; }
      break;
    }
    case "lamar": return propose(s, p, rng);
    case "weton": { const j = jodohWeton(s.weton.neptu, p.neptu); return { ok: true, msg: log(s, `Menurut hitungan Primbon, weton kamu (neptu ${s.weton.neptu}) dan ${p.name} (neptu ${p.neptu}) jatuh pada "${j.name}": ${j.text}. Ini tradisi, bukan kepastian.`) }; }
    case "anak": {
      const fem = s.gender === "P" ? s : p;
      const fertile = fem.age <= 44;
      if (fertile && chance(rng, 0.25 + (s.traits?.kesuburan ?? 60) / 200 + (p.fertility ?? 0) / 400 - Math.max(0, fem.age - 35) / 30)) { s.pregnant = true; msg = `Kabar bahagia: ${s.gender === "P" ? "kamu" : p.name} hamil! ${bump(s, { bahagia: 8 })}`; } else msg = "Belum diberi rezeki momongan tahun ini.";
      up(3);
      break;
    }
    case "main_pet": up(rint(rng, 6, 12)); msg = `Kamu bermain dengan ${p.name}. ${bump(s, { bahagia: 4 })}`; break;
    case "makan_pet": { const e = need(100000); if (e) return e; pay(s, 100000); up(rint(rng, 8, 14)); msg = `${p.name} lahap menyantap makanan spesialnya. ${bump(s, { bahagia: 2 })}`; break; }
    case "vet": { const e = need(300000); if (e) return e; pay(s, 300000); p.lifespan += 1; up(5); msg = `Dokter hewan memeriksa ${p.name}. Sehat dan lincah!`; break; }
    case "lepas": p.alive = false; p.role = "mantan peliharaan"; msg = `Kamu menyerahkan ${p.name} ke penampungan hewan. ${bump(s, { bahagia: -4 })}`; break;
    case "putus": p.role = "mantan"; msg = `Kamu putus dengan ${p.name}. ${bump(s, { bahagia: -6 })}`; break;
    case "cerai": p.role = "mantan"; s.flags.divorced = true; msg = `Kamu bercerai dengan ${p.name}. Keluarga besar ramai membicarakannya. ${bump(s, { bahagia: -12, nama: -5 })}`; break;
    case "debat": up(-rint(rng, 8, 18)); msg = `Kamu bertengkar hebat dengan ${p.name}. ${bump(s, { bahagia: -3 })}`; break;
    default: return { ok: false, msg: "Tidak dikenal." };
  }
  delete s._scale;
  log(s, msg);
  cleanupPeople(s);
  return { ok: true, msg };
}

function propose(s, p, rng) {
  if (p.gender === s.gender) {
    // not recognised in Indonesia: the only route is a wedding abroad
    if (!s.docs?.paspor) return { ok: false, msg: `Pernikahan sesama jenis belum diakui hukum Indonesia. Kalau ingin menikah, kalian harus melangsungkannya di luar negeri, dan kamu butuh paspor dulu.` };
    if (s.money < 40e6) return { ok: false, msg: "Menikah di luar negeri butuh sekitar Rp 40 juta untuk perjalanan dan pengurusan dokumen." };
    if (!chance(rng, (p.rel - 30) / 50)) { p.rel = clamp(p.rel - 8); return { ok: true, msg: log(s, `${p.name} belum siap mengambil langkah sebesar itu.`, "bad") }; }
    pay(s, 40e6);
    p.role = "pasangan"; p.abroadMarriage = true; p.rel = clamp(p.rel + 15);
    Rel.addInLaws(s, p, rng);
    return { ok: true, msg: log(s, `Kamu dan ${p.name} menikah di luar negeri dalam upacara kecil. Di Indonesia pernikahan kalian tidak tercatat, dan tidak semua keluarga datang, tapi kalian bahagia. ${bump(s, { bahagia: 15 })}`, "big") };
  }
  const custom = ETHNIC[p.ethnic].wedding;
  const own = ETHNIC[s.ethnic].wedding;
  const cost = Math.round(Math.max(custom.cost, own.cost) * (0.8 + rng() * 0.4));
  const familyHelp = parents(s).length ? Math.min(0.6, avgWealth(s) * 0.4) : 0;
  const yours = Math.round(cost * (1 - familyHelp));
  const simple = s.money < yours;
  const simpleCost = 5e6;
  if (simple && s.money < simpleCost) return { ok: false, msg: `Biaya ${custom.name} sekitar ${fmt(cost)} (bagianmu ${fmt(yours)}). Pernikahan sederhana pun butuh minimal ${fmt(simpleCost)}. Nabung dulu.` };
  if (!chance(rng, (p.rel - 25) / 60 + (p.taaruf ? 0.25 : 0) + (s.stats.karisma - 50) / 400)) {
    p.rel = clamp(p.rel - 10);
      return { ok: true, msg: log(s, `Keluarga ${p.name} meminta waktu untuk berpikir. Lamaranmu belum diterima. ${bump(s, { bahagia: -6 })}`, "bad") };
  }
  pay(s, simple ? simpleCost : yours);
  p.role = "pasangan";
  p.rel = clamp(p.rel + 15);
  delete p.taaruf;
  const jobs = JOBS.filter((j) => j.salary < 9e6 && !j.abroad && !j.viral);
  if (chance(rng, 0.6)) { const j = pick(rng, jobs); p.job = j.title; p.salary = j.salary; }
  const mixed = p.ethnic !== s.ethnic ? ` Pernikahan dua budaya: ${own.name} bertemu ${custom.name}.` : "";
  const fam = Rel.addInLaws(s, p, rng);
  const step = fam.filter((x) => x.step);
  if (step.length) log(s, `${p.name} membawa ${step.length === 1 ? "seorang anak" : `${step.length} anak`} dari pernikahan sebelumnya: ${step.map((x) => x.name).join(", ")}. Sekarang mereka juga anakmu.`);
  if (simple) return { ok: true, msg: log(s, `Kamu menikah dengan ${p.name} secara sederhana, hanya dihadiri keluarga inti (${fmt(simpleCost)}). Tetangga sedikit berbisik, tapi kalian bahagia. ${bump(s, { bahagia: 14, nama: -1 })}`, "big") };
  return { ok: true, msg: log(s, `Kamu menikah dengan ${p.name}! Acara ${custom.name} digelar meriah, ${custom.note}.${mixed} Total biaya ${fmt(cost)}, kamu menanggung ${fmt(yours)}. ${bump(s, { bahagia: 18, nama: 5 })}`, "big") };
}

// ============================ Jobs ============================
export function jobBoard(s) {
  return JOBS.map((j) => {
    let reason = null;
    if (s.prison) reason = "Sedang menjalani hukuman";
    else if (s.flags.buron) reason = "Kamu buronan";
    else if (s.age < j.minAge) reason = `Minimal usia ${j.minAge}`;
    else if (j.maxAge && s.age > j.maxAge) reason = `Maksimal usia ${j.maxAge}`;
    else if (inSchool(s) && !j.viral && !(s.edu.current.stage === "kuliah" && j.edu !== "s1" && !j.abroad)) reason = s.edu.current.stage === "kuliah" ? "Butuh ijazah sarjana" : "Masih sekolah";
    else if (EDU_RANK[s.edu.level] < EDU_RANK[j.edu]) reason = `Butuh ijazah ${EDU_LABEL[j.edu].replace("Lulus ", "")}`;
    else if (j.major && s.edu.major !== j.major) reason = `Butuh jurusan ${MAJORS.find((m) => m.id === j.major).label}`;
    else if (j.cert && !(s.edu.certs ?? []).includes(j.cert)) reason = { dokter: "Butuh lulus pendidikan dokter", advokat: "Butuh sertifikat profesi advokat (PKPA)", spesialis: "Butuh lulus pendidikan dokter spesialis" }[j.cert];
    else if (j.needs === "motor" && !hasAsset(s, "motor")) reason = "Butuh motor sendiri";
    else if ((j.needs === "sim" || j.needs === "motor") && !s.docs?.sim) reason = "Butuh SIM";
    else if (j.abroad && !s.docs?.paspor) reason = "Butuh paspor";
    else if (j.skill && (s.skills?.[j.skill[0]] ?? 0) < j.skill[1]) reason = `Butuh keahlian ${SKILLS[j.skill[0]]} ${j.skill[1]}`;
    else if (j.minSehat && s.stats.sehat < j.minSehat) reason = `Butuh Sehat ${j.minSehat}`;
    else if (j.minNama && s.stats.nama < j.minNama) reason = `Butuh Nama Baik ${j.minNama}`;
    else if (j.minStat && Object.entries(j.minStat).some(([k, v]) => (s.stats[k] ?? 0) < v)) { const [k, v] = Object.entries(j.minStat).find(([k2, v2]) => (s.stats[k2] ?? 0) < v2); reason = `Butuh ${STAT_LABEL[k]} ${v}`; }
    else if (j.skck && s.flags.record) reason = "Butuh SKCK bersih (ada catatan kriminal)";
    else if (j.training && s.money < j.training) reason = `Butuh biaya sekolah ${fmt(j.training)}`;
    else if (j.campaign && s.money < j.campaign) reason = `Butuh dana kampanye ${fmt(j.campaign)}`;
    else if (j.coastal && !ETHNIC[s.ethnic].coastal) reason = "Hanya di daerah pesisir";
    else if (s.job?.id === j.id) reason = "Pekerjaanmu sekarang";
    return { ...j, ok: !reason, reason };
  });
}

export function applyJob(s, id, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const j = jobBoard(s).find((x) => x.id === id);
  if (!j || !j.ok) return { ok: false, msg: j?.reason ?? "Tidak tersedia." };
  if (s.flags.appliedYear === s.age && (s.flags.applied ?? 0) >= 3) return { ok: false, msg: "Kamu sudah melamar 3 kali tahun ini." };
  s.flags.applied = s.flags.appliedYear === s.age ? (s.flags.applied ?? 0) + 1 : 1;
  s.flags.appliedYear = s.age;
  if (j.training) {
    pay(s, j.training);
    log(s, `Kamu membiayai sekolah pilot ${fmt(j.training)} selama 18 bulan, lalu ikut seleksi maskapai.`);
  }
  if (j.campaign) {
    pay(s, j.campaign);
    const win = chance(rng, 0.15 + (s.stats.nama - 75) / 60 + (s.stats.karisma - 60) / 80 + Social.network(s).length / 80 + (s.school?.fame ?? 0) / 600);
    if (!win) return { ok: true, hired: false, msg: log(s, `Kamu nyaleg dan menghabiskan ${fmt(j.campaign)} untuk baliho, kaos, dan blusukan, tapi suaramu belum cukup. ${bump(s, { bahagia: -12 })}`, "bad") };
  }
  const skillBonus = j.skill ? ((s.skills?.[j.skill[0]] ?? 0) - j.skill[1]) / 80 : 0;
  // who you know and what you did at school/work count too
  const cv = Social.cvBonus(s, j.id);
  const ins = j.campaign ? null : Social.insider(s, j.id, rng);
  const ref = s.flags.ref && s.flags.ref.until >= s.age ? s.flags.ref : null;
  const helpBonus = cv.bonus + (ins ? (j.test ? 0.08 : 0.18) : 0) + (ref ? 0.12 : 0) + (j.id === "kreator" ? 0 : (s.job?.rep ?? 50) >= 70 ? 0.05 : 0);
  const p = j.campaign ? 1 : j.test ? 0.1 + (s.stats.ilmu - j.ilmu) / 60 + skillBonus + (j.minSehat ? (s.stats.sehat - j.minSehat) / 100 : 0) : 0.55 + (s.stats.ilmu - j.ilmu) / 120 + (s.stats.nama - 50) / 300 + (s.stats.karisma - 50) / 250 + skillBonus;
  const helped = [ins && `${ins.name.split(" ")[0]} (${Social.socialLabel(ins) ?? relLabel(s, ins)?.split(" · ")[0] ?? "kenalan"}) ikut merekomendasikanmu`, ref && `${ref.name} sudah menitipkan namamu`, cv.why.length && `pengalamanmu sebagai ${cv.why.join(" dan ").toLowerCase()} menarik perhatian pewawancara`].filter(Boolean);
  const odds = clamp(p + helpBonus + (s.flags.cumlaude ? 0.05 : 0), 0.03, 0.95);
  // formal private-sector jobs go through an interview and an offer you can negotiate
  if (!j.informal && !j.test && !j.campaign && !j.training) {
    s.queue.push({ id: "wawancara", ctx: { jobId: j.id, odds, helped }, text: `Kamu dipanggil wawancara untuk posisi ${j.title}. Pewawancara bertanya: "Ceritakan tentang diri Anda, dan kenapa kami harus memilih Anda?"`, choices: INTERVIEW.choices.map((c) => c.label) });
    return { ok: true, hired: false, pending: true, msg: `Lamaranmu sebagai ${j.title} lolos seleksi berkas. Kamu dipanggil wawancara.` };
  }
  if (!chance(rng, odds)) {
    return { ok: true, hired: false, msg: log(s, j.test ? `Kamu ikut seleksi ${j.title} bersama ribuan pelamar, tapi nilaimu belum lolos passing grade.` : `Lamaranmu sebagai ${j.title} ditolak. "Kami akan menghubungi Anda kembali."`, "bad") };
  }
  return hire(s, j, Math.round(j.salary * (0.9 + rng() * 0.2)), helped, rng, ins);
}

function hire(s, j, salary, helped, rng, ins = null) {
  if (s.politics?.office) { log(s, `Kamu mundur dari jabatan ${s.job?.title ?? ""} untuk pekerjaan baru.`); s.politics.office = null; }
  delete s.career;
  if (s.job) log(s, `Kamu resign dari pekerjaan sebagai ${s.job.title}.`);
  s.job = { id: j.id, title: j.title, salary, years: 0, perf: 55, rank: 0, ...(j.term ? { term: j.term } : {}), ...(j.informal ? { informal: true } : {}) };
  cleanupPeople(s);
  if (!["pkl", "kreator", "buruh_tani", "nelayan", "ojol", "penyanyi", "pembatik"].includes(j.id)) {
    addPerson(s, rng, { role: "atasan", age: s.age + rint(rng, 8, 20), rel: 50, ethnic: rng() < 0.6 ? s.ethnic : pick(rng, Object.keys(ETHNIC)), extra: { jobId: j.id, job: `atasan ${j.title.toLowerCase()}`, salary: Math.round(j.salary * 1.8) } });
    for (let i = 0; i < 3; i++) addPerson(s, rng, { role: "rekan", age: s.age + rint(rng, -4, 6), rel: (ins?.jobId === j.id ? 58 : 50), ethnic: rng() < 0.6 ? s.ethnic : pick(rng, Object.keys(ETHNIC)), extra: { jobId: j.id, job: j.title, salary: Math.round(j.salary * (0.85 + rng() * 0.3)) } });
  }
  delete s.flags.ref;
  stat(s, "jobs");
  return { ok: true, hired: true, msg: log(s, `Kamu diterima sebagai ${j.title} dengan gaji ${fmt(s.job.salary)}/bulan!${helped?.length ? ` ${helped.join("; ")}.` : ""} ${bump(s, { bahagia: 8, nama: 2 })}`, "big") };
}

/** The interview: how you answer shifts your odds; passing leads to an offer. */
const INTERVIEW = {
  id: "wawancara",
  choices: [
    { label: "Jawab tenang dan jujur", run: (s, rng, c) => interviewResult(s, rng, c, 0.05, "Kamu menjawab dengan tenang, memberi contoh nyata dari pengalamanmu.") },
    { label: "Jual diri habis-habisan", run: (s, rng, c) => interviewResult(s, rng, c, (s.stats.karisma - 60) / 100, s.stats.karisma >= 60 ? "Kamu bicara meyakinkan, pewawancara mengangguk-angguk." : "Kamu terdengar berlebihan, dan pewawancara mulai melirik jam.") },
    { label: "Langsung tanya gaji dan fasilitas", run: (s, rng, c) => interviewResult(s, rng, c, -0.1, "Pertanyaan soal gaji di menit kelima membuat suasana agak kaku.") },
    { label: "Gugup dan banyak diam", run: (s, rng, c) => interviewResult(s, rng, c, -0.15 + (s.stats.ilmu - 60) / 200, "Kamu gugup. Jawabanmu pendek-pendek.") },
  ],
};
function interviewResult(s, rng, c, mod, text) {
  const j = JOBS.find((x) => x.id === c.jobId);
  if (!chance(rng, clamp(c.odds + mod, 0.03, 0.95))) return log(s, `${text} Seminggu kemudian datang email: "Terima kasih atas minat Anda, namun kami memutuskan untuk melanjutkan dengan kandidat lain." ${bump(s, { bahagia: -4 })}`, "bad");
  const offer = Math.round(j.salary * (0.9 + rng() * 0.2) / 50000) * 50000;
  s.queue.unshift({ id: "tawaran_kerja", ctx: { jobId: j.id, offer, helped: c.helped }, text: `${text} Dua hari kemudian HRD menelepon: kamu diterima sebagai ${j.title} dengan gaji ${fmt(offer)}/bulan.`, choices: OFFER.choices.map((x) => x.label) });
  return log(s, `${text} Kamu lolos wawancara!`, "good");
}
const OFFER = {
  id: "tawaran_kerja",
  choices: [
    { label: "Terima tawarannya", run: (s, rng, c) => hire(s, JOBS.find((x) => x.id === c.jobId), c.offer, c.helped, rng).msg },
    { label: "Nego gaji lebih tinggi", run: (s, rng, c) => {
      const j = JOBS.find((x) => x.id === c.jobId);
      const r = rng();
      if (r < 0.15 + Math.max(0, (60 - s.stats.karisma) / 200)) return log(s, `HRD menarik tawarannya: "Mohon maaf, budget kami sudah final." Kamu kehilangan kesempatan itu. ${bump(s, { bahagia: -6 })}`, "bad");
      const up = r < 0.6 ? 1.1 : 1.2;
      return hire(s, j, Math.round((c.offer * up) / 50000) * 50000, [...(c.helped ?? []), `hasil negosiasimu menaikkan gaji ${Math.round((up - 1) * 100)}%`], rng).msg;
    } },
    { label: "Tolak, cari yang lain", run: (s, rng, c) => log(s, `Kamu menolak tawaran sebagai ${JOBS.find((x) => x.id === c.jobId).title}. Masih ada pilihan lain.`) },
  ],
};

export const WORK_ACTIONS = [
  { id: "rajin", label: "Kerja ekstra rajin", icon: "📈" },
  { id: "lembur", label: "Lembur", icon: "🌙" },
  { id: "pelatihan", label: "Ikut pelatihan", icon: "🎓" },
  { id: "naik_gaji", label: "Minta naik gaji", icon: "💬" },
  { id: "promosi", label: "Minta promosi", icon: "⬆️" },
  { id: "cuti", label: "Ambil cuti", icon: "🏖️" },
  { id: "santai", label: "Kerja santai saja", icon: "😴" },
  { id: "resign", label: "Resign", icon: "🚪" },
];

/** How well-liked you are at work: boss relationship, coworkers and office reputation. */
function officeStanding(s) {
  const boss = people(s, "atasan")[0];
  const mates = people(s, "rekan");
  const avg = mates.length ? mates.reduce((t, p) => t + p.rel, 0) / mates.length : 50;
  return ((boss?.rel ?? 50) - 50) / 150 + (avg - 50) / 300 + ((s.job?.rep ?? 50) - 50) / 150;
}

export function work(s, act, rng = Math.random) {
  if (!can(s) || !s.job) return { ok: false, msg: "Kamu belum bekerja." };
  if (act === "resign") { const t = s.job.title; s.flags.lastJob = t; s.job = null; delete s.career; return { ok: true, msg: log(s, `Kamu resign dari pekerjaan sebagai ${t}. ${bump(s, { bahagia: 3 })}`) }; }
  if (act === "pensiun") return { ok: true, msg: retire(s) };
  if (["lembur", "naik_gaji", "promosi"].includes(act) && doneThisYear(s, `work:${act}`)) return { ok: false, msg: "Sudah dilakukan tahun ini." };
  repeat(s, `work:${act}`);
  let msg;
  if (act === "lembur") { const n = Math.round(s.job.salary * 0.4); earn(s, n); s.job.perf = clamp(s.job.perf + 4); msg = `Lembur berminggu-minggu menghasilkan ${fmt(n)}. ${bump(s, { sehat: -3, bahagia: -2 })}`; }
  else if (act === "rajin") { trait(s, "disiplin", 1); s.job.perf = clamp(s.job.perf + rint(rng, 6, 12) + Math.round(((s.traits?.disiplin ?? 50) - 50) / 12)); msg = `Atasanmu mulai memperhatikan kinerjamu. ${bump(s, { bahagia: -1 })}`; }
  else if (act === "pelatihan") { s.job.perf = clamp(s.job.perf + rint(rng, 3, 6)); msg = `Kamu ikut pelatihan dan sertifikasi dari kantor. ${bump(s, { ilmu: rint(rng, 2, 4) })}`; }
  else if (act === "cuti") { s.job.perf = clamp(s.job.perf - 2); msg = `Kamu mengambil cuti seminggu untuk istirahat. ${bump(s, { bahagia: 5, sehat: 2 })}`; }
  else if (act === "santai") { trait(s, "disiplin", -1); s.job.perf = clamp(s.job.perf - rint(rng, 5, 10)); msg = `Kamu kerja seadanya dan pulang tepat waktu. ${bump(s, { bahagia: 3 })}`; }
  else if (act === "promosi") {
    const j = JOBS.find((x) => x.id === s.job.id);
    if (!j || j.noPromo || j.term || s.job.special || s.job.rank >= Careers.maxRank(j)) msg = "Tidak ada jenjang promosi lagi di posisimu.";
    else if (Careers.rankBlock(s, j, s.job.rank + 1)) msg = Careers.rankBlock(s, j, s.job.rank + 1);
    else if (chance(rng, (s.job.perf - 55) / 50 + s.job.years / 40 + (s.stats.karisma - 50) / 200 + officeStanding(s))) { s.job.rank += 1; stat(s, "promotions"); s.job.salary = Math.round(s.job.salary * 1.3); s.job.title = Careers.rankTitle(j, s.job.rank); s.job.perf = 55; msg = `Promosi disetujui! Kamu kini ${s.job.title}, gaji ${fmt(s.job.salary)}/bulan. ${bump(s, { bahagia: 8, nama: 4 })}`; }
    else { s.job.perf = clamp(s.job.perf - 5); msg = `"Belum saatnya," kata atasanmu. Tunjukkan kinerja lebih baik dulu. ${bump(s, { bahagia: -3 })}`; }
  }
  else if (act === "naik_gaji") {
    if (chance(rng, (s.job.perf - 40) / 80 + officeStanding(s) / 2)) { s.job.salary = Math.round(s.job.salary * 1.12); msg = `Permintaanmu disetujui! Gaji jadi ${fmt(s.job.salary)}/bulan. ${bump(s, { bahagia: 5 })}`; }
    else { s.job.perf = clamp(s.job.perf - 6); msg = `Atasan bilang "belum ada anggaran". ${bump(s, { bahagia: -3 })}`; }
  } else return { ok: false, msg: "Tidak dikenal." };
  delete s._scale;
  log(s, msg);
  return { ok: true, msg };
}

// ============================ Assets ============================
export function shop(s) {
  // vehicles and houses now have their own systems; the old list keeps land, gold and small businesses
  return ASSETS.filter((a) => !["motor", "mobil", "rumah"].includes(a.id)).map((a) => ({ ...a, ok: s.age >= a.minAge && (s.money >= a.price || (s.job && s.money >= a.price * 0.2 && !["emas"].includes(a.id))), credit: s.money < a.price }));
}

export function buy(s, id) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  if (s.prison) return { ok: false, msg: "Kamu sedang di dalam lapas." };
  const a = shop(s).find((x) => x.id === id);
  if (!a || s.age < a.minAge) return { ok: false, msg: "Belum cukup umur." };
  if (s.money >= a.price) { pay(s, a.price); }
  else if (s.job && s.money >= a.price * 0.2) { const dp = Math.round(a.price * 0.2); pay(s, dp); s.loan += a.price - dp; }
  else return { ok: false, msg: `Uangmu belum cukup (harga ${fmt(a.price)}, atau DP ${fmt(a.price * 0.2)} kalau sudah bekerja).` };
  const item = { uid: `a${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`, id: a.id, label: a.label, value: a.price, boughtAge: s.age };
  s.assets.push(item);
  const extra = { bahagia: a.bahagia ?? 2, nama: a.nama ?? 0 };
  return { ok: true, msg: log(s, `Kamu membeli ${a.label} seharga ${fmt(a.price)}${a.credit ? " dengan kredit (DP 20%)" : ""}. ${bump(s, extra)}`, "good") };
}

export function sell(s, uid) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const i = s.assets.findIndex((a) => a.uid === uid);
  if (i < 0) return { ok: false, msg: "Tidak ditemukan." };
  const a = s.assets[i];
  const n = Math.round(a.value * 0.95);
  earn(s, n);
  s.assets.splice(i, 1);
  if (s.job?.id === "ojol" && a.id === "motor" && !hasAsset(s, "motor")) { s.job = null; log(s, "Tanpa motor, kamu berhenti jadi driver ojol."); }
  return { ok: true, msg: log(s, `Kamu menjual ${a.label} seharga ${fmt(n)}.`) };
}

// ============================ Borrowing ============================
const hasIncome = (p) => p.alive && p.role !== "peliharaan" && (["ayah", "ibu"].includes(p.role) || !!p.salary || ["atasan", "rekan"].includes(p.role));
const income = (p) => p.salary ?? (["ayah", "ibu"].includes(p.role) ? Math.round((p.wealth ?? 1) * 3.5e6) : ["atasan"].includes(p.role) ? 12e6 : 5e6);

export const LOANS = [
  { id: "warung", label: "Kasbon di warung", icon: "🏪", minAge: 10, amounts: [100000, 300000, 500000], rate: 0, note: "Tanpa bunga, tapi ditagih di depan tetangga kalau lewat setahun" },
  { id: "pinjol", label: "Pinjol (cair instan)", icon: "📲", minAge: 18, amounts: [2e6, 5e6, 10e6], rate: 0.5, note: "Bunga ±50%/tahun, debt collector menghubungi keluarga" },
  { id: "koperasi", label: "Koperasi simpan pinjam", icon: "🤝", minAge: 21, amounts: [3e6, 10e6, 20e6], rate: 0.18, note: "Bunga 18%/tahun, dicicil otomatis" },
  { id: "bank", label: "KTA bank", icon: "🏦", minAge: 21, amounts: [10e6, 25e6, 50e6, 100e6], rate: 0.12, note: "Bunga 12%/tahun, dicicil otomatis, butuh pekerjaan" },
  { id: "gadai", label: "Pegadaian", icon: "⚖️", minAge: 18, amounts: [], rate: 0.15, note: "Gadai emas/motor/mobil, cair 70% nilai. Tebus dalam 2 tahun" },
];

export function loanOptions(s) {
  migrate(s);
  const sum = (t) => s.debts.filter((d) => d.type === t).reduce((a, d) => a + d.amount, 0);
  return LOANS.map((l) => {
    let reason = null;
    let amounts = l.amounts;
    if (s.age < l.minAge) reason = `Min. usia ${l.minAge}`;
    else if (l.id === "warung" && s.stats.nama < 30) reason = "Ibu warung tidak percaya (Nama Baik rendah)";
    else if (l.id === "warung" && sum("warung") >= 1e6) reason = "Kasbon sudah mentok Rp 1 jt";
    else if (l.id === "pinjol" && sum("pinjol") >= 30e6) reason = "Limit pinjol habis";
    else if (l.id === "koperasi" && s.stats.nama < 45) reason = "Butuh Nama Baik 45";
    else if (l.id === "bank" && !s.job) reason = "Butuh pekerjaan tetap";
    else if (l.id === "bank" && s.flags.blacklist) reason = "Riwayat kredit buruk (BI checking)";
    else if (l.id === "gadai") {
      amounts = s.assets.filter((a) => ["emas", "motor", "mobil"].includes(a.id) && !s.debts.some((d) => d.collateral === a.uid)).map((a) => Math.round(a.value * 0.7));
      if (!amounts.length) reason = "Butuh emas, motor, atau mobil untuk digadai";
    }
    if (l.id === "bank" && s.job) amounts = l.amounts.filter((a) => a <= s.job.salary * 12);
    if (!reason && !amounts.length) reason = "Penghasilanmu belum cukup";
    return { ...l, amounts, ok: !reason, reason };
  });
}

export function borrow(s, type, amount, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  if (s.prison) return { ok: false, msg: "Kamu sedang di dalam lapas." };
  const l = loanOptions(s).find((x) => x.id === type);
  if (!l || !l.ok) return { ok: false, msg: l?.reason ?? "Tidak tersedia." };
  if (!l.amounts.includes(amount)) return { ok: false, msg: "Jumlah tidak tersedia." };
  if (type === "bank" && !chance(rng, 0.45 + (s.stats.nama - 50) / 100 + (s.job.years) / 20)) return { ok: true, msg: log(s, `Pengajuan KTA ${fmt(amount)} ditolak bank. Coba lagi nanti.`, "bad") };
  let extra = {};
  if (type === "gadai") {
    const a = s.assets.find((x) => ["emas", "motor", "mobil"].includes(x.id) && Math.round(x.value * 0.7) === amount && !s.debts.some((d) => d.collateral === x.uid));
    extra = { collateral: a.uid };
  }
  earn(s, amount);
  const d = addDebt(s, { type, label: l.label, amount, rate: l.rate });
  Object.assign(d, extra);
  const flavor = { warung: "Ibu warung mencatat kasbonmu di buku tulis bergaris.", pinjol: "Dana cair dalam lima menit. Bunganya mencekik.", koperasi: "Pinjaman koperasi cair setelah rapat pengurus.", bank: "KTA disetujui dan cair ke rekeningmu.", gadai: "Barangmu dititipkan di pegadaian." }[type];
  return { ok: true, msg: log(s, `Kamu meminjam ${fmt(amount)} lewat ${l.label.toLowerCase()}. ${flavor}`, type === "pinjol" ? "bad" : "neutral") };
}

export function repay(s, id, amount) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const d = (s.debts ?? []).find((x) => x.id === id);
  if (!d) return { ok: false, msg: "Utang tidak ditemukan." };
  const n = Math.min(d.amount, amount === "all" ? d.amount : amount);
  if (s.money < n) return { ok: false, msg: `Uangmu kurang (butuh ${fmt(n)}).` };
  pay(s, n);
  d.amount -= n;
  if (d.amount <= 0) {
    s.debts = s.debts.filter((x) => x !== d);
    if (d.lender) { const p = person(s, d.lender); if (p) p.rel = clamp(p.rel + 8); }
    return { ok: true, msg: log(s, `Utang ${d.label.toLowerCase()} lunas! ${bump(s, { bahagia: 4, nama: 2 })}`, "good") };
  }
  return { ok: true, msg: log(s, `Kamu mencicil ${fmt(n)}. Sisa utang ${d.label.toLowerCase()}: ${fmt(d.amount)}.`) };
}

export { totalDebt };

// ============================ Crime, business & finance wrappers ============================
export function crime(s, id, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const r = commitCrime(s, id, rng);
  if (r.ok) { stat(s, "crimes"); trait(s, "karma", -rint(rng, 4, 12)); if (!s.queue.length) trait(s, "reputasiJalanan", rint(rng, 2, 6)); }
  return r;
}

/** Runs a business/finance operation if the player is free to act (not in prison, no pending choice). */
export function manage(s, fn, ...args) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  if (s.prison && !["setLifestyle", "sellBusiness"].includes(fn)) return { ok: false, msg: "Kamu sedang di dalam lapas. Bisnis berjalan tanpa pengawasanmu." };
  migrate(s);
  const { buyItem, sellItem, takeTrip, practiceHobby, cashHobby } = Life;
  const { joinClub, quitClub, practiceClub, schoolAct, officeAct } = Social;
  if (fn === "startBusiness") {
    const r = Biz.startBusiness(s, ...args);
    const net = Social.network(s, 65).length;
    if (r.ok) stat(s, "businesses");
    if (r.ok && net >= 2) { const b = s.businesses.at(-1); b.rep = clamp(b.rep + Math.min(20, net * 2)); log(s, `${net} teman dan kenalan lama ikut mempromosikan ${b.name} dan jadi pelanggan pertama. Reputasi awal usahamu lebih baik.`, "good"); }
    return r;
  }
  if (["buyItem", "takeTrip"].includes(fn)) { const f = fn === "buyItem" ? Life.buyItem : Life.takeTrip; const r = f(s, ...args); if (r.ok) stat(s, fn === "buyItem" ? "items" : "trips"); return r; }
  const map = { joinParty: Pol.joinParty, runCampaign: Pol.runCampaign, termAct: Pol.termAct, emigrate: Pol.emigrate, naturalize: Pol.naturalize, goHome: Pol.goHome, joinGang: Crime.joinGang, gangAct: Crime.gangAct, buyProperty: Assets.buyProperty, propertyAction: Assets.propertyAction, buyVehicle: Assets.buyVehicle, vehicleAction: Assets.vehicleAction, bid: Assets.bid, blackMarket: Assets.blackMarket, sellCollectible: Assets.sellCollectible, startCareer: Careers.startCareer, careerAct: Careers.careerAct, enrollProgram: Edu.enrollProgram, dropOut: Edu.dropOut, setWill, joinClub, quitClub, practiceClub, schoolAct, officeAct, setLifestyle, invest, withdraw, toggleInsurance, ...Biz, buyItem, sellItem, takeTrip, practiceHobby, cashHobby };
  const f = map[fn];
  if (!f) return { ok: false, msg: "Tidak dikenal." };
  return f(s, ...args);
}

// ============================ Summary ============================
export function obituary(s) {
  const kids = s.people.filter((p) => p.role === "anak");
  const sp = s.people.find((p) => p.role === "pasangan");
  const worth = netWorth(s);
  const tags = [];
  if (s.stats.nama >= 80) tags.push("Dihormati satu kampung");
  if (worth >= 1e9) tags.push("Miliarder");
  if (s.edu.level === "s1") tags.push("Sarjana");
  if (kids.length >= 3) tags.push("Keluarga besar");
  if (s.age >= 85) tags.push("Panjang umur");
  if ((s.flags.cucu ?? 0) >= 3) tags.push("Kakek/nenek bahagia");
  if (s.stats.bahagia >= 80) tags.push("Hidup bahagia");
  if (s.stats.penampilan >= 85) tags.push("Rupawan");
  if (s.stats.karisma >= 85) tags.push("Karismatik");
  if (totalDebt(s) > 1e6) tags.push("Meninggalkan utang");
  if ((s.businesses ?? []).length) tags.push("Pengusaha");
  if ((s.records ?? []).length) tags.push("Pernah dipenjara");
  return {
    name: s.name,
    years: `${s.birthYear}–${s.birthYear + s.age}`,
    age: s.age,
    cause: s.cause,
    job: s.job?.title ?? (s.pension ? "Pensiunan" : "—"),
    edu: EDU_LABEL[s.edu.level],
    worth,
    spouse: sp?.name ?? null,
    kids: kids.map((k) => k.name),
    tags,
  };
}

export { netWorth };

// ============================ Generations ============================
/** Living children you can continue the story as, once this life has ended. */
export const heirs = (s) => s.people.filter((p) => p.role === "anak" && p.alive);

export function setWill(s, type, heir = null) {
  if (!Legacy.WILL_OPTIONS.some(([k]) => k === type)) return { ok: false, msg: "Pilihan wasiat tidak dikenal." };
  s.will = { type, heir };
  return { ok: true, msg: log(s, `Kamu menulis wasiat di hadapan notaris: ${Legacy.WILL_OPTIONS.find(([k]) => k === type)[1].toLowerCase()}${heir ? `; usaha dan properti untuk ${person(s, heir)?.name}` : ""}.`) };
}

/**
 * Starts a new life as one of the children of a finished life: same family, the estate split
 * according to the will, businesses and properties passed to the chosen heir.
 */
export function continueAs(old, childId, rng = Math.random) {
  const kid = old.people.find((p) => p.id === childId && p.role === "anak" && p.alive);
  if (!kid) return null;
  const kids = heirs(old).sort((a, b) => b.age - a.age);
  const heirId = old.will?.heir ?? kids[0]?.id;
  const isHeir = kid.id === heirId;
  const sum = (arr) => (arr ?? []).reduce((t, x) => t + (x.value ?? 0), 0);
  const handed = sum(old.assets) + sum(old.businesses) + sum(old.properties) + sum(old.vehicles) + sum(old.collection);
  const shares = Legacy.estateShares(old);
  const total = shares.reduce((t, x) => t + x.share, 0) || 1;
  const liquid = Math.max(0, netWorth(old) - handed);
  const cash = Math.round((liquid * (shares.find((x) => x.id === kid.id)?.share ?? 0)) / total);
  const charity = old.will?.type === "amal";

  const s = newLife({ ethnic: kid.ethnic ?? old.ethnic, gender: kid.gender, place: old.place, birthYear: old.birthYear + old.age - kid.age, name: kid.name, orient: old.orient }, rng);
  // rebuild the family from the old life
  s.people = [];
  const parentRole = (g) => (g === "L" ? "ayah" : "ibu");
  s.people.push({ id: "p_prev", role: parentRole(old.gender), name: old.name, gender: old.gender, age: old.age, ethnic: old.ethnic, rel: Math.max(40, kid.rel), alive: false, neptu: old.weton?.neptu ?? 10, job: old.job?.title ?? old.flags?.lastJob ?? "", wealth: 1.2 });
  const sp = old.people.find((p) => ["pasangan"].includes(p.role)) ?? old.people.filter((p) => p.role === "mantan")[0];
  if (sp) s.people.push({ ...sp, role: sp.gender !== old.gender ? parentRole(sp.gender) : old.gender === "L" ? "ibu" : "ayah", rel: 70, wealth: 1 });
  for (const k of kids.filter((k) => k.id !== kid.id)) s.people.push({ ...k, role: "saudara", rel: 60 });
  const side = old.gender === "L" ? "ayah" : "ibu";
  for (const p of old.people.filter((x) => ["ayah", "ibu"].includes(x.role))) s.people.push({ ...p, role: p.role === "ayah" ? "kakek" : "nenek", side, rel: 65 });
  for (const p of old.people.filter((x) => x.role === "saudara")) s.people.push({ ...p, role: p.gender === "L" ? "paman" : "bibi", side, older: p.age > old.age, rel: 55 });
  for (const p of old.people.filter((x) => x.role === "cucu" && x.parentId === kid.id)) s.people.push({ ...p, role: "anak", rel: 80 });
  for (const p of old.people.filter((x) => ["teman", "sekelas", "mantan_rekan"].includes(x.role) && x.alive && x.rel >= 75)) s.people.push({ ...p, role: "teman", rel: 50, name: p.name, note: `teman ${old.gender === "L" ? "ayahmu" : "ibumu"}` });
  s.flags.kin = true;
  // who the child already was
  s.age = kid.age;
  s.stats.ilmu = clamp(kid.ilmu ?? 50);
  s.stats.nama = clamp(50 + (old.stats.nama - 50) / 3);
  s.traits.karma = clamp(50 + ((old.traits?.karma ?? 50) - 50) / 4);
  const a = kid.age;
  if (a >= 7 && a <= 12) s.edu = { level: "none", current: { stage: "sd", yearsLeft: 13 - a }, major: null };
  else if (a >= 13 && a <= 15) s.edu = { level: "sd", current: { stage: "smp", yearsLeft: 16 - a }, major: null };
  else if (a >= 16 && a <= 18) s.edu = { level: "smp", current: { stage: "sma", yearsLeft: 19 - a }, major: null };
  else if (a >= 19) s.edu = { level: s.stats.ilmu >= 65 && a >= 23 ? "s1" : "sma", current: null, major: s.stats.ilmu >= 65 && a >= 23 ? pick(rng, MAJORS).id : null };
  if (kid.salary && kid.age >= 18) { const j = JOBS.find((x) => x.title === kid.job); s.job = { id: j?.id ?? "staf", title: kid.job, salary: kid.salary, years: 2, perf: 55, rank: 0 }; }
  s.money = cash;
  if (isHeir && !charity) {
    for (const k of ["assets", "businesses", "properties", "vehicles", "collection"]) s[k] = old[k] ?? [];
    for (const b of s.businesses) b.name = b.name.replace(old.name.split(" ").slice(-1)[0], s.name.split(" ").slice(-1)[0]);
  }
  const ep = Legacy.epithet(old);
  s.dynasty = { name: old.dynasty?.name ?? old.name.split(" ").slice(-1)[0], generation: (old.dynasty?.generation ?? 1) + 1, lineage: [...(old.dynasty?.lineage ?? []), { name: old.name, years: `${old.birthYear}–${old.birthYear + old.age}`, worth: netWorth(old), job: old.job?.title ?? old.flags?.lastJob ?? "—", julukan: ep.label, gender: old.gender }] };
  if (old.challenge && !old.challenge.done) s.challenge = old.challenge;
  s.log = [];
  log(s, `Kisah keluarga ${s.dynasty.name} berlanjut. Kamu adalah ${s.name}, ${s.age} tahun, anak dari almarhum${old.gender === "P" ? "ah" : ""} ${old.name} "${ep.label}". Generasi ke-${s.dynasty.generation}.`, "big");
  log(s, `Warisan untukmu: ${fmt(cash)} tunai${isHeir && !charity && handed > 0 ? `, ditambah ${[(s.assets ?? []).length && "aset", (s.businesses ?? []).length && "usaha keluarga", (s.properties ?? []).length && "properti", (s.vehicles ?? []).length && "kendaraan", (s.collection ?? []).length && "koleksi"].filter(Boolean).join(", ")} sebagai ahli waris utama` : ""}.${charity ? " Sebagian harta disumbangkan sesuai wasiat." : ""}`, "good");
  return migrate(s);
}
