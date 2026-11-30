import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../js/util.js";
import { newLife, ageUp, choose, doAction, availableActions, jobBoard, applyJob, personActions, interact, shop, buy, work, obituary, gigBoard, gig, adopt, PETS, WORK_ACTIONS } from "../js/engine.js";
import { weton } from "../js/data.js";
import * as LIFE from "../js/engine.js";

function playLife(seed) {
  const rng = seeded(seed);
  const s = newLife({}, rng);
  let guard = 0;
  while (s.alive && guard++ < 200) {
    while (s.queue.length) choose(s, Math.floor(rng() * s.queue[0].choices.length), rng);
    if (!s.alive) break;
    // random play: a few actions, sometimes jobs, people, assets
    const acts = availableActions(s);
    for (let i = 0; i < 3 && acts.length; i++) doAction(s, acts[Math.floor(rng() * acts.length)].id, rng);
    const jobs = jobBoard(s).filter((j) => j.ok);
    if (!s.job && jobs.length && rng() < 0.6) applyJob(s, jobs[Math.floor(rng() * jobs.length)].id, rng);
    const wa = WORK_ACTIONS.filter((w) => w.id !== "resign");
    if (s.job && rng() < 0.4) work(s, wa[Math.floor(rng() * wa.length)].id, rng);
    const gigs = gigBoard(s).filter((g) => g.ok);
    if (gigs.length && rng() < 0.4) gig(s, gigs[Math.floor(rng() * gigs.length)].id, rng);
    if (rng() < 0.05) adopt(s, PETS[Math.floor(rng() * PETS.length)].id, rng);
    const ppl = s.people.filter((p) => p.alive && !["mantan"].includes(p.role));
    if (ppl.length) {
      const p = ppl[Math.floor(rng() * ppl.length)];
      const pa = personActions(s, p).filter((a) => !["cerai", "putus", "debat", "lepas"].includes(a.id));
      for (let k = 0; k < 2; k++) interact(s, p.id, pa[Math.floor(rng() * pa.length)].id, rng);
    }
    const buyable = shop(s).filter((a) => a.ok);
    if (buyable.length && rng() < 0.15) buy(s, buyable[Math.floor(rng() * buyable.length)].id);
    if (s.age >= 10 && rng() < 0.3) { const { Life, manage } = LIFE; const h = Life.HOBBIES[Math.floor(rng() * Life.HOBBIES.length)]; manage(s, "practiceHobby", h.id, rng); }
    if (s.age >= 18 && rng() < 0.1) { const { Life, manage } = LIFE; const it = Life.ITEMS[Math.floor(rng() * Life.ITEMS.length)]; manage(s, "buyItem", it.id, rng() < 0.5 ? "marketplace" : "resmi", rng); }
    if (s.age >= 18 && rng() < 0.08) { const { Life, manage } = LIFE; const d = Life.DESTINATIONS[Math.floor(rng() * 10)]; manage(s, "takeTrip", d.id, "hemat", "sendiri", rng); }
    while (s.queue.length && s.alive) choose(s, Math.floor(rng() * s.queue[0].choices.length), rng);
    if (!s.alive) break;
    ageUp(s, rng);
    for (const k of Object.keys(s.stats)) assert.ok(s.stats[k] >= 0 && s.stats[k] <= 100, `${k} out of range`);
    assert.ok(Number.isFinite(s.money), "money finite");
  }
  while (s.queue.length && s.alive) choose(s, 0, rng);
  return s;
}

test("300 random lives play to the end without errors", () => {
  const ages = [];
  let married = 0, graduates = 0, kids = 0;
  for (let i = 1; i <= 300; i++) {
    const s = playLife(i);
    assert.equal(s.alive, false, "life should end");
    assert.ok(s.age < 120);
    ages.push(s.age);
    if (s.people.some((p) => p.role === "pasangan")) married++;
    if (["s1", "s2"].includes(s.edu.level)) graduates++;
    kids += s.people.filter((p) => p.role === "anak").length;
    const o = obituary(s);
    assert.ok(o.name && o.years);
    JSON.parse(JSON.stringify(s)); // state must stay serialisable for saving
  }
  const avg = ages.reduce((a, b) => a + b, 0) / ages.length;
  console.log(`avg age ${avg.toFixed(1)}, married ${married}/300, graduates ${graduates}/300, kids ${kids}`);
  assert.ok(avg > 45 && avg < 95, `average lifespan plausible (${avg})`);
  assert.ok(married > 20 && graduates > 10);
});

