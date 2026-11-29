// Game rules: creating a life, advancing a year, actions, jobs, assets, relationships.
// Pure logic on a plain JSON state — no DOM — so it can be tested in Node.
import { chance, clamp, pick, rint, rupiah, weightedPick } from "./util.js";
import { ASSETS, EDU_LABEL, EDU_RANK, ETHNIC, JOBS, MAJORS, PARENT_JOBS, RANKS, SAVINGS_RATE, SCHOOL, jodohWeton, makeName, weton } from "./data.js";
import { addPerson, bump, childName, earn, hasAsset, inSchool, log, netWorth, parents, partner, pay, people, person, sweetheart } from "./core.js";
import { EVENTS, avgWealth, getEvent, retire } from "./events.js";

export const ENERGY = 4; // "waktu luang": actions per year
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
    stats: { sehat: rint(rng, 72, 100), bahagia: rint(rng, 65, 95), ilmu: rint(rng, 25, 70), nama: 50 },
    money: 0,
    debt: 0, // high-interest (pinjol)
    loan: 0, // bank credit for houses/vehicles
    pension: 0,
    people: [],
    edu: { level: "none", current: null, major: null },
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

  const ayahJob = pick(rng, PARENT_JOBS.filter((j) => j.title !== "ibu rumah tangga"));
  const ibuJob = pick(rng, PARENT_JOBS);
  const fam = e.family.length ? pick(rng, e.family) : null;
  const ayahName = ethnic === "bali" ? makeName(rng, ethnic, "L", rint(rng, 0, 3)) : fam && ethnic !== "minang" ? `${pick(rng, e.male)} ${fam}` : makeName(rng, ethnic, "L");
  addPerson(s, rng, { role: "ayah", gender: "L", age: rint(rng, 24, 38), rel: rint(rng, 65, 90), name: ayahName, extra: { job: ayahJob.title, wealth: ayahJob.wealth } });
  addPerson(s, rng, { role: "ibu", gender: "P", age: rint(rng, 21, 34), rel: rint(rng, 70, 95), extra: { job: ibuJob.title, wealth: ibuJob.wealth } });
  const older = rint(rng, 0, 3);
  for (let i = 0; i < older; i++) {
    const g = rng() < 0.5 ? "L" : "P";
    const nm = ethnic === "bali" ? makeName(rng, ethnic, g, i) : fam && ["batak", "tionghoa"].includes(ethnic) ? `${pick(rng, e[g === "L" ? "male" : "female"])} ${fam}` : makeName(rng, ethnic, g);
    addPerson(s, rng, { role: "saudara", gender: g, age: rint(rng, 1 + i * 2, 3 + i * 3), rel: rint(rng, 50, 85), name: nm });
  }
  if (opts.name) s.name = opts.name;
  else if (ethnic === "bali") s.name = makeName(rng, ethnic, gender, older);
  else if (fam && ["batak", "tionghoa"].includes(ethnic)) s.name = `${pick(rng, e[gender === "L" ? "male" : "female"])} ${fam}`;
  else s.name = makeName(rng, ethnic, gender);

  const [ay, ib] = parents(s);
  log(s, `Kamu lahir di ${place} sebagai anak ${gender === "L" ? "laki-laki" : "perempuan"} keluarga ${e.label}, pada hari ${w.name} (neptu ${w.neptu}). Namamu ${s.name}.`, "big");
  log(s, `Ayahmu ${ay.name} (${ay.age} th) bekerja sebagai ${ay.job}; ibumu ${ib.name} (${ib.age} th) ${ib.job === "ibu rumah tangga" ? "ibu rumah tangga" : `bekerja sebagai ${ib.job}`}.${older ? ` Kamu anak ke-${older + 1} dari ${older + 1} bersaudara.` : " Kamu anak pertama."}`);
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
        const score = s.stats.ilmu + rint(rng, -8, 8);
        const ptn = score >= m.minIlmu;
        const kip = ptn && s.stats.ilmu >= 80 && avgWealth(s) < 1.1;
        const fee = kip ? 0 : ptn ? rint(rng, 5, 12) * 1e6 : rint(rng, 14, 28) * 1e6 * (m.id === "kedokteran" ? 4 : 1);
        if (!ptn && m.id === "kedokteran" && avgWealth(s) < 1.3 && s.money < 50e6) {
          return log(s, "Kamu tidak lolos Kedokteran PTN, dan biaya kedokteran swasta terlalu mahal bagi keluargamu. Coba jurusan lain tahun depan atau kerja dulu.", "bad");
        }
        s.edu.current = { stage: "kuliah", yearsLeft: m.years ?? 4, major: m.id, campus: ptn ? "PTN" : "swasta", fee };
        return log(s, `${ptn ? "Selamat! Kamu diterima" : "Kamu tidak lolos PTN, jadi masuk"} jurusan ${m.label} di kampus ${ptn ? "negeri" : "swasta"}.${kip ? " Kamu juga dapat beasiswa KIP Kuliah — gratis!" : ` Biaya kuliah ${fmt(fee)}/tahun.`}`, ptn ? "big" : "neutral");
      },
    })),
  },
];

