// End-to-end onboarding test for the free calculator.
// Usage: npm run build && npm start (or npm run dev), then: npm run test:e2e
// Requires the `playwright` package and a Chromium browser (npx playwright install chromium).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(`${BASE}/calculator`, { waitUntil: "networkidle" });
await page.getByLabel("Nama lengkap sesuai akta *").fill("Nur Haryanto");
await page.locator("input[type=date]").fill("1998-11-28");
await page.locator("input[type=time]").fill("01:30");
await page.getByLabel("Lintang").fill("-7.08");
await page.getByLabel("Bujur").fill("107.68");
await page.getByLabel("Zona waktu (IANA) *").selectOption("Asia/Jakarta");
await page.getByLabel("Jenis kelamin (hanya untuk metode tertentu)").selectOption("male");
await page.getByRole("button", { name: "Hitung semua sistem" }).click();
await page.waitForSelector("text=Perhitungan instan", { timeout: 30000 });

assert.ok(await page.getByText("Kesimpulan").first().isVisible(), "conclusion shown");
assert.ok(await page.getByText(/^Sang /).first().isVisible(), "archetype shown");
await page.getByRole("tab", { name: "Metafisika Tionghoa" }).click();
assert.ok(await page.getByText("戊寅 癸亥 己卯 乙丑 — Day Master Ji Tanah").isVisible(), "BaZi pillars rendered");
await page.getByRole("tab", { name: "Kalender" }).click();
assert.ok(await page.getByText("Sabtu Pahing, neptu 18, wuku Langkir").isVisible(), "Weton rendered");

// share dialog produces a privacy-safe PNG
await page.getByRole("button", { name: "Bagikan ke Story" }).click();
await page.waitForSelector('img[alt="Pratinjau kartu"]', { timeout: 20000 });
await page.getByLabel("Tutup").click();

// unknown time disables time-dependent systems
await page.getByRole("button", { name: "Ubah data" }).click();
await page.getByLabel("Ketepatan jam lahir *").selectOption("unknown");
await page.getByRole("button", { name: "Hitung semua sistem" }).click();
await page.waitForSelector("text=Perhitungan instan");
await page.getByRole("tab", { name: "Human Design" }).click();
assert.ok(await page.getByText("Perlu data tambahan").first().isVisible(), "Human Design disabled without time");

assert.deepEqual(errors, [], "no page errors");
await browser.close();
console.log("e2e onboarding: OK");
