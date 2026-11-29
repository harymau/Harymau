// Personal finance: lifestyle, taxes (PPh 21), BPJS, insurance, investments and the yearly cash-flow ledger.
import { clamp, rupiah } from "./util.js";
import { log, bump } from "./core.js";

const fmt = rupiah;

/** Moves money and records it in this year's ledger (positive = in, negative = out). */
export function flow(s, cat, amount) {
  const n = Math.round(amount);
  if (!n) return 0;
  s.money = Math.round(s.money + n);
  if (n > 0) { s.lifeStats ??= {}; s.lifeStats.earned = (s.lifeStats.earned ?? 0) + n; }
  s.ledgerNow ??= {};
  s.ledgerNow[cat] = (s.ledgerNow[cat] ?? 0) + n;
  return n;
}

// ---------------- Lifestyle ----------------
// base: multiplier on the basic cost of living; share: portion of income above the basics that gets spent.
export const LIFESTYLES = {
  hemat: { label: "Hemat", desc: "Masak sendiri, jarang jajan, tabungan maksimal", base: 0.8, share: 0.2, stat: { bahagia: -3 } },
  sederhana: { label: "Sederhana", desc: "Cukup, sesekali makan di luar", base: 1, share: 0.4, stat: {} },
  nyaman: { label: "Nyaman", desc: "Sering nongkrong, gadget baru, liburan", base: 1.3, share: 0.6, stat: { bahagia: 2 } },
  mewah: { label: "Mewah", desc: "Barang bermerek, kendaraan mahal, gaya hidup tinggi", base: 2, share: 0.85, stat: { bahagia: 4, nama: 1 } },
};

export function setLifestyle(s, id) {
  if (!LIFESTYLES[id]) return { ok: false, msg: "Tidak dikenal." };
  s.lifestyle = id;
  return { ok: true, msg: `Gaya hidup diubah ke ${LIFESTYLES[id].label}. Berlaku mulai tahun ini.` };
}

// ---------------- Taxes & social security ----------------
/** PTKP 2024: Rp 54 jt + Rp 4,5 jt if married + Rp 4,5 jt per dependant (max 3). */
export function ptkp(married, kids) {
  return 54e6 + (married ? 4.5e6 : 0) + Math.min(3, kids) * 4.5e6;
}
/** Progressive PPh 21 rates under UU HPP. */
export function pph21(annualGross, married, kids) {
  let taxable = Math.max(0, annualGross * 0.95 - ptkp(married, kids)); // 5% biaya jabatan
  const brackets = [[60e6, 0.05], [190e6, 0.15], [250e6, 0.25], [4500e6, 0.3], [Infinity, 0.35]];
  let tax = 0;
  for (const [size, rate] of brackets) {
    const part = Math.min(taxable, size);
    tax += part * rate;
    taxable -= part;
    if (taxable <= 0) break;
  }
  return Math.round(tax);
}
/** Employee share of BPJS: Kesehatan 1% + JHT 2% + JP 1% (simplified caps). */
export const bpjsEmployee = (monthly) => Math.round(Math.min(monthly, 12e6) * 0.01 * 12 + monthly * 0.02 * 12 + Math.min(monthly, 10e6) * 0.01 * 12);

// ---------------- Insurance ----------------
export const insurancePremium = (s) => Math.round((3.6e6 + Math.max(0, s.age - 30) * 120000) / 1000) * 1000;

export function toggleInsurance(s) {
  if (s.age < 18) return { ok: false, msg: "Asuransi bisa dibeli mulai usia 18." };
  s.insurance = !s.insurance;
  return { ok: true, msg: s.insurance ? `Kamu membeli asuransi kesehatan swasta. Premi ${fmt(insurancePremium(s))}/tahun; biaya berobat ditanggung.` : "Asuransi kesehatan dihentikan." };
}