test("an idle player (never works) never falls into an endless debt spiral", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed);
    const s = newLife({}, rng);
    while (s.alive) {
      while (s.queue.length) choose(s, 0, rng);
      if (!s.alive) break;
      ageUp(s, rng);
      assert.ok(s.money - s.debt > -150e6, `seed ${seed} age ${s.age}: ${s.money}`);
    }
  }
});

test("weton anchor: 17 Aug 1945 is Jumat Legi", () => {
  assert.equal(weton(new Date(1945, 7, 17)).name, "Jumat Legi");
  assert.equal(weton(new Date(1945, 7, 17)).neptu, 11);
});

test("Balinese names follow birth order", () => {
  for (let i = 0; i < 20; i++) {
    const s = newLife({ ethnic: "bali" }, seeded(i));
    assert.match(s.name, /^(I|Ni) (Wayan|Putu|Gede|Made|Kadek|Nyoman|Komang|Ketut) /);
  }
});

test("cannot advance with a pending choice", () => {
  const rng = seeded(7);
  const s = newLife({}, rng);
  for (let i = 0; i < 40 && !s.queue.length; i++) ageUp(s, rng);
  if (s.queue.length) assert.throws(() => ageUp(s, rng));
});

test("every action, gig and person action can run without throwing", () => {
  const rng = seeded(99);
  for (let seed = 0; seed < 30; seed++) {
    const s = newLife({}, seeded(seed));
    while (s.alive && s.age < 60) {
      while (s.queue.length) choose(s, 0, rng);
      if (!s.alive) break;
      s.money += 50e6; // let every paid option run
      for (const a of availableActions(s)) { s.energy = 6; doAction(s, a.id, rng); }
      for (const g of gigBoard(s).filter((x) => x.ok)) { s.energy = 6; gig(s, g.id, rng); }
      for (const p of s.people.filter((x) => x.alive)) for (const a of personActions(s, p)) { if (["lepas", "cerai", "putus", "lamar"].includes(a.id)) continue; s.energy = 6; interact(s, p.id, a.id, rng); }
      while (s.queue.length) choose(s, 0, rng);
      if (s.alive) ageUp(s, rng);
    }
  }
});

test("talent jobs unlock with skills; selection jobs check health", () => {
  const s = newLife({ ethnic: "jawa" }, seeded(3));
  s.age = 20; s.edu.level = "sma";
  const b = (id) => jobBoard(s).find((j) => j.id === id);
  assert.match(b("penyanyi").reason, /Musik/);
  s.skills.musik = 70;
  assert.equal(b("penyanyi").ok, true);
  s.stats.sehat = 50;
  assert.match(b("polisi").reason, /Sehat/);
});

test("loans: borrow, interest, repay; requests to earning relatives", async () => {
  const { loanOptions, borrow, repay, totalDebt } = await import("../js/engine.js");
  const rng = seeded(11);
  const s = newLife({}, rng);
  s.age = 25; s.stats.nama = 60;
  const warung = loanOptions(s).find((l) => l.id === "warung");
  assert.equal(warung.ok, true);
  const before = s.money;
  borrow(s, "warung", 300000, rng);
  assert.equal(s.money, before + 300000);
  assert.equal(totalDebt(s), 300000);
  const bank = loanOptions(s).find((l) => l.id === "bank");
  assert.match(bank.reason, /pekerjaan/);
  const d = s.debts[0];
  s.money += 1e6;
  repay(s, d.id, "all");
  assert.equal(totalDebt(s), 0);
  // sibling with income can be asked for money and lend money
  const sib = s.people.find((p) => p.role === "saudara") ?? (s.people.push({ id: "x1", role: "saudara", name: "Kakak", gender: "L", age: 30, rel: 90, alive: true, neptu: 10 }), s.people.at(-1));
  sib.salary = 8e6; sib.age = 30; sib.rel = 100;
  assert.ok(personActions(s, sib).some((a) => a.id === "minta_uang"));
  assert.ok(personActions(s, sib).some((a) => a.id === "pinjam"));
});