const getDef = (id) => BUILTIN.find((b) => b.id === id) ?? getEvent(id);

function makeItem(s, def, ctx, rng) {
  return { id: def.id, ctx, text: def.text(s, ctx), choices: def.choices.map((c) => c.label) };
}

// ============================ Year advance ============================
export function ageUp(s, rng = Math.random) {
  if (!s.alive) throw new Error("dead");
  if (s.queue.length) throw new Error("pending choice");
  s.age += 1;
  s.energy = ENERGY;

  agePeople(s, rng);
  if (s.pregnant) birthOfChild(s, rng);
  schooling(s, rng);
  finances(s, rng);
  health(s, rng);
  if (!s.alive) return s;
  randomEvents(s, rng);
  s.touched = {};
  checkDeath(s, rng);
  return s;
}

function agePeople(s, rng) {
  for (const p of s.people) {
    if (!p.alive) continue;
    p.age += 1;
    if (!s.touched[p.id] && ["teman", "pacar", "pasangan", "saudara", "anak", "ayah", "ibu"].includes(p.role)) p.rel = clamp(p.rel - rint(rng, 0, 3));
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
    const nm = s.ethnic === "bali" ? makeName(rng, "bali", g, order) : ["batak", "tionghoa"].includes(s.ethnic) ? `${pick(rng, ETHNIC[s.ethnic][g === "L" ? "male" : "female"])} ${fam}` : makeName(rng, s.ethnic, g);
    const a = addPerson(s, rng, { role: "saudara", gender: g, age: 0, rel: 70, name: nm });
    log(s, `Kamu punya adik baru: ${a.name}. ${bump(s, { bahagia: 4 })}`, "big");
  }
}

function personDies(s, p, rng) {
  p.alive = false;
  const roleTxt = { ayah: "Ayahmu", ibu: "Ibumu", saudara: "Saudaramu", pasangan: "Pasanganmu", anak: "Anakmu", teman: "Temanmu", pacar: "Kekasihmu" }[p.role] ?? "Kenalanmu";
  const hit = { ayah: -15, ibu: -15, pasangan: -22, anak: -28, saudara: -10, pacar: -12 }[p.role] ?? -3;
  log(s, `${roleTxt} ${p.name} meninggal dunia di usia ${p.age} tahun. Tahlilan/doa bersama diadakan dan tetangga datang melayat. ${bump(s, { bahagia: hit })}`, "bad");
  if ((p.role === "ayah" || p.role === "ibu") && (p.wealth ?? 0) >= 1 && s.age >= 15) {
    const heirs = 1 + people(s, "saudara").length;
    const amt = Math.round((rint(rng, 15, 120) * 1e6 * p.wealth) / heirs);
    earn(s, amt);
    log(s, `Kamu menerima warisan ${fmt(amt)} setelah dibagi dengan saudara.`, "good");
  }
}

function birthOfChild(s, rng) {
  s.pregnant = false;
  const g = rng() < 0.5 ? "L" : "P";
  const k = addPerson(s, rng, { role: "anak", gender: g, age: 0, rel: 90, name: childName(s, rng, g) });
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
  cur.yearsLeft -= 1;
  bump(s, { ilmu: rint(rng, 1, 4) });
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
  } else if (cur.stage === "kuliah") {
    s.edu.level = "s1";
    s.edu.major = cur.major;
    const m = MAJORS.find((x) => x.id === cur.major);
    log(s, `Wisuda! Kamu resmi Sarjana ${m.label}. Orang tua datang berkebaya dan berbatik, foto keluarga dipajang di ruang tamu. ${bump(s, { bahagia: 10, nama: 6 })}`, "big");
  }
}

