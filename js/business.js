// Businesses (UMKM) with employees, and household staff.
// Yearly model: demand (price, promotion, reputation, market) vs capacity (people x skill x morale)
// -> units sold -> revenue - HPP - wages(+BPJS+THR) - rent - promotion - upkeep - tax = profit.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { ETHNIC, makeName } from "./data.js";
import { bump, log } from "./core.js";
import { flow } from "./economy.js";

const fmt = rupiah;

/** Monthly minimum wage (UMK) by city — rounded 2025 figures. */
export const UMK = {
  Jakarta: 5.4e6, Bekasi: 5.7e6, Depok: 5.2e6, Tangerang: 5.1e6, Bogor: 5.1e6, Bandung: 4.5e6, Surabaya: 5e6, Semarang: 3.5e6,
  Medan: 3.9e6, Makassar: 3.9e6, Denpasar: 3.3e6, Yogyakarta: 2.6e6, Malang: 3.4e6, Batam: 5.1e6, Padang: 3e6, Solo: 2.4e6,
};
export const umk = (s) => UMK[s.place] ?? 3e6;

export const BUSINESS_TYPES = [
  { id: "warung_makan", label: "Warung makan", icon: "🍛", setup: 25e6, rent: 1.5e6, price: 18000, unit: "porsi", demand: 22000, cogs: 0.45, cap: 9000, skill: "masak" },
  { id: "kedai_kopi", label: "Kedai kopi", icon: "☕", setup: 60e6, rent: 4e6, price: 22000, unit: "gelas", demand: 24000, cogs: 0.35, cap: 11000 },
  { id: "laundry", label: "Laundry kiloan", icon: "🧺", setup: 40e6, rent: 2.5e6, price: 7000, unit: "kg", demand: 70000, cogs: 0.3, cap: 26000 },
  { id: "kelontong", label: "Toko kelontong", icon: "🏪", setup: 50e6, rent: 2e6, price: 35000, unit: "transaksi", demand: 16000, cogs: 0.82, cap: 16000 },
  { id: "bengkel", label: "Bengkel motor", icon: "🔧", setup: 80e6, rent: 3e6, price: 120000, unit: "servis", demand: 4200, cogs: 0.4, cap: 1800 },
  { id: "katering", label: "Usaha katering", icon: "🍱", setup: 30e6, rent: 1e6, price: 35000, unit: "box", demand: 13000, cogs: 0.55, cap: 6000, skill: "masak" },
  { id: "barbershop", label: "Barbershop / salon", icon: "💈", setup: 45e6, rent: 3e6, price: 50000, unit: "pelanggan", demand: 9500, cogs: 0.28, cap: 4000, skill: "seni" }, // supplies, utilities, chair rental
  { id: "konveksi", label: "Konveksi pakaian", icon: "🧵", setup: 150e6, rent: 5e6, price: 85000, unit: "potong", demand: 22000, cogs: 0.64, cap: 6000, skill: "seni" }, // fabric is most of the cost
  { id: "toko_online", label: "Toko online", icon: "📦", setup: 15e6, rent: 0, price: 120000, unit: "pesanan", demand: 2000, cogs: 0.7, cap: 4500, online: true }, // includes marketplace fees ±10%
  { id: "peternakan", label: "Peternakan ayam petelur", icon: "🐔", setup: 120e6, rent: 1e6, price: 27000, unit: "kg telur", demand: 32000, cogs: 0.72, cap: 15000, risky: true },
  { id: "startup", label: "Startup aplikasi", icon: "📱", setup: 300e6, rent: 10e6, price: 600000, unit: "pelanggan/th", demand: 220, cogs: 0.3, cap: 250, skill: "kode", growth: true, volatile: 0.5 }, // burns cash early, may scale later
];

export const PRICE = { murah: { label: "Murah", mult: 0.85 }, normal: { label: "Normal", mult: 1 }, premium: { label: "Premium", mult: 1.25 } };
export const PROMO = [
  { label: "Tanpa promosi", cost: 0, lift: 0 },
  { label: "Kecil (brosur, medsos)", cost: 6e6, lift: 0.12 },
  { label: "Sedang (iklan online)", cost: 18e6, lift: 0.28 },
  { label: "Besar (endorse, baliho)", cost: 48e6, lift: 0.5 },
];