test("crime: caught -> trial -> prison -> release, with lasting record", async () => {
  const { crime, Biz, jobBoard: jb } = await import("../js/engine.js");
  let jailed = 0, released = 0, blocked = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const rng = seeded(seed);
    const s = newLife({}, rng);
    s.age = 20; s.edu.current = null; s.edu.level = "sma"; s.energy = 6;
    for (let k = 0; k < 6 && !s.queue.length; k++) crime(s, "curanmor", rng);
    if (!s.queue.length) continue;
    choose(s, 1, rng); // prodeo
    assert.ok(s.prison, "sentenced");
    jailed++;
    assert.match(jb(s).find((j) => j.id === "satpam").reason, /hukuman/);
    let guard = 0;
    while (s.prison && s.alive && guard++ < 10) { while (s.queue.length) choose(s, 0, rng); ageUp(s, rng); }
    if (!s.prison && s.alive) {
      released++;
      s.stats.sehat = 90; s.age = 21;
      if (/SKCK/.test(jb(s).find((j) => j.id === "polisi").reason ?? "")) blocked++;
    }
  }
  assert.ok(jailed > 5 && released > 3 && blocked === released, `${jailed} ${released} ${blocked}`);
});

test("business: start, hire, run a year with a real P&L, sell", async () => {
  const { manage } = await import("../js/engine.js");
  const rng = seeded(4);
  const s = newLife({ ethnic: "sunda", place: "Bandung" }, rng);
  s.age = 30; s.edu.current = null; s.money = 100e6;
  assert.equal(manage(s, "startBusiness", "warung_makan").ok, true);
  const b = s.businesses[0];
  const c = b.candidates[0];
  assert.equal(manage(s, "hire", b.uid, c.id).ok, true);
  ageUp(s, rng);
  while (s.queue.length) choose(s, 0, rng);
  const l = b.last;
  assert.ok(l.revenue > 0 && l.wages > 0);
  assert.equal(l.profit, l.revenue - l.cogs - l.wages - l.rent - l.promo - l.upkeep - l.theft - l.tax);
  assert.ok(s.ledger.items[`Laba ${b.name}`] !== undefined);
  const r = manage(s, "sellBusiness", b.uid);
  assert.equal(r.ok, true);
  assert.equal(s.businesses.length, 0);
});

test("finance: PPh 21 brackets and investments", async () => {
  const { pph21 } = await import("../js/engine.js");
  assert.equal(pph21(54e6 / 0.95, false, 0), 0);           // at PTKP: no tax
  assert.equal(pph21((54e6 + 60e6) / 0.95, false, 0), 3e6); // first 60 jt taxable at 5%
  const { invest } = await import("../js/economy.js");
  const s = newLife({}, seeded(2)); s.age = 25; s.money = 10e6;
  assert.equal(invest(s, "deposito", 5e6).ok, true);
  assert.equal(s.money, 5e6);
});

test("vices cost money every year; consultants and bodyguards have real effects; no yearly action cap", async () => {
  const { manage } = await import("../js/engine.js");
  const rng = seeded(21);
  const s = newLife({}, rng);
  s.age = 25; s.edu.current = null; s.money = 500e6;
  for (let i = 0; i < 12; i++) doAction(s, "rokok", rng); // unlimited, but effects shrink
  assert.ok(s.habits.rokok >= 50);
  assert.ok(s.used.rokok === 12);
  ageUp(s, rng);
  while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.ledger.items.Rokok < 0, "smoking shows up in the cash-flow report");
  assert.equal(manage(s, "hireStaff", "pengawal").ok, true);
  assert.equal(manage(s, "hireStaff", "k_keuangan").ok, true);
  ageUp(s, rng);
  while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.ledger.items["Honor konsultan"] < 0 && s.ledger.items["Gaji pekerja rumah"] < 0);
  const { EVENTS } = await import("../js/events.js");
  const rob = EVENTS.find((e) => e.id === "rampok");
  const before = s.money;
  rob.auto(s, rng);
  assert.equal(s.money, before, "bodyguard prevents the robbery");
});