function independent(s) {
  return (s.age >= 18 && !inSchool(s)) || s.age >= 25;
}

function finances(s, rng) {
  const lines = [];
  let yearIncome = 0;
  // pocket money for kids, mostly spent
  if (s.age >= 7 && s.age < 18) earn(s, 12 * rint(rng, 10, 40) * 1000 * avgWealth(s));
  // salary
  if (s.job) {
    const j = JOBS.find((x) => x.id === s.job.id);
    const vol = j.volatile ? Math.max(0, 1 + (rng() * 2 - 1) * j.volatile) : 1;
    const partTime = inSchool(s) && !j.viral; // students work part-time
    let income = s.job.salary * 12 * vol * (partTime ? 0.5 : 1);
    if (j.viral && chance(rng, 0.04 + s.stats.nama / 1500)) {
      income += rint(rng, 5, 60) * 1e6;
      log(s, `Salah satu kontenmu meledak! Brand berebut endorse. ${bump(s, { nama: 6, bahagia: 6 })}`, "big");
    }
    earn(s, income);
    yearIncome += income;
    lines.push(`gaji${partTime ? " paruh waktu" : ""} ${fmt(income)}`);
    s.job.years += 1;
    s.job.perf = clamp(s.job.perf + rint(rng, -8, 8) + (s.stats.ilmu - 50) / 25 + (s.stats.sehat - 50) / 50);
    if (j.sehatCost) bump(s, { sehat: -rint(rng, 0, j.sehatCost) });
    if (j.nama) bump(s, { nama: rint(rng, 0, j.nama) });
    if (!j.noPromo && s.job.perf >= 72 && s.job.rank < RANKS.length - 1 && s.job.years >= 2 && chance(rng, 0.35)) {
      s.job.rank += 1;
      s.job.salary = Math.round(s.job.salary * 1.3);
      s.job.title = j.title + RANKS[s.job.rank];
      s.job.perf = 55;
      log(s, `Kamu naik jabatan menjadi ${s.job.title}! Gaji naik jadi ${fmt(s.job.salary)}/bulan. ${bump(s, { bahagia: 8, nama: 4 })}`, "big");
    } else if (chance(rng, 0.5)) {
      s.job.salary = Math.round(s.job.salary * (1 + rint(rng, 2, 6) / 100)); // yearly adjustment
    }
  }
  if (s.pension) { earn(s, s.pension * 12); lines.push(`pensiun ${fmt(s.pension * 12)}`); }
  // spouse contribution
  const sp = partner(s);
  if (sp?.salary) earn(s, sp.salary * 12 * 0.35);
  // businesses & asset values
  for (const a of s.assets) {
    const def = ASSETS.find((x) => x.id === a.id);
    pay(s, def.upkeep);
    a.value = Math.max(0, Math.round(a.value * (1 - def.depreciate + (rng() - 0.5) * 0.06)));
    if (def.business) {
      const inc = def.business.income * 12 * Math.max(0, 1 + (rng() * 2 - 1) * def.business.volatile);
      earn(s, inc);
      yearIncome += inc;
      lines.push(`${a.label.toLowerCase()} ${fmt(inc)}`);
    }
  }
  // cost of living
  if (independent(s)) {
    const kids = people(s, "anak").filter((k) => k.age < 22).length;
    const noIncome = yearIncome === 0 && !s.pension && !sp?.salary;
    // Without income people live frugally (often with family); otherwise spending grows with income.
    const base = noIncome ? 12 * ((parents(s).length ? 0.4e6 : 0.9e6) + kids * 0.6e6) : 12 * (2.1e6 + kids * 0.9e6 + (sp && !sp.salary ? 1.2e6 : 0));
    const cost = base + Math.max(0, yearIncome - base) * 0.6;
    pay(s, cost);
    lines.push(`biaya hidup ${fmt(cost)}${noIncome ? (parents(s).length ? " (menumpang di rumah orang tua)" : " (hidup seadanya)") : ""}`);
  }
  // debts
  if (s.debt > 0) {
    s.debt = Math.round(s.debt * 1.3);
    const p = Math.min(s.debt, Math.max(0, s.money));
    pay(s, p);
    s.debt -= p;
    if (s.debt > 0) log(s, `Utang pinjol membengkak jadi ${fmt(s.debt)}. Debt collector mulai menelepon keluargamu. ${bump(s, { bahagia: -6, nama: -4 })}`, "bad");
    else log(s, "Utang pinjol akhirnya lunas.", "good");
  }
  if (s.loan > 0) {
    const inst = Math.min(s.loan, Math.round(s.loan * 0.2 + s.loan * 0.09));
    pay(s, inst);
    s.loan = Math.max(0, Math.round(s.loan * 0.8));
    lines.push(`cicilan ${fmt(inst)}`);
    if (s.loan < 1e5) s.loan = 0;
  }
  if (s.money > 0) earn(s, s.money * SAVINGS_RATE);
  else if (s.money < 0) {
    s.money = Math.round(s.money * 1.06);
    bump(s, { bahagia: -4 });
    log(s, `Saldo minus ${fmt(-s.money)} — kamu terpaksa gali lubang tutup lubang.`, "bad");
  }
  // Insolvency: assets are sold and the rest of the debt is settled through mediation,
  // so a bad streak hurts but never locks the game into an endless debt spiral.
  const owed = Math.max(0, -s.money) + s.debt;
  const cap = Math.max(60e6, (s.job?.salary ?? 2e6) * 18);
  if (owed > cap) {
    for (const a of [...s.assets]) { earn(s, Math.round(a.value * 0.8)); s.assets.splice(s.assets.indexOf(a), 1); }
    if (s.money >= 0) { const p = Math.min(s.debt, s.money); pay(s, p); s.debt -= p; }
    const left = Math.max(0, -s.money) + s.debt;
    if (left > cap) { s.money = -Math.round(cap / 2); s.debt = 0; }
    log(s, `Kamu bangkrut. Aset yang ada dijual, sisa utang dirundingkan lewat mediasi keluarga. ${bump(s, { bahagia: -12, nama: -8 })}`, "bad");
  }
  if (lines.length && s.age >= 18) log(s, `Keuangan: ${lines.join(", ")}.`);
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
  if (s.age > 65) bump(s, { ilmu: -rint(rng, 0, 2) });
  if (s.sick && s.sick.sev <= 5 && chance(rng, 0.35)) {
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
  if (s.stats.sehat <= 0) return die(s, s.sick ? `komplikasi ${s.sick.name}` : "kondisi tubuh yang terus melemah");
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
  // drop crushes that went nowhere so lists stay short
  s.people = s.people.filter((p) => !(p.role === "kenalan" && p.rel < 45));
}

// ============================ Actions ============================
const can = (s) => s.alive && !s.queue.length;

export const ACTIONS = [
  { id: "belajar", label: "Belajar giat", icon: "📚", minAge: 5, run: (s, rng) => `Kamu belajar sampai larut malam. ${bump(s, { ilmu: rint(rng, 2, 5), bahagia: -1 })}` },
  { id: "olahraga", label: "Olahraga pagi", icon: "🏃", minAge: 7, run: (s, rng) => `Kamu ${pick(rng, ["jogging keliling kompleks", "senam pagi di lapangan", "main badminton", "bersepeda ke alun-alun"])}. ${bump(s, { sehat: rint(rng, 2, 5), bahagia: 1 })}` },
  { id: "ibadah", label: "Ibadah & berdoa", icon: "🙏", minAge: 6, run: (s) => `Hatimu terasa lebih tenang. ${bump(s, { bahagia: 3, nama: 1 })}` },
  { id: "nongkrong", label: "Nongkrong di angkringan", icon: "☕", minAge: 15, cost: 50000, run: (s, rng) => { let t = `Ngopi dan ngobrol ngalor-ngidul sampai tengah malam. ${bump(s, { bahagia: 4 })}`; if (chance(rng, 0.25) && people(s, "teman").length < 8) { const f = addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -3, 3), rel: 55 }); t += ` Kamu kenal ${f.name}.`; } return t; } },
  { id: "gim", label: "Main gim seharian", icon: "🎮", minAge: 7, run: (s) => `Rank naik, tapi mata perih. ${bump(s, { bahagia: 4, ilmu: -1, sehat: -1 })}` },
  { id: "kerja_bakti", label: "Kerja bakti di kampung", icon: "🧹", minAge: 12, run: (s) => `Bersih-bersih selokan bareng warga, ditutup makan gorengan. ${bump(s, { nama: 4, sehat: 1 })}` },
  { id: "ronda", label: "Ronda malam", icon: "🔦", minAge: 17, run: (s, rng) => chance(rng, 0.1) ? `Kamu memergoki maling ayam dan jadi pahlawan kampung! ${bump(s, { nama: 9, bahagia: 3 })}` : `Jaga pos ronda sambil main gaple dan pukul kentongan. ${bump(s, { nama: 3, sehat: -1 })}` },
  { id: "kursus", label: "Kursus bahasa / komputer", icon: "💻", minAge: 12, cost: 2.5e6, run: (s, rng) => `Kamu ikut kursus selama tiga bulan. ${bump(s, { ilmu: rint(rng, 4, 8) })}` },
  { id: "jamu", label: "Minum jamu & pijat", icon: "🌿", minAge: 14, cost: 75000, run: (s) => `Beras kencur dan pijat tradisional bikin badan enteng. ${bump(s, { sehat: 2, bahagia: 1 })}` },
  { id: "berbagi", label: "Berbagi ke panti asuhan", icon: "🎁", minAge: 15, cost: 500000, run: (s) => `Kamu membawa sembako dan main bareng anak-anak panti. ${bump(s, { nama: 5, bahagia: 3 })}` },
  { id: "mudik", label: "Mudik hari raya", icon: "🚌", minAge: 18, cost: 2e6, when: (s) => parents(s).length > 0, run: (s) => { parents(s).forEach((p) => { p.rel = clamp(p.rel + 10); s.touched[p.id] = true; }); return `Mudik penuh macet, tapi sungkem ke orang tua membuat semua lelah hilang. ${bump(s, { bahagia: 7 })}`; } },
  { id: "liburan", label: "Liburan", icon: "🏝️", minAge: 18, cost: 7e6, run: (s, rng) => `Kamu liburan ke ${pick(rng, ["Labuan Bajo", "Raja Ampat", "Danau Toba", "Bromo", "Lombok", "Belitung", "Bali"])}. ${bump(s, { bahagia: 10, sehat: 1 })}` },
  {
    id: "berobat", label: "Berobat ke dokter", icon: "🩺", minAge: 0, when: (s) => !!s.sick || s.stats.sehat < 60,
    run: (s, rng) => {
      const cost = s.sick ? rint(rng, 1, 3) * s.sick.sev * 150000 : 200000;
      pay(s, cost);
      if (s.sick) { const n = s.sick.name; s.sick = null; return `Kamu berobat (${fmt(cost)} setelah BPJS) dan ${n} terkendali. ${bump(s, { sehat: 8 })}`; }
      return `Dokter menyarankan istirahat dan makan teratur. ${bump(s, { sehat: 4 })}`;
    },
  },
  { id: "jodoh", label: "Cari jodoh", icon: "💘", minAge: 17, when: (s) => !partner(s) && !sweetheart(s), run: (s, rng) => { const p = addPerson(s, rng, { role: "gebetan", gender: s.gender === "L" ? "P" : "L", age: Math.max(17, s.age + rint(rng, -4, 4)), rel: rint(rng, 30, 50), ethnic: rng() < 0.6 ? s.ethnic : pick(rng, Object.keys(ETHNIC)) }); return `Lewat teman, kamu kenalan dengan ${p.name} (${p.age} th, ${ETHNIC[p.ethnic].label}). Lihat di tab Relasi.`; } },
  { id: "taaruf", label: "Dikenalkan keluarga (ta'aruf)", icon: "🤝", minAge: 20, when: (s) => !partner(s) && !sweetheart(s), run: (s, rng) => { const p = addPerson(s, rng, { role: "gebetan", gender: s.gender === "L" ? "P" : "L", age: Math.max(19, s.age + rint(rng, -3, 3)), rel: 55, ethnic: rng() < 0.8 ? s.ethnic : pick(rng, Object.keys(ETHNIC)), extra: { taaruf: true } }); return `Keluarga memperkenalkanmu dengan ${p.name}. Kalau cocok, kalian bisa langsung ke lamaran.`; } },
];

