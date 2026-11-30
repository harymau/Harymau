// Browser smoke test: plays a whole life by tapping through the UI.
// Usage: serve the folder (e.g. `python3 -m http.server 5173`) then `node tests/play.e2e.mjs [outDir]`
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:5173/";
const OUT = process.argv[2];
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices["iPhone 13"] });
// cloud saves: answer Supabase calls locally so the test runs offline
await ctx.route(/supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: r.request().url().includes("fame_top") || r.request().url().includes("save_get") ? "[]" : "null" }));
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text()) && errors.push(m.text()));
const shot = async (n) => OUT && p.screenshot({ path: `${OUT}/${n}.png` });

await p.goto(BASE);
await shot("01-start");
await p.selectOption("#f-eth", "sunda");
await p.click("text=Mulai hidup");
await p.waitForSelector(".ageup");
const topBefore = await p.locator(".top").boundingBox();

const resolve = async () => {
  for (let i = 0; i < 5 && (await p.locator(".choice[data-choose]").count()); i++) await p.locator(".choice[data-choose]").first().click();
};
for (let year = 0; year < 22; year++) {
  await resolve();
  if (await p.locator(".tomb").count()) break; // died young — still a valid run
  await p.click(".ageup");
  await resolve();
}
if (!(await p.locator(".tomb").count())) {
  await p.locator("#content").evaluate((el) => (el.scrollTop = 0));
  const topAfter = await p.locator(".top").boundingBox();
  if (Math.abs(topAfter.y - topBefore.y) > 1) errors.push(`character card moved while scrolling (${topBefore.y} -> ${topAfter.y})`);
}
if (await p.locator(".tomb").count()) { await p.click("text=Mulai hidup baru"); await p.click("text=Mulai hidup"); for (let y = 0; y < 18; y++) { await resolve(); if (!(await p.locator(".ageup").count())) break; await p.click(".ageup"); } await resolve(); }
await shot("02-diary");
for (const t of ["kegiatan", "kerja", "relasi", "harta", "tim"]) {
  await p.click(`[data-tab="${t}"]`);
  await shot(`03-${t}`);
}
// do an activity and open a person
await p.click('[data-tab="kegiatan"]');
const tile = p.locator(".tile:not([disabled])").first();
if (await tile.count()) await tile.click();
await p.click('[data-tab="relasi"]');
await p.locator("[data-person]").first().click();
await shot("04-person");
await p.locator("[data-act='close-overlay']").click({ position: { x: 5, y: 5 } });

// lifestyle: hobby, shop sheet, holiday sheet, owned items
await p.click('[data-tab="kegiatan"]');
await p.click('[data-sub="aktivitas:hobi"]');
const hob = p.locator('.tile[data-m="practiceHobby"]:not([disabled])').first();
if (await hob.count()) await hob.click();
await shot("06-hobi");
await p.click('[data-sub="aktivitas:belanja"]');
const item = p.locator(".tile[data-shop]:not([disabled])").first();
if (await item.count()) { await item.click(); await shot("07-beli"); await p.click(".sheet [data-act='close']"); }
await p.click('[data-sub="aktivitas:liburan"]');
const trip = p.locator(".tile[data-trip]:not([disabled])").first();
if (await trip.count()) { await trip.click(); await p.locator("[data-tripopt^='style:']").last().click(); await shot("08-liburan"); await p.click(".sheet [data-act='close']"); }
await p.click('[data-sub="aktivitas:punya"]');
// school / office social life
await p.click('[data-tab="kerja"]');
for (const k of ["sekolah", "kantor"]) {
  const seg = p.locator(`[data-sub="kerja:${k}"]`);
  if (!(await seg.count())) continue;
  await seg.click();
  const join = p.locator('[data-m="joinClub"]:not([disabled])').first();
  if (await join.count()) {
    await join.click();
    // tapping "Latihan" must not throw the player back to the top
    const practice = p.locator('[data-m="practiceClub"]').first();
    await practice.scrollIntoViewIfNeeded();
    await p.evaluate(() => document.addEventListener("pointerdown", () => { window.__top = document.getElementById("content").scrollTop; }, { capture: true, once: true }));
    await practice.click();
    const [was, now] = [await p.evaluate(() => window.__top), await p.$eval("#content", (c) => c.scrollTop)];
    if (was > 20 && Math.abs(was - now) > 4) errors.push(`scroll jumped after club practice (${was} -> ${now})`);
  }
  const act = p.locator('[data-m="schoolAct"], [data-m="officeAct"]').first();
  if (await act.count()) await act.click();
  await shot(`09-${k}`);
}
// choosing the last sub-tab keeps it in view
await p.click('[data-tab="harta"]');
const lastSub = await p.$$eval('.seg-tabs[data-key="harta"] button', (bs) => bs.at(-1).dataset.sub);
await p.click(`[data-sub="${lastSub}"]`);
const seen = await p.$eval('.seg-tabs[data-key="harta"]', (el) => { const on = el.querySelector(".on"); const l = on.offsetLeft - el.offsetLeft; return l >= el.scrollLeft - 1 && l + on.offsetWidth <= el.scrollLeft + el.clientWidth + 1; });
if (!seen) errors.push("the chosen sub-tab scrolled out of view");

// special careers & politics, and the new wealth tabs
await p.click('[data-tab="kerja"]');
await p.click('[data-sub="kerja:khusus"]');
await shot("11-khusus");
await p.click('[data-tab="harta"]');
for (const k of ["properti", "kendaraan", "koleksi"]) { await p.click(`[data-sub="harta:${k}"]`); await shot(`12-${k}`); }
await p.click('[data-tab="kegiatan"]');
const krim = p.locator('[data-sub="kegiatan:kriminal"]');
if (await krim.count()) { await krim.click(); await shot("13-kriminal"); }

// the team tab: every section opens, and shortcuts lead there
await p.click('[data-tab="tim"]');
for (const k of ["pro", "konsultan", "rumah", "karyawan"]) { const b2 = p.locator(`[data-sub="tim:${k}"]`); if (await b2.count()) await b2.click(); }
await shot("14-tim");

// every menu page opens
for (const page of ["profil", "silsilah", "statistik", "wasiat", "tantangan", "pencapaian", "mesin", "sutradara", "graves"]) {
  await p.click(".top [data-tab='menu']");
  await p.click(`.sheet [data-act='${page}']`);
  await shot(`10-${page}`);
  await p.locator(".overlay").click({ position: { x: 5, y: 5 } });
}

// play until death
let guard = 0;
while (!(await p.locator(".tomb").count()) && guard++ < 140) {
  await resolve();
  if (await p.locator(".tomb").count()) break;
  await p.click(".ageup");
}
await resolve();
await shot("05-obituary");
const dead = await p.locator(".tomb").count();
console.log(dead ? "life finished: " + (await p.locator(".stone b").textContent()) : "did not finish");
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no page errors");
await b.close();
process.exit(errors.length || !dead ? 1 : 0);