test("lifestyle: shopping wears out, holidays cost per person, hobbies level up and fade", async () => {
  const { manage, Life } = await import("../js/engine.js");
  const rng = seeded(31);
  const s = newLife({}, rng);
  s.age = 28; s.edu.current = null; s.money = 300e6; s.docs.paspor = true;
  assert.equal(manage(s, "buyItem", "earbuds", "resmi").ok, true);
  assert.equal(s.items.length, 1);
  for (let y = 0; y < 3; y++) { ageUp(s, rng); while (s.queue.length) choose(s, 0, rng); }
  assert.ok(!s.items.some((i) => i.id === "earbuds"), "earbuds break after their lifespan");
  const before = s.debts.length;
  manage(s, "buyItem", "laptop", "paylater");
  assert.equal(s.debts.length, before + 1, "PayLater becomes a debt");
  const solo = Life.tripCost(s, "bali", "standar", "sendiri");
  assert.ok(Life.tripCost(s, "bali", "mewah", "sendiri") > solo);
  const m = s.money;
  const r = manage(s, "takeTrip", "tokyo", "hemat", "sendiri");
  assert.equal(r.ok, true);
  assert.ok(r.story && s.money < m);
  for (let i = 0; i < 25; i++) manage(s, "practiceHobby", "fotografi");
  assert.ok(s.hobbies.fotografi.lvl >= 60, `level ${s.hobbies.fotografi.lvl}`);
  const lvl = s.hobbies.fotografi.lvl;
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  assert.ok((s.hobbies.fotografi?.lvl ?? 0) < lvl, "neglected hobbies fade");
  JSON.parse(JSON.stringify(s));
});

test("what you can do with people depends on age: babies can't talk", () => {
  const s = newLife({}, seeded(5));
  const mom = s.people.find((p) => p.role === "ibu");
  const ids = () => personActions(s, mom).map((a) => a.id);
  assert.ok(!ids().includes("ngobrol") && ids().includes("senyum"), "a newborn only smiles and gets carried");
  s.age = 3;
  assert.ok(ids().includes("ngobrol") && !ids().includes("curhat") && !ids().includes("debat"));
  s.age = 12;
  assert.ok(ids().includes("curhat") && ids().includes("debat"));
  const baby = { id: "bb", role: "anak", name: "Bayi", gender: "L", age: 0, rel: 90, alive: true };
  s.age = 30; s.people.push(baby);
  assert.deepEqual(personActions(s, baby).map((a) => a.id).filter((x) => ["ngobrol", "curhat", "nasihat", "debat"].includes(x)), []);
});

test("family is labelled clearly: kakak/adik, grandparents, uncles and aunts by side, cousins", async () => {
  const { relLabel, callOf } = await import("../js/kin.js");
  let kin = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const s = newLife({ ethnic: "jawa" }, seeded(seed));
    for (const p of s.people.filter((x) => x.role === "saudara")) assert.match(relLabel(s, p), /^(Kakak|Adik|Saudara kembar) (laki-laki|perempuan)$/);
    for (const p of s.people.filter((x) => ["paman", "bibi"].includes(x.role))) {
      assert.match(relLabel(s, p), /· (kakak|adik) (ayah|ibu)$/);
      assert.match(callOf(s, p), /^(Pakde|Paklik|Bude|Bulik) /);
      kin++;
    }
    const first = (n) => n.split(" ").find((w) => !["Siti", "Muhammad"].includes(w));
    assert.ok(!s.people.map((p) => first(p.name)).includes(first(s.name)), "nobody shares the player's given name");
  }
  assert.ok(kin > 30);
  // old saves get relatives added once
  const { migrate } = await import("../js/engine.js");
  const old = newLife({}, seeded(3));
  old.people = old.people.filter((p) => !["kakek", "nenek", "paman", "bibi", "sepupu"].includes(p.role));
  delete old.flags.kin;
  migrate(old);
  assert.ok(old.people.some((p) => ["paman", "bibi"].includes(p.role)));
  const n = old.people.length;
  migrate(old);
  assert.equal(old.people.length, n);
});

