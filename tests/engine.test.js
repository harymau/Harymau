import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../js/util.js";
import { newLife, ageUp, choose, doAction, availableActions, jobBoard, applyJob, personActions, interact, shop, buy, work, obituary } from "../js/engine.js";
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
    if (s.job && rng() < 0.3) work(s, ["lembur", "rajin", "naik_gaji"][Math.floor(rng() * 3)], rng);
    const ppl = s.people.filter((p) => p.alive && !["mantan"].includes(p.role));
    if (ppl.length) {
      const p = ppl[Math.floor(rng() * ppl.length)];
      const pa = personActions(s, p).filter((a) => !["cerai", "putus", "debat"].includes(a.id));
      interact(s, p.id, pa[Math.floor(rng() * pa.length)].id, rng);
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
    if (s.edu.level === "s1") graduates++;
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