export function availableActions(s) {
  return ACTIONS.filter((a) => s.age >= a.minAge && (!a.when || a.when(s)));
}

export function doAction(s, id, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const a = ACTIONS.find((x) => x.id === id);
  if (!a || s.age < a.minAge || (a.when && !a.when(s))) return { ok: false, msg: "Belum bisa dilakukan." };
  if (s.energy <= 0) return { ok: false, msg: "Waktu luangmu tahun ini sudah habis. Lanjut ke tahun berikutnya." };
  if (a.cost && s.money < a.cost) return { ok: false, msg: `Uangmu kurang (butuh ${fmt(a.cost)}).` };
  if (a.cost) pay(s, a.cost);
  s.energy -= 1;
  const msg = a.run(s, rng);
  log(s, msg, "neutral");
  return { ok: true, msg };
}

// ============================ People ============================
export function personActions(s, p) {
  const list = [{ id: "ngobrol", label: "Ngobrol" }, { id: "ajak", label: "Ajak jalan / makan (Rp 150 rb)" }, { id: "hadiah", label: "Beri hadiah (Rp 500 rb)" }];
  if (["ayah", "ibu"].includes(p.role) && s.age >= 8) list.push({ id: "minta_uang", label: "Minta uang" });
  if (p.role === "anak" && p.age >= 6) list.push({ id: "nasihat", label: "Beri nasihat" });
  if (["gebetan", "kenalan"].includes(p.role) && s.age >= 14) list.push({ id: "tembak", label: p.taaruf ? "Lanjut ke tahap kenal lebih jauh" : "Ungkapkan perasaan" });
  if ((p.role === "pacar" || (p.role === "gebetan" && p.taaruf)) && s.age >= 19) list.push({ id: "lamar", label: `Lamar (adat ${ETHNIC[p.ethnic].wedding.name})` });
  if (["pacar", "gebetan"].includes(p.role)) list.push({ id: "weton", label: "Hitung weton jodoh" });
  if (p.role === "pasangan" && !s.pregnant) list.push({ id: "anak", label: "Program punya anak" });
  if (p.role === "pacar") list.push({ id: "putus", label: "Putus" });
  if (p.role === "pasangan") list.push({ id: "cerai", label: "Cerai" });
  list.push({ id: "debat", label: "Bertengkar" });
  return list;
}