test("school and office relationships shape the future", async () => {
  const { manage, Social } = await import("../js/engine.js");
  const rng = seeded(8);
  const s = newLife({}, rng);
  while (s.age < 8) { while (s.queue.length) choose(s, 0, rng); ageUp(s, rng); }
  while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.people.some((p) => p.role === "sekelas" && p.stage === "sd"), "classmates on the first day of school");
  assert.ok(s.people.some((p) => p.role === "guru" && p.stage === "sd"), "a homeroom teacher");
  const club = Social.clubList(s)[0].id;
  assert.equal(manage(s, "joinClub", club).ok, true);
  for (let i = 0; i < 8; i++) manage(s, "practiceClub", club, rng);
  assert.ok(s.school.clubs[club].lvl > 20);
  const before = s.school.pop;
  manage(s, "schoolAct", "panitia");
  assert.ok(s.school.pop >= before);
  // graduating keeps close classmates as alumni
  const mate = s.people.find((p) => p.role === "sekelas" && p.stage === "sd");
  mate.rel = 90;
  while (s.edu.current?.stage === "sd") { while (s.queue.length) choose(s, 0, rng); ageUp(s, rng); }
  assert.ok(mate.alumni, "a close classmate stays in your network");
  // achievements and a recommendation raise the admission score
  s.school.achievements.push({ text: "Juara olimpiade", tags: ["sains"], age: 16 }, { text: "Ketua OSIS", tags: ["pemimpin"], lead: true, age: 16 });
  s.school.recs = 1;
  assert.ok(Social.admissionBonus(s).score >= 9 && Social.admissionBonus(s).scholarship);
  assert.ok(Social.cvBonus(s, "peneliti").bonus > 0);
  // an insider with a job helps applications
  mate.rel = 95; mate.age = 30; mate.salary = 8e6;
  assert.ok(Social.network(s, 65).includes(mate));
});

test("relationships: in-laws on marriage, enemies, estrangement, grandchildren", async () => {
  const { interact: act, personActions: pa } = await import("../js/engine.js");
  const rng = seeded(12);
  const s = newLife({ gender: "L" }, rng);
  s.age = 30; s.edu.current = null; s.money = 200e6;
  const { loveGender } = await import("../js/core.js");
  assert.equal(loveGender(s), "P", "love interests are always the opposite gender");
  const p = { id: "x9", role: "pacar", name: "Rani Putri", gender: "P", age: 30, rel: 100, alive: true, ethnic: s.ethnic, neptu: 10, compat: 90, trust: 80, loyal: 90 };
  s.people.push(p);
  for (let i = 0; i < 6 && p.role !== "pasangan"; i++) act(s, p.id, "lamar", rng);
  assert.equal(p.role, "pasangan");
  assert.ok(s.people.some((x) => x.role === "mertua"), "in-laws join the family");
  const f = { id: "f1", role: "teman", name: "Joko Santoso", gender: "L", age: 30, rel: 20, alive: true, ethnic: s.ethnic };
  s.people.push(f);
  act(s, f.id, "hina", rng);
  assert.equal(f.role, "musuh");
  const dad = s.people.find((x) => x.role === "ayah");
  if (dad.alive) { act(s, dad.id, "putus_keluarga", rng); assert.ok(dad.estranged); assert.ok(pa(s, dad).some((a) => a.id === "rekonsiliasi")); }
  const { addGrandchild } = await import("../js/relations.js");
  const kid = { id: "k1", role: "anak", name: "Budi", gender: "L", age: 28, rel: 80, alive: true };
  s.people.push(kid);
  const c = addGrandchild(s, kid, rng);
  assert.equal(c.role, "cucu");
});

test("careers: interview & offer, corporate ladder to CEO, special careers, postgraduate study", async () => {
  const { manage, Careers, Edu } = await import("../js/engine.js");
  const rng = seeded(41);
  const s = newLife({}, rng);
  s.age = 24; s.edu.current = null; s.edu.level = "s1"; s.edu.major = "ekonomi"; s.stats.ilmu = 90; s.stats.karisma = 80; s.money = 500e6;
  const r = applyJob(s, "staf", rng);
  assert.ok(r.pending && s.queue[0].id === "wawancara");
  for (let i = 0; i < 4 && s.queue.length; i++) choose(s, 0, rng);
  // the ladder has seven steps and needs an MBA at the top
  const j = { id: "staf", title: "Staf administrasi" };
  assert.equal(Careers.rankTitle(j, 6), "Direktur utama (CEO)");
  s.job = { id: "staf", title: "x", salary: 1e7, years: 10, perf: 90, rank: 4, rep: 80 };
  assert.match(Careers.rankBlock(s, j, 5), /MBA/);
  assert.equal(manage(s, "enrollProgram", "mba").ok, true);
  for (let y = 0; y < 2; y++) { ageUp(s, rng); while (s.queue.length) choose(s, 0, rng); }
  assert.ok(s.edu.certs.includes("mba"));
  assert.equal(Careers.rankBlock(s, j, 5), "");
  // special career
  s.skills.musik = 80;
  assert.equal(manage(s, "startCareer", "musisi").ok, true);
  for (let i = 0; i < 6; i++) manage(s, "careerAct", "label", rng);
  manage(s, "careerAct", "latihan", rng);
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.job?.special === "musisi" || !s.job);
});