// ---------------- Investments ----------------
// Returns are yearly, already net of final tax where applicable. sd = yearly volatility.
export const INVESTMENTS = [
  { id: "deposito", label: "Deposito bank", mean: 0.036, sd: 0, min: 1e6, note: "Bunga tetap ±3,6%/th bersih pajak, dijamin LPS" },
  { id: "sbn", label: "SBN ritel (obligasi negara)", mean: 0.058, sd: 0.004, min: 1e6, note: "Kupon ±5,8%/th bersih, dijamin negara" },
  { id: "reksadana", label: "Reksa dana campuran", mean: 0.07, sd: 0.1, min: 100000, note: "Rata-rata ±7%/th, bisa minus di tahun buruk" },
  { id: "saham", label: "Saham (indeks)", mean: 0.09, sd: 0.22, min: 1e6, fee: 0.004, note: "Jangka panjang ±9%/th, naik-turun tajam" },
  { id: "kripto", label: "Aset kripto", mean: 0.08, sd: 0.75, min: 100000, fee: 0.002, note: "Sangat spekulatif: bisa naik berlipat atau anjlok 80%" },
];

function gaussian(rng) {
  const u = Math.max(1e-9, rng());
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function invest(s, id, amount) {
  const inv = INVESTMENTS.find((x) => x.id === id);
  if (!inv) return { ok: false, msg: "Tidak dikenal." };
  if (s.age < 17) return { ok: false, msg: "Rekening investasi butuh KTP (usia 17)." };
  if (amount < inv.min) return { ok: false, msg: `Minimal ${fmt(inv.min)}.` };
  if (s.money < amount) return { ok: false, msg: `Uang tunaimu kurang (butuh ${fmt(amount)}).` };
  s.money -= amount;
  s.portfolio ??= {};
  s.portfolio[id] = (s.portfolio[id] ?? 0) + amount;
  return { ok: true, msg: log(s, `Kamu menempatkan ${fmt(amount)} di ${inv.label.toLowerCase()}.`) };
}

export function withdraw(s, id, amount) {
  const inv = INVESTMENTS.find((x) => x.id === id);
  const have = s.portfolio?.[id] ?? 0;
  if (!inv || have <= 0) return { ok: false, msg: "Tidak ada dana di sini." };
  const n = amount === "all" ? have : Math.min(have, amount);
  const fee = Math.round(n * (inv.fee ?? 0));
  s.portfolio[id] = have - n;
  s.money += n - fee;
  return { ok: true, msg: log(s, `Kamu mencairkan ${fmt(n)} dari ${inv.label.toLowerCase()}${fee ? ` (biaya ${fmt(fee)})` : ""}.`) };
}

export const portfolioValue = (s) => Object.values(s.portfolio ?? {}).reduce((t, v) => t + v, 0);

/** Applies one year of returns. Returns the total gain/loss. */
export function growPortfolio(s, rng) {
  let total = 0;
  const notes = [];
  for (const inv of INVESTMENTS) {
    const v = s.portfolio?.[inv.id] ?? 0;
    if (v <= 0) continue;
    const planner = (s.staff ?? []).some((x) => x.type === "k_keuangan");
    let r = inv.mean + (planner && inv.sd > 0.05 ? 0.02 : 0) + inv.sd * (planner ? 0.8 : 1) * gaussian(rng);
    if (inv.id === "kripto" && rng() < (planner ? 0.06 : 0.12)) r = -0.6 - rng() * 0.25; // crypto winter
    if (s.crisis && ["saham", "reksadana", "kripto"].includes(inv.id)) r -= 0.25;
    r = Math.max(-0.9, r);
    const g = Math.round(v * r);
    s.portfolio[inv.id] = v + g;
    total += g;
    if (Math.abs(r) >= 0.2) notes.push(`${inv.label} ${r > 0 ? "naik" : "turun"} ${Math.round(Math.abs(r) * 100)}%`);
  }
  s.ledgerNow ??= {};
  if (total) s.ledgerNow["Hasil investasi"] = (s.ledgerNow["Hasil investasi"] ?? 0) + total;
  if (notes.length) log(s, `Portofolio: ${notes.join(", ")}.`, total >= 0 ? "good" : "bad");
  return total;
}

/** Emergency-fund health: months of spending covered by cash. */
export function emergencyMonths(s) {
  const out = Object.values(s.ledger?.items ?? {}).filter((v) => v < 0).reduce((t, v) => t - v, 0);
  const monthly = out / 12;
  return monthly > 0 ? clamp(Math.round((Math.max(0, s.money) / monthly) * 10) / 10, 0, 999) : null;
}

export function lifestyleEffect(s) {
  const st = LIFESTYLES[s.lifestyle ?? "sederhana"].stat;
  return Object.keys(st).length ? bump(s, st) : "";
}