export function interact(s, pid, act, rng = Math.random) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
  const p = person(s, pid);
  if (!p || !p.alive) return { ok: false, msg: "Orang ini tidak ada." };
  const free = ["weton"].includes(act);
  if (!free && s.energy <= 0) return { ok: false, msg: "Waktu luangmu tahun ini sudah habis." };
  let msg;
  const up = (n) => { p.rel = clamp(p.rel + n); s.touched[p.id] = true; };
  switch (act) {
    case "ngobrol": up(rint(rng, 3, 8)); msg = `Kamu ngobrol panjang dengan ${p.name}. ${bump(s, { bahagia: 2 })}`; break;
    case "ajak": if (s.money < 150000) return { ok: false, msg: "Uangmu kurang." }; pay(s, 150000); up(rint(rng, 6, 12)); msg = `Kamu mengajak ${p.name} makan ${pick(rng, ["bakso", "sate padang", "seblak", "pecel lele", "mie ayam", "nasi padang"])}. ${bump(s, { bahagia: 3 })}`; break;
    case "hadiah": if (s.money < 500000) return { ok: false, msg: "Uangmu kurang." }; pay(s, 500000); up(rint(rng, 8, 15)); msg = `${p.name} senang sekali dengan hadiahmu.`; break;
    case "minta_uang": {
      const ok = chance(rng, 0.25 + p.rel / 250);
      if (ok) { const n = Math.round(rint(rng, 1, 10) * 100000 * (p.wealth ?? 1) * (s.age >= 18 ? 3 : 1)); earn(s, n); up(-2); msg = `${p.name} memberimu ${fmt(n)}.`; } else { up(-5); msg = `${p.name} menolak: "Belajar hemat, Nak."`; }
      break;
    }
    case "nasihat": up(rint(rng, 2, 6)); msg = `Kamu menasihati ${p.name} soal ${pick(rng, ["sopan santun", "pentingnya sekolah", "menabung", "menghormati orang tua"])}.`; break;
    case "tembak": {
      if (chance(rng, (p.rel - 20) / 70 + s.stats.nama / 500)) { p.role = "pacar"; up(10); msg = `${p.name} menerima perasaanmu. Kalian resmi bersama! ${bump(s, { bahagia: 10 })}`; }
      else { up(-15); msg = `${p.name} belum bisa menerima. Dekati lagi pelan-pelan. ${bump(s, { bahagia: -6 })}`; }
      break;
    }
    case "lamar": return propose(s, p, rng);
    case "weton": { const j = jodohWeton(s.weton.neptu, p.neptu); return { ok: true, msg: log(s, `Menurut hitungan Primbon, weton kamu (neptu ${s.weton.neptu}) dan ${p.name} (neptu ${p.neptu}) jatuh pada "${j.name}": ${j.text}. Ini tradisi, bukan kepastian.`) }; }
    case "anak": {
      const fem = s.gender === "P" ? s : p;
      const fertile = fem.age <= 44;
      if (fertile && chance(rng, 0.55)) { s.pregnant = true; msg = `Kabar bahagia: ${s.gender === "P" ? "kamu" : p.name} hamil! ${bump(s, { bahagia: 8 })}`; } else msg = "Belum diberi rezeki momongan tahun ini.";
      up(3);
      break;
    }
    case "putus": p.role = "mantan"; msg = `Kamu putus dengan ${p.name}. ${bump(s, { bahagia: -6 })}`; break;
    case "cerai": p.role = "mantan"; msg = `Kamu bercerai dengan ${p.name}. Keluarga besar ramai membicarakannya. ${bump(s, { bahagia: -12, nama: -5 })}`; break;
    case "debat": up(-rint(rng, 8, 18)); msg = `Kamu bertengkar hebat dengan ${p.name}. ${bump(s, { bahagia: -3 })}`; break;
    default: return { ok: false, msg: "Tidak dikenal." };
  }
  s.energy -= 1;
  log(s, msg);
  cleanupPeople(s);
  return { ok: true, msg };
}