test("assets: rentals pay, vehicles count as transport, auctions, black market, acquisitions", async () => {
  const { manage } = await import("../js/engine.js");
  const { hasAsset, netWorth } = await import("../js/core.js");
  const rng = seeded(77);
  const s = newLife({}, rng);
  s.age = 35; s.edu.current = null; s.money = 400e9;
  assert.equal(manage(s, "buyProperty", "kos", "tunai").ok, true);
  const pr = s.properties[0];
  for (let i = 0; i < 6 && !pr.tenant; i++) manage(s, "propertyAction", pr.uid, "sewakan", "murah", rng);
  assert.ok(pr.tenant, "found a tenant");
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.ledger.items["Pendapatan sewa properti"] > 0);
  assert.equal(manage(s, "buyVehicle", "matic", "tunai").ok, true);
  assert.ok(hasAsset(s, "motor"));
  assert.equal(manage(s, "buyVehicle", "jet", "tunai").ok, true);
  const before = netWorth(s);
  manage(s, "blackMarket", "keris", rng);
  manage(s, "bid", "lukisan", 4, rng);
  assert.ok(Number.isFinite(netWorth(s)) && before > 0);
  assert.equal(manage(s, "acquireBusiness", "kedai_kopi", rng).ok, true);
  assert.ok(s.businesses[0].staff.length >= 3);
  assert.equal(manage(s, "renameBusiness", s.businesses[0].uid, "Kopi Senja").ok, true);
  assert.equal(s.businesses[0].name, "Kopi Senja");
});

test("crime, health, politics, fame and emigration systems", async () => {
  const { manage, Crime, Pol, Health } = await import("../js/engine.js");
  const rng = seeded(90);
  const s = newLife({}, rng);
  s.age = 30; s.edu.current = null; s.money = 900e9; s.docs.paspor = true;
  assert.ok(Crime.CRIMES.some((c) => c.id === "rampok_bank") && Crime.CRIMES.some((c) => c.id === "bunuh"));
  assert.equal(manage(s, "joinGang").ok, false, "needs street cred first");
  s.traits.reputasiJalanan = 40;
  assert.equal(manage(s, "joinGang", rng).ok, true);
  for (let i = 0; i < 8; i++) manage(s, "gangAct", "tugas", rng);
  s.heat = 90;
  let investigated = false;
  for (let y = 0; y < 4; y++) { ageUp(s, rng); if (s.queue.some((q) => q.id === "penyelidikan")) investigated = true; while (s.queue.length) choose(s, 0, rng); if (s.prison) break; }
  assert.ok(investigated, "heavy heat brings an investigation");
  // politics (clean record needed)
  const p2 = newLife({}, seeded(91));
  p2.age = 35; p2.edu.current = null; p2.money = 900e9; p2.stats.nama = 90; p2.stats.karisma = 90; p2.traits.ketenaran = 60;
  assert.equal(manage(p2, "joinParty", Pol.PARTIES[0]).ok, true);
  let won = false;
  for (let i = 0; i < 10 && !won; i++) { manage(p2, "runCampaign", "kades", 2, ["jalan", "sehat"], seeded(i)); won = !!p2.politics.office; }
  assert.ok(won, "a popular candidate can win");
  assert.equal(manage(p2, "termAct", "program", rng).ok, true);
  // health
  assert.ok(Health.HEALTH_ACTIONS.some((a) => a.id === "psikiater"));
  // emigration
  const e = newLife({}, seeded(92)); e.age = 30; e.money = 100e6; e.docs.paspor = true; e.edu.current = null;
  assert.equal(manage(e, "emigrate", "Jepang").ok, true);
  assert.equal(e.country, "Jepang");
  assert.equal(Pol.currentSeason(new Date(2027, 7, 10)).id, "agustus");
});