const MAX_STAFF_PER_BRANCH = 8;
const typeOf = (b) => BUSINESS_TYPES.find((t) => t.id === b.type);
const id = (p) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`;

function makeCandidate(s, rng, opts = {}) {
  const g = rng() < 0.5 ? "L" : "P";
  const skill = rint(rng, 20, 92);
  const honesty = rint(rng, 15, 95);
  const base = umk(s) * (opts.manager ? 1.8 : 1);
  const expect = Math.round((base * (0.85 + skill / 200 + rng() * 0.15)) / 50000) * 50000;
  const hints = [];
  if (skill >= 75) hints.push("berpengalaman");
  else if (skill < 40) hints.push("baru lulus");
  if (honesty >= 70) hints.push("ada surat rekomendasi");
  if (honesty < 35 && rng() < 0.6) hints.push("riwayat kerja pendek-pendek");
  return { id: id("c"), name: makeName(rng, rng() < 0.7 ? s.ethnic : pick(rng, Object.keys(ETHNIC)), g), gender: g, skill, honesty, expect, manager: !!opts.manager, hints };
}

// ---------------- Lifecycle ----------------
export function startBusiness(s, typeId, rng = Math.random) {
  const t = BUSINESS_TYPES.find((x) => x.id === typeId);
  if (!t) return { ok: false, msg: "Tidak dikenal." };
  if (s.age < 17) return { ok: false, msg: "Minimal usia 17 untuk mengurus NIB (izin usaha)." };
  if (s.money < t.setup) return { ok: false, msg: `Modal awal ${fmt(t.setup)}; uangmu ${fmt(s.money)}. Tabung dulu atau cari pinjaman.` };
  s.businesses ??= [];
  if (s.businesses.length >= 5) return { ok: false, msg: "Kamu sudah mengelola 5 bisnis." };
  s.money -= t.setup;
  const b = { uid: id("b"), type: t.id, name: `${t.label} ${s.name.split(" ").slice(-1)[0]}`, branches: 1, price: "normal", promo: 1, rep: 45, staff: [], years: 0, invested: t.setup, last: null, history: [] };
  b.candidates = [0, 1, 2].map(() => makeCandidate(s, rng));
  b.value = valuation(b);
  s.businesses.push(b);
  return { ok: true, msg: log(s, `Kamu membuka ${t.label.toLowerCase()} dengan modal ${fmt(t.setup)}. Urus NIB lewat OSS, cari karyawan, lalu atur harga dan promosi.`, "big") };
}

export const findBiz = (s, uid) => (s.businesses ?? []).find((b) => b.uid === uid);

export function renameBusiness(s, uid, name) {
  const b = findBiz(s, uid);
  const n = String(name ?? "").trim().slice(0, 40);
  if (!b || n.length < 2) return { ok: false, msg: "Nama merek minimal 2 huruf." };
  const old = b.name;
  b.name = n;
  b.rep = clamp(b.rep - 3);
  return { ok: true, msg: log(s, `${old} berganti nama menjadi "${n}". Pelanggan lama butuh waktu untuk terbiasa.`) };
}

/** Product development: better products sell more and build reputation. */
export function developProduct(s, uid) {
  const b = findBiz(s, uid);
  if (!b) return { ok: false, msg: "Tidak ada." };
  const cost = Math.round(typeOf(b).setup * 0.25);
  if (s.money < cost) return { ok: false, msg: `Pengembangan produk butuh ${fmt(cost)}.` };
  if ((b.quality ?? 50) >= 95) return { ok: false, msg: "Produkmu sudah sangat bagus." };
  flow(s, "Riset & pengembangan produk", -cost);
  b.quality = clamp((b.quality ?? 50) + 12);
  return { ok: true, msg: log(s, `${b.name} mengembangkan produk baru: resep, kemasan, dan layanan diperbarui. Kualitas produk ${b.quality}/100.`, "good") };
}

/** A production facility (central kitchen, workshop, warehouse) adds capacity. */
export function buildFacility(s, uid) {
  const b = findBiz(s, uid);
  if (!b) return { ok: false, msg: "Tidak ada." };
  if (b.facility) return { ok: false, msg: "Fasilitas produksi sudah ada." };
  const cost = Math.round(typeOf(b).setup * 2);
  if (s.money < cost) return { ok: false, msg: `Membangun fasilitas produksi butuh ${fmt(cost)}.` };
  flow(s, "Investasi fasilitas produksi", -cost);
  b.facility = true;
  b.invested += cost;
  return { ok: true, msg: log(s, `${b.name} membangun fasilitas produksi sendiri. Kapasitas naik 40% dan bahan baku lebih hemat.`, "big") };
}

export const STOCK = { tipis: { label: "Stok tipis", cogs: 0.95, cap: 0.88 }, normal: { label: "Stok normal", cogs: 1, cap: 1 }, banyak: { label: "Stok berlimpah", cogs: 1.06, cap: 1.08 } };
export function setStock(s, uid, k) { const b = findBiz(s, uid); if (!b || !STOCK[k]) return { ok: false, msg: "?" }; b.stock = k; return { ok: true, msg: `${b.name}: ${STOCK[k].label.toLowerCase()}.` }; }

/** Buying an established business: costs more than starting, but it already has customers and staff. */
export function acquireBusiness(s, typeId, rng = Math.random) {
  const t = BUSINESS_TYPES.find((x) => x.id === typeId);
  if (!t) return { ok: false, msg: "Tidak dikenal." };
  const price = Math.round(t.setup * 3.2);
  if (s.money < price) return { ok: false, msg: `Akuisisi ${t.label.toLowerCase()} yang sudah berjalan butuh sekitar ${fmt(price)}.` };
  s.businesses ??= [];
  if (s.businesses.length >= 5) return { ok: false, msg: "Kamu sudah mengelola 5 bisnis." };
  s.money -= price;
  const b = { uid: id("b"), type: t.id, name: `${t.label} ${pick(rng, ["Sederhana", "Jaya", "Barokah", "Sentosa", "Makmur", "Lestari"])}`, branches: rng() < 0.4 ? 2 : 1, price: "normal", promo: 1, rep: rint(rng, 58, 75), staff: [], years: rint(rng, 3, 10), invested: price, last: null, history: [], quality: rint(rng, 50, 70) };
  for (let i = 0; i < 2 + b.branches; i++) { const c = makeCandidate(s, rng); b.staff.push({ id: c.id, name: c.name, gender: c.gender, skill: c.skill + 10, honesty: c.honesty, salary: c.expect, morale: 60, years: rint(rng, 1, 6), manager: false }); }
  b.candidates = [0, 1, 2].map(() => makeCandidate(s, rng));
  b.value = Math.round(price * 0.9);
  s.businesses.push(b);
  return { ok: true, msg: log(s, `Kamu mengakuisisi ${b.name} seharga ${fmt(price)}, lengkap dengan ${b.staff.length} karyawan dan pelanggan setia.`, "big") };
}

export function hire(s, uid, cid) {
  const b = findBiz(s, uid);
  const c = b?.candidates?.find((x) => x.id === cid);
  if (!c) return { ok: false, msg: "Kandidat tidak ada." };
  if (b.staff.length >= MAX_STAFF_PER_BRANCH * b.branches) return { ok: false, msg: `Maksimal ${MAX_STAFF_PER_BRANCH} orang per cabang.` };
  if (c.manager && b.staff.some((e) => e.manager)) return { ok: false, msg: "Sudah ada manajer." };
  b.candidates = b.candidates.filter((x) => x !== c);
  b.staff.push({ id: c.id, name: c.name, gender: c.gender, skill: c.skill, honesty: c.honesty, salary: c.expect, morale: 60, years: 0, manager: c.manager });
  return { ok: true, msg: log(s, `${c.name} bergabung di ${b.name} dengan gaji ${fmt(c.expect)}/bulan${c.manager ? " sebagai manajer" : ""}.`) };
}

export function refreshCandidates(s, uid, manager = false, rng = Math.random) {
  const b = findBiz(s, uid);
  if (!b) return { ok: false, msg: "Tidak ada." };
  if (b.postedYear === s.age && !manager) return { ok: false, msg: "Lowongan baru bisa dipasang lagi tahun depan." };
  const cost = manager ? 1.5e6 : 500000;
  if (s.money < cost) return { ok: false, msg: `Biaya pasang lowongan ${fmt(cost)}.` };
  s.money -= cost;
  if (!manager) b.postedYear = s.age;
  b.candidates = [...(b.candidates ?? []).filter((c) => !manager || !c.manager), ...[0, 1, 2].map(() => makeCandidate(s, rng, { manager }))].slice(-6);
  return { ok: true, msg: `Lowongan ${manager ? "manajer" : "karyawan"} dipasang (${fmt(cost)}). Kandidat baru masuk.` };
}

/** Severance roughly following PP 35/2021: 1 month per year of service (max 9) + 1 month service pay per 3 years. */
export const severance = (e) => Math.round(e.salary * (Math.min(9, Math.max(1, e.years + 1)) + Math.floor(e.years / 3)));

export function fire(s, uid, eid) {
  const b = findBiz(s, uid);
  const e = b?.staff.find((x) => x.id === eid);
  if (!e) return { ok: false, msg: "Tidak ada." };
  const pay = e.cause === "theft" ? 0 : severance(e);
  flow(s, "Pesangon karyawan", -pay);
  b.staff = b.staff.filter((x) => x !== e);
  b.staff.forEach((x) => (x.morale = clamp(x.morale - 5)));
  return { ok: true, msg: log(s, `Kamu memberhentikan ${e.name}${pay ? ` dengan pesangon ${fmt(pay)}` : " tanpa pesangon karena pelanggaran berat"}. Karyawan lain sedikit cemas.`) };
}

export function raise(s, uid, eid) {
  const e = findBiz(s, uid)?.staff.find((x) => x.id === eid);
  if (!e) return { ok: false, msg: "Tidak ada." };
  e.salary = Math.round((e.salary * 1.1) / 10000) * 10000;
  e.morale = clamp(e.morale + 15);
  return { ok: true, msg: `Gaji ${e.name} naik 10% menjadi ${fmt(e.salary)}/bulan. Semangatnya naik.` };
}

export function bonusAll(s, uid) {
  const b = findBiz(s, uid);
  if (!b?.staff.length) return { ok: false, msg: "Belum ada karyawan." };
  const total = b.staff.reduce((t, e) => t + e.salary, 0);
  if (s.money < total) return { ok: false, msg: `Bonus satu bulan gaji butuh ${fmt(total)}.` };
  flow(s, "Bonus karyawan", -total);
  b.staff.forEach((e) => (e.morale = clamp(e.morale + 18)));
  return { ok: true, msg: log(s, `Kamu memberi bonus satu bulan gaji (${fmt(total)}) ke semua karyawan ${b.name}.`, "good") };
}

export function train(s, uid) {
  const b = findBiz(s, uid);
  if (!b?.staff.length) return { ok: false, msg: "Belum ada karyawan." };
  const cost = b.staff.length * 2e6;
  if (s.money < cost) return { ok: false, msg: `Pelatihan butuh ${fmt(cost)}.` };
  flow(s, "Pelatihan karyawan", -cost);
  b.staff.forEach((e) => { e.skill = clamp(e.skill + 8); e.morale = clamp(e.morale + 5); });
  return { ok: true, msg: log(s, `Semua karyawan ${b.name} ikut pelatihan (${fmt(cost)}). Keterampilan naik.`) };
}

export function setPrice(s, uid, p) { const b = findBiz(s, uid); if (!b || !PRICE[p]) return { ok: false, msg: "?" }; b.price = p; return { ok: true, msg: `Harga ${b.name} diatur: ${PRICE[p].label}.` }; }
export function setPromo(s, uid, n) { const b = findBiz(s, uid); if (!b || !PROMO[n]) return { ok: false, msg: "?" }; b.promo = n; return { ok: true, msg: `Anggaran promosi ${b.name}: ${PROMO[n].label} (${fmt(PROMO[n].cost)}/th per cabang).` }; }

export function expand(s, uid) {
  const b = findBiz(s, uid);
  const t = typeOf(b);
  const cost = Math.round(t.setup * 0.8);
  if (b.branches >= 10) return { ok: false, msg: "Sudah 10 cabang." };
  if (s.money < cost) return { ok: false, msg: `Buka cabang baru butuh ${fmt(cost)}.` };
  flow(s, "Investasi cabang baru", -cost);
  b.branches += 1;
  b.invested += cost;
  return { ok: true, msg: log(s, `${b.name} membuka cabang ke-${b.branches} (${fmt(cost)}). Rekrut karyawan untuk mengisinya.`, "big") };
}

/** Valuation: ~3x average profit of the last 3 years plus resale value of equipment. */
export function valuation(b) {
  const recent = b.history.slice(-3);
  const avg = recent.length ? recent.reduce((t, h) => t + h.profit, 0) / recent.length : 0;
  return Math.max(0, Math.round(avg * 3 + b.invested * 0.35));
}

export function sellBusiness(s, uid) {
  const b = findBiz(s, uid);
  if (!b) return { ok: false, msg: "Tidak ada." };
  const v = valuation(b);
  const pesangon = b.staff.reduce((t, e) => t + severance(e), 0);
  flow(s, "Penjualan bisnis", v);
  flow(s, "Pesangon karyawan", -pesangon);
  s.businesses = s.businesses.filter((x) => x !== b);
  return { ok: true, msg: log(s, `Kamu menjual ${b.name} seharga ${fmt(v)}${pesangon ? ` dan membayar pesangon ${fmt(pesangon)}` : ""}.`, "big") };
}

// ---------------- Yearly simulation ----------------
export function runBusinesses(s, rng) {
  for (const b of s.businesses ?? []) {
    const t = typeOf(b);
    b.years += 1;
    const ownerAvailable = !s.prison && !s.job && s.age < 72;
    const manager = b.staff.find((e) => e.manager);
    const ownerSkill = t.skill ? s.skills?.[t.skill] ?? 0 : 50;
    const workers = b.staff.filter((e) => !e.manager);
    // capacity
    let capacity = workers.reduce((c, e) => c + t.cap * (0.55 + e.skill / 160) * (0.7 + e.morale / 330), 0);
    if (ownerAvailable) capacity += t.cap * (0.5 + ownerSkill / 200);
    const oversight = ownerAvailable ? 1 : manager ? 0.85 + manager.skill / 500 : hasStaff(s, "asisten") ? 0.85 : 0.65; // absent owner without manager loses control
    capacity *= oversight * (hasStaff(s, "k_bisnis") ? 1.08 : 1) * (b.facility ? 1.4 : 1) * STOCK[b.stock ?? "normal"].cap;
    // demand
    const priceMult = PRICE[b.price].mult;
    const market = t.volatile ? 1 - t.volatile + rng() * t.volatile * 2 : 0.85 + rng() * 0.3;
    let demand = t.demand * b.branches * Math.pow(b.rep / 50, 0.8) * (1 + PROMO[b.promo].lift) * Math.pow(priceMult, -1.6) * market;
    if (t.online) demand *= 1 + Math.min(2, (s.social?.followers ?? 0) / 50000);
    if (t.growth) demand *= 1 + Math.min(6, b.years * 0.7);
    demand *= Math.pow((b.quality ?? 50) / 50, 0.6) * (s.crisis ? 0.65 : 1) * (b.competitor ? 0.85 : 1);
    const units = Math.round(Math.min(demand, capacity));
    // money
    const revenue = units * t.price * priceMult;
    const cogs = units * t.price * t.cogs * (b.facility ? 0.92 : 1) * STOCK[b.stock ?? "normal"].cogs * (b.supplyShock ? 1.2 : 1);
    const wages = b.staff.reduce((w, e) => w + e.salary * 12 * 1.1 + e.salary, 0); // +10% BPJS employer, +1 month THR
    const rent = t.rent * 12 * b.branches;
    const promo = PROMO[b.promo].cost * b.branches;
    const upkeep = b.invested * 0.03;
    let theft = 0;
    for (const e of b.staff) {
      if (e.honesty < 40 && chance(rng, (40 - e.honesty) / 100)) {
        const n = Math.round(revenue * rint(rng, 2, 8) / 100);
        theft += n;
        e.cause = "theft";
        log(s, `Audit kas ${b.name}: ${e.name} ketahuan menggelapkan ${fmt(n)}. Kamu bisa memberhentikannya tanpa pesangon.`, "bad");
      }
    }
    const pre = revenue - cogs - wages - rent - promo - upkeep - theft;
    const tax = Math.round((revenue <= 4.8e9 ? revenue * 0.005 : Math.max(0, pre * 0.22)) * (hasStaff(s, "k_pajak") || (s.team ?? []).some((m) => m.role === "akuntan") ? 0.85 : 1)); // PPh final UMKM 0,5% / PPh badan 22%
    let profit = Math.round(pre - tax);
    if (t.risky && chance(rng, 0.08)) {
      const loss = Math.round(cogs * 0.4);
      profit -= loss;
      log(s, `Wabah flu burung menyerang ${b.name}. Kerugian ${fmt(loss)}.`, "bad");
    }
    flow(s, `Laba ${b.name}`, profit);
    b.last = { units, demand: Math.round(demand), capacity: Math.round(capacity), revenue: Math.round(revenue), cogs: Math.round(cogs), wages: Math.round(wages), rent, promo, upkeep: Math.round(upkeep), theft, tax, profit };
    b.history.push({ year: s.birthYear + s.age, profit, revenue: Math.round(revenue) });
    if (b.history.length > 10) b.history.shift();
    // reputation & morale
    const quality = (workers.length ? workers.reduce((q, e) => q + e.skill, 0) / workers.length : 40) * (ownerAvailable ? 0.7 : 1) + (ownerAvailable ? ownerSkill * 0.3 : 0);
    let dRep = (quality - 55) / 8 + (b.price === "murah" ? 2 : b.price === "premium" ? (quality > 70 ? 1 : -3) : 0) + rint(rng, -3, 3);
    if (demand > capacity * 1.25) dRep -= 3; // long queues and late orders
    b.rep = clamp(Math.round(b.rep + dRep + (hasStaff(s, "k_bisnis") ? 3 : 0)), 5, 100);
    const busy = demand > capacity;
    for (const e of [...b.staff]) {
      e.years += 1;
      e.skill = clamp(e.skill + rint(rng, 0, 3));
      e.morale = clamp(Math.round(e.morale + (e.salary / umk(s) - 1) * 18 + (busy ? -6 : 2) + (50 - e.morale) * 0.15 + rint(rng, -6, 6)));
      if (e.morale < 30 && chance(rng, 0.45)) {
        b.staff = b.staff.filter((x) => x !== e);
        log(s, `${e.name} mengundurkan diri dari ${b.name} karena tidak betah (semangat rendah).`, "bad");
      }
    }
    if (chance(rng, 0.1)) {
      const ev = pick(rng, ["pesaing", "viral", "razia", "bahan", "kritik"]);
      if (ev === "pesaing") { b.rep = clamp(b.rep - 8); b.competitor = true; log(s, `Pesaing baru dengan harga banting buka di dekat ${b.name}. Kualitas produk dan promosi jadi penentu.`, "bad"); }
      if (ev === "bahan") { b.supplyShock = true; log(s, `Harga bahan baku ${b.name} naik tajam. Tahun depan biaya produksi lebih mahal.`, "bad"); }
      if (ev === "kritik") { b.rep = clamp(b.rep - 12); log(s, `Seorang pelanggan menulis ulasan buruk tentang ${b.name} dan ramai dibagikan. Reputasi turun.`, "bad"); }
      if (ev === "viral") { b.rep = clamp(b.rep + 12); log(s, `Ulasan ${b.name} viral di media sosial! Pelanggan berdatangan.`, "good"); }
      if (ev === "razia" && hasStaff(s, "k_pajak")) log(s, `Pemeriksaan izin ${b.name} lancar karena dokumen sudah dirapikan konsultanmu.`, "good");
      else if (ev === "razia") { const f = 2.5e6 * b.branches; flow(s, "Denda perizinan", -f); log(s, `Petugas menemukan izin ${b.name} belum lengkap. Denda ${fmt(f)}.`, "bad"); }
    }
    b.candidates = [0, 1, 2].map(() => makeCandidate(s, rng));
    b.value = valuation(b);
    if (b.competitor && (b.quality ?? 50) > 70 && chance(rng, 0.4)) { delete b.competitor; log(s, `Pesaing ${b.name} tutup karena kalah kualitas.`, "good"); }
    if (b.supplyShock && chance(rng, 0.5)) delete b.supplyShock;
    b.lossYears = profit < 0 ? (b.lossYears ?? 0) + 1 : 0;
    if (b.lossYears >= 3 && s.money < 0) {
      const pesangon = b.staff.reduce((t2, e) => t2 + severance(e), 0);
      flow(s, "Pesangon karyawan (bangkrut)", -pesangon);
      s.businesses = s.businesses.filter((x) => x !== b);
      s.flags.bankrupt = (s.flags.bankrupt ?? 0) + 1;
      log(s, `${b.name} bangkrut setelah tiga tahun merugi dan kas habis. Usaha ditutup, karyawan menerima pesangon ${fmt(pesangon)}. ${bump(s, { bahagia: -12, nama: -5 })}`, "bad");
      continue;
    }
    if (profit > 0) log(s, `${b.name}: omzet ${fmt(revenue)}, laba bersih ${fmt(profit)}.`, "good");
    else log(s, `${b.name} rugi ${fmt(-profit)} tahun ini. Cek harga, promosi, dan jumlah karyawan.`, "bad");
  }
}

// ---------------- Household staff ----------------
export const STAFF_TYPES = [
  // Household & personal staff (monthly salary + THR)
  { id: "art", group: "rumah", label: "Pembantu / ART", base: 2.6e6, bahagia: 2, sehat: 1, desc: "Rumah bersih, makan teratur" },
  { id: "koki", group: "rumah", label: "Koki pribadi", base: 5e6, sehat: 2, bahagia: 1, desc: "Makanan sehat setiap hari" },
  { id: "sopir", group: "rumah", label: "Sopir pribadi", base: 3.6e6, sehat: 1, bahagia: 1, needs: "mobil", desc: "Tidak capek menyetir, lebih aman di jalan" },
  { id: "pengasuh", group: "rumah", label: "Pengasuh anak (babysitter)", base: 3e6, bahagia: 1, needsKids: true, desc: "Anak terurus, kedekatan dengan anak terjaga" },
  { id: "satpam", group: "rumah", label: "Satpam rumah", base: 3.4e6, needs: "rumah", desc: "Rumah aman dari maling dan perampok" },
  { id: "tukang_kebun", group: "rumah", label: "Tukang kebun", base: 2.2e6, bahagia: 1, needs: "rumah", desc: "Halaman asri" },
  { id: "pengawal", group: "rumah", label: "Pengawal pribadi (bodyguard)", base: 8e6, karisma: 1, desc: "Melindungi dari perampokan dan ancaman, menambah wibawa" },
  { id: "asisten", group: "rumah", label: "Asisten pribadi", base: 7e6, desc: "Mengatur jadwal; bisnis tetap terawasi walau kamu bekerja di tempat lain" },
  // Personal consultants (monthly retainer, no THR, on contract)
  { id: "k_keuangan", group: "konsultan", label: "Perencana keuangan", base: 5e6, desc: "Portofolio lebih terarah: imbal hasil +2%/th, risiko kripto berkurang" },
  { id: "k_pajak", group: "konsultan", label: "Konsultan pajak", base: 4e6, desc: "Perencanaan pajak legal: pajak bisnis turun ±15%, terhindar denda" },
  { id: "k_bisnis", group: "konsultan", label: "Konsultan bisnis", base: 9e6, desc: "Semua bisnis: kapasitas +8%, reputasi +3/th" },
  { id: "k_hukum", group: "konsultan", label: "Pengacara pribadi", base: 10e6, desc: "Pendampingan hukum: vonis lebih ringan, peluang bebas lebih besar" },
  { id: "k_dokter", group: "konsultan", label: "Dokter pribadi", base: 12e6, sehat: 3, desc: "Penyakit langsung ditangani, check-up rutin" },
  { id: "k_trainer", group: "konsultan", label: "Personal trainer", base: 4e6, sehat: 3, penampilan: 2, desc: "Badan bugar dan proporsional" },
  { id: "k_stylist", group: "konsultan", label: "Stylist & image consultant", base: 5e6, penampilan: 3, karisma: 2, desc: "Penampilan dan citra diri meningkat" },
  { id: "k_psikolog", group: "konsultan", label: "Psikolog pribadi", base: 3.5e6, bahagia: 4, desc: "Kesehatan mental terjaga, kecanduan berkurang" },
];
export const hasStaff = (s, id) => (s.staff ?? []).some((x) => x.type === id);

export function hireStaff(s, typeId, rng = Math.random) {
  const t = STAFF_TYPES.find((x) => x.id === typeId);
  if (!t) return { ok: false, msg: "?" };
  if (s.age < 21) return { ok: false, msg: "Minimal usia 21." };
  s.staff ??= [];
  if (s.staff.some((x) => x.type === typeId)) return { ok: false, msg: "Sudah punya." };
  if (t.needs && !s.assets.some((a) => a.id === t.needs)) return { ok: false, msg: `Butuh ${t.needs} dulu.` };
  if (t.needsKids && !s.people.some((p) => p.alive && p.role === "anak" && p.age < 12)) return { ok: false, msg: "Butuh anak di bawah 12 tahun." };
  const salary = Math.round((Math.max(t.base, umk(s) * 0.6) * (0.9 + rng() * 0.25)) / 50000) * 50000;
  const p = { id: id("st"), type: typeId, group: t.group, label: t.label, name: makeName(rng, s.ethnic, t.id === "pengawal" ? "L" : rng() < 0.6 ? "P" : "L"), salary, morale: 60, years: 0 };
  s.staff.push(p);
  return { ok: true, msg: log(s, t.group === "konsultan" ? `Kamu mengontrak ${p.name} sebagai ${t.label.toLowerCase()} dengan biaya ${fmt(salary)}/bulan.` : `${p.name} mulai bekerja sebagai ${t.label.toLowerCase()} dengan gaji ${fmt(salary)}/bulan.`) };
}

export function fireStaff(s, sid) {
  const p = (s.staff ?? []).find((x) => x.id === sid);
  if (!p) return { ok: false, msg: "?" };
  flow(s, "Pesangon pekerja rumah", -p.salary);
  s.staff = s.staff.filter((x) => x !== p);
  return { ok: true, msg: log(s, `Kamu memberhentikan ${p.name} dengan uang tali asih satu bulan gaji.`) };
}

export function raiseStaff(s, sid) {
  const p = (s.staff ?? []).find((x) => x.id === sid);
  if (!p) return { ok: false, msg: "?" };
  p.salary = Math.round((p.salary * 1.1) / 10000) * 10000;
  p.morale = clamp(p.morale + 15);
  return { ok: true, msg: `Gaji ${p.name} naik menjadi ${fmt(p.salary)}/bulan.` };
}

export function runStaff(s, rng) {
  for (const p of [...(s.staff ?? [])]) {
    const t = STAFF_TYPES.find((x) => x.id === p.type);
    const consultant = t.group === "konsultan";
    flow(s, consultant ? "Honor konsultan" : "Gaji pekerja rumah", -(p.salary * (consultant ? 12 : 13)));
    p.years += 1;
    if (!consultant) {
      p.morale = clamp(Math.round(p.morale + (p.salary / t.base - 1) * 25 + (50 - p.morale) * 0.15 + rint(rng, -8, 6)));
      if (p.morale < 28 && chance(rng, 0.5)) { s.staff = s.staff.filter((x) => x !== p); log(s, `${p.name} (${t.label.toLowerCase()}) pamit berhenti bekerja.`, "bad"); continue; }
    }
    const st = {};
    for (const k of ["bahagia", "sehat", "penampilan", "karisma", "nama"]) if (t[k]) st[k] = t[k];
    bump(s, st);
    if (t.id === "pengasuh") s.people.filter((k) => k.alive && k.role === "anak" && k.age < 12).forEach((k) => (k.rel = clamp(k.rel + 4)));
    if (t.id === "k_psikolog" && s.habits) for (const h of Object.keys(s.habits)) s.habits[h] = Math.max(0, s.habits[h] - 10);
    if (t.id === "k_dokter" && s.sick) { log(s, `Dokter pribadimu menangani ${s.sick.name} sejak dini.`, "good"); s.sick = null; }
  }
  return 0;
}