function propose(s, p, rng) {
  const custom = ETHNIC[p.ethnic].wedding;
  const own = ETHNIC[s.ethnic].wedding;
  const cost = Math.round(Math.max(custom.cost, own.cost) * (0.8 + rng() * 0.4));
  const familyHelp = parents(s).length ? Math.min(0.6, avgWealth(s) * 0.4) : 0;
  const yours = Math.round(cost * (1 - familyHelp));
  const simple = s.money < yours;
  const simpleCost = 5e6;
  if (simple && s.money < simpleCost) return { ok: false, msg: `Biaya ${custom.name} sekitar ${fmt(cost)} (bagianmu ${fmt(yours)}). Pernikahan sederhana pun butuh minimal ${fmt(simpleCost)}. Nabung dulu.` };
  if (!chance(rng, (p.rel - 25) / 60 + (p.taaruf ? 0.25 : 0))) {
    p.rel = clamp(p.rel - 10);
    s.energy -= 1;
    return { ok: true, msg: log(s, `Keluarga ${p.name} meminta waktu untuk berpikir. Lamaranmu belum diterima. ${bump(s, { bahagia: -6 })}`, "bad") };
  }
  pay(s, simple ? simpleCost : yours);
  p.role = "pasangan";
  p.rel = clamp(p.rel + 15);
  delete p.taaruf;
  const jobs = JOBS.filter((j) => j.salary < 9e6 && !j.abroad && !j.viral);
  if (chance(rng, 0.6)) { const j = pick(rng, jobs); p.job = j.title; p.salary = j.salary; }
  s.energy -= 1;
  const mixed = p.ethnic !== s.ethnic ? ` Pernikahan dua budaya: ${own.name} bertemu ${custom.name}.` : "";
  if (simple) return { ok: true, msg: log(s, `Kamu menikah dengan ${p.name} secara sederhana, hanya dihadiri keluarga inti (${fmt(simpleCost)}). Tetangga sedikit berbisik, tapi kalian bahagia. ${bump(s, { bahagia: 14, nama: -1 })}`, "big") };
  return { ok: true, msg: log(s, `Kamu menikah dengan ${p.name}! Acara ${custom.name} digelar meriah, ${custom.note}.${mixed} Total biaya ${fmt(cost)}, kamu menanggung ${fmt(yours)}. ${bump(s, { bahagia: 18, nama: 5 })}`, "big") };
}

