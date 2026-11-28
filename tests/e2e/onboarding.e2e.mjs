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
await page.getByLabel("Full legal name *").fill("Nur Haryanto");
await page.locator("input[type=date]").fill("1998-11-28");
await page.locator("input[type=time]").fill("01:30");
await page.getByLabel("Latitude").fill("-7.08");
await page.getByLabel("Longitude").fill("107.68");
await page.getByLabel("Time zone (IANA) *").selectOption("Asia/Jakarta");
await page.getByLabel("Sex (only where a method requires it)").selectOption("male");
await page.getByRole("button", { name: "Calculate all systems" }).click();
await page.waitForSelector("text=Instant calculation", { timeout: 30000 });

await page.getByRole("tab", { name: "Chinese Metaphysics" }).click();
assert.ok(await page.getByText("戊寅 癸亥 己卯 乙丑 — Day Master Ji Earth").isVisible(), "BaZi pillars rendered");
await page.getByRole("tab", { name: "Calendars" }).click();
assert.ok(await page.getByText("Sabtu Pahing, neptu 18, wuku Langkir").isVisible(), "Weton rendered");

// unknown time disables time-dependent systems
await page.getByRole("button", { name: "Edit data" }).click();
await page.getByLabel("Birth time accuracy *").selectOption("unknown");
await page.getByRole("button", { name: "Calculate all systems" }).click();
await page.waitForSelector("text=Instant calculation");
await page.getByRole("tab", { name: "Human Design" }).click();
assert.ok(await page.getByText("Additional data required").first().isVisible(), "Human Design disabled without time");

assert.deepEqual(errors, [], "no page errors");
await browser.close();
console.log("e2e onboarding: OK");
