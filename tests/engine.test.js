import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../js/util.js";
import { newLife, ageUp, choose, doAction, availableActions, jobBoard, applyJob, personActions, interact, shop, buy, work, obituary, gigBoard, gig, adopt, PETS, WORK_ACTIONS } from "../js/engine.js";
import { weton } from "../js/data.js";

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
  assert.ok(married > 30 && graduates > 10);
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