// ============================ Jobs ============================
export function jobBoard(s) {
  return JOBS.map((j) => {
    let reason = null;
    if (s.age < j.minAge) reason = `Minimal usia ${j.minAge}`;
    else if (inSchool(s) && !j.viral && !(s.edu.current.stage === "kuliah" && j.edu !== "s1" && !j.abroad)) reason = s.edu.current.stage === "kuliah" ? "Butuh ijazah sarjana" : "Masih sekolah";
    else if (EDU_RANK[s.edu.level] < EDU_RANK[j.edu]) reason = `Butuh ijazah ${EDU_LABEL[j.edu].replace("Lulus ", "")}`;
    else if (j.major && s.edu.major !== j.major) reason = `Butuh jurusan ${MAJORS.find((m) => m.id === j.major).label}`;
    else if (j.needs === "motor" && !hasAsset(s, "motor")) reason = "Butuh motor sendiri";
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
  const p = j.test ? 0.1 + (s.stats.ilmu - j.ilmu) / 60 : 0.55 + (s.stats.ilmu - j.ilmu) / 120 + (s.stats.nama - 50) / 300;
  if (!chance(rng, clamp(p, 0.03, 0.95))) {
    return { ok: true, hired: false, msg: log(s, j.test ? `Kamu ikut seleksi ${j.title} bersama ribuan pelamar, tapi nilaimu belum lolos passing grade.` : `Lamaranmu sebagai ${j.title} ditolak. "Kami akan menghubungi Anda kembali."`, "bad") };
  }
  if (s.job) log(s, `Kamu resign dari pekerjaan sebagai ${s.job.title}.`);
  s.job = { id: j.id, title: j.title, salary: Math.round(j.salary * (0.9 + rng() * 0.2)), years: 0, perf: 55, rank: 0 };
  return { ok: true, hired: true, msg: log(s, `Kamu diterima sebagai ${j.title} dengan gaji ${fmt(s.job.salary)}/bulan! ${bump(s, { bahagia: 8, nama: 2 })}`, "big") };
}

export const WORK_ACTIONS = [
  { id: "lembur", label: "Lembur", icon: "🌙" },
  { id: "rajin", label: "Kerja ekstra rajin", icon: "📈" },
  { id: "naik_gaji", label: "Minta naik gaji", icon: "💬" },
  { id: "resign", label: "Resign", icon: "🚪" },
];

export function work(s, act, rng = Math.random) {
  if (!can(s) || !s.job) return { ok: false, msg: "Kamu belum bekerja." };
  if (act === "resign") { const t = s.job.title; s.job = null; return { ok: true, msg: log(s, `Kamu resign dari pekerjaan sebagai ${t}. ${bump(s, { bahagia: 3 })}`) }; }
  if (act === "pensiun") return { ok: true, msg: retire(s) };
  if (s.energy <= 0) return { ok: false, msg: "Waktu luangmu tahun ini sudah habis." };
  s.energy -= 1;
  let msg;
  if (act === "lembur") { const n = Math.round(s.job.salary * 0.4); earn(s, n); s.job.perf = clamp(s.job.perf + 4); msg = `Lembur berminggu-minggu menghasilkan ${fmt(n)}. ${bump(s, { sehat: -3, bahagia: -2 })}`; }
  else if (act === "rajin") { s.job.perf = clamp(s.job.perf + rint(rng, 6, 12)); msg = `Atasanmu mulai memperhatikan kinerjamu. ${bump(s, { bahagia: -1 })}`; }
  else if (act === "naik_gaji") {
    if (chance(rng, (s.job.perf - 40) / 80)) { s.job.salary = Math.round(s.job.salary * 1.12); msg = `Permintaanmu disetujui! Gaji jadi ${fmt(s.job.salary)}/bulan. ${bump(s, { bahagia: 5 })}`; }
    else { s.job.perf = clamp(s.job.perf - 6); msg = `Atasan bilang "belum ada anggaran". ${bump(s, { bahagia: -3 })}`; }
  } else { s.energy += 1; return { ok: false, msg: "Tidak dikenal." }; }
  log(s, msg);
  return { ok: true, msg };
}

// ============================ Assets ============================
export function shop(s) {
  return ASSETS.map((a) => ({ ...a, ok: s.age >= a.minAge && (s.money >= a.price || (s.job && s.money >= a.price * 0.2 && !["emas"].includes(a.id))), credit: s.money < a.price }));
}

export function buy(s, id) {
  if (!can(s)) return { ok: false, msg: "Selesaikan pilihan yang tertunda dulu." };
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