test("team: an investment manager manages money, an artist manager boosts a career, dishonest hires can steal", async () => {
  const { manage, Team } = await import("../js/engine.js");
  const rng = seeded(55);
  const s = newLife({}, rng);
  s.age = 30; s.edu.current = null; s.money = 2e9; s.skills.musik = 90;
  assert.equal(manage(s, "hireTeam", "manajer_artis", "c0").ok, false, "needs an entertainment career first");
  assert.equal(manage(s, "startCareer", "musisi").ok, true);
  const c = Team.candidates(s, "manajer_artis");
  assert.equal(c.length, 3);
  assert.equal(manage(s, "hireTeam", "manajer_artis", c[1].id).ok, true);
  assert.ok(Team.careerBoost(s).income > 1);
  const best = Team.candidates(s, "manajer_investasi").sort((a, b) => b.honesty - a.honesty)[0];
  assert.equal(manage(s, "hireTeam", "manajer_investasi", best.id).ok, true);
  assert.equal(manage(s, "setRisk", "konservatif").ok, true);
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  const invested = Object.values(s.portfolio).reduce((t, v) => t + v, 0);
  assert.ok(invested > 1e9, `money was invested (${invested})`);
  assert.ok(s.ledger.items["Fee manajer investasi pribadi"] < 0, "the manager charges a fee");
  // a crook eventually runs off with money
  s.team = s.team.map((m) => ({ ...m, honesty: 0 }));
  let stolen = false;
  for (let y = 0; y < 15 && !stolen; y++) { ageUp(s, rng); while (s.queue.length) choose(s, 0, rng); stolen = !s.team.some((m) => m.role === "manajer_investasi"); }
  assert.ok(stolen);
});

test("casino needs age and a passport, charges the trip once a year and builds a gambling habit", () => {
  const { manage, Casino } = LIFE;
  const rng = seeded(77);
  const s = newLife({}, rng);
  s.age = 18; s.money = 1e9;
  assert.equal(manage(s, "gamble", "slot", 1e6).ok, false, "too young");
  s.age = 25;
  assert.equal(manage(s, "gamble", "slot", 1e6).ok, false, "no passport");
  s.docs.paspor = true;
  const before = s.money;
  for (const g of Casino.GAMES) assert.equal(manage(s, "gamble", g.id, 1e6).ok, true, g.id);
  assert.ok(s.money < before + 100e6);
  assert.equal(s.used.kasino_trip, 1, "trip paid once");
  assert.ok(s.habits.judi > 0);
  assert.equal(manage(s, "gamble", "slot", 123).ok, false, "only listed bets");
  assert.equal(manage(s, "lottery").ok, true);
  s.habits.judi = 90;
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.ledger.items.Judi < 0, "a strong habit drains money every year");
});

test("dreams can be picked, are capped at three open ones and come true", () => {
  const { manage, Nus } = LIFE;
  const rng = seeded(5);
  const s = newLife({}, rng);
  s.age = 20;
  for (const id of ["nikah", "rumah", "miliarder"]) assert.equal(manage(s, "setDream", id).ok, true);
  assert.equal(manage(s, "setDream", "anak").ok, false, "max three");
  assert.equal(manage(s, "setDream", "rumah").ok, true, "tapping again lets it go");
  s.money = 2e9;
  ageUp(s, rng); while (s.queue.length) choose(s, 0, rng);
  assert.ok(s.dreams.find((x) => x.id === "miliarder").done);
  assert.ok(Nus.zodiac("2000-08-09").label === "Leo");
  assert.equal(Nus.shio(2024), "Naga");
});

test("hajatan: sunatan only for sons of the right age, once", () => {
  const rng = seeded(9);
  const s = newLife({}, rng);
  s.age = 35; s.money = 1e9;
  assert.ok(!availableActions(s).some((a) => a.id === "sunatan"));
  s.people.push({ id: "k1", name: "Bima", role: "anak", gender: "L", age: 8, alive: true, rel: 60 });
  assert.ok(availableActions(s).some((a) => a.id === "sunatan"));
  assert.equal(doAction(s, "sunatan", rng).ok, true);
  assert.ok(!availableActions(s).some((a) => a.id === "sunatan"));
  assert.ok(availableActions(s).some((a) => a.id === "hajatan_besar"));
});
