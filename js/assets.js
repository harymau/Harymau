// Property (rentals, tenants, renovation), vehicles (from scooters to private jets, with racing
// and accidents), and collectibles (auctions, the black market, fakes).
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { addDebt, bump, log, stat, trait } from "./core.js";
import { propertyAgent } from "./team.js";

const fmt = rupiah;
const uid = (p) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`;

// ============================ Property ============================
export const PROPERTIES = [
  { id: "subsidi", label: "Rumah subsidi tipe 36", icon: "🏠", price: 180e6, rent: 1.2e6, grow: 0.04 },
  { id: "rumah45", label: "Rumah tipe 45 di perumahan", icon: "🏡", price: 650e6, rent: 3.5e6, grow: 0.05 },
  { id: "apt_studio", label: "Apartemen studio", icon: "🏢", price: 450e6, rent: 3.2e6, grow: 0.02 },
  { id: "apt_2br", label: "Apartemen 2 kamar", icon: "🏙️", price: 1.3e9, rent: 8e6, grow: 0.03 },
  { id: "ruko", label: "Ruko 2 lantai", icon: "🏬", price: 1.8e9, rent: 10e6, grow: 0.05, units: 1 },
  { id: "kos", label: "Kos-kosan 10 kamar", icon: "🛏️", price: 1.5e9, rent: 1.4e6, grow: 0.05, units: 10 },
  { id: "villa", label: "Villa di Bali", icon: "🌴", price: 4.5e9, rent: 45e6, grow: 0.07, seasonal: true },
  { id: "mewah", label: "Rumah mewah di kawasan elite", icon: "🏛️", price: 9e9, rent: 40e6, grow: 0.06, status: 6 },
  { id: "mansion", label: "Mansion dengan kolam renang", icon: "🏰", price: 28e9, rent: 120e6, grow: 0.06, status: 10 },
  { id: "penthouse", label: "Penthouse di pusat kota", icon: "🌆", price: 35e9, rent: 150e6, grow: 0.05, status: 10 },
  { id: "pulau", label: "Pulau pribadi", icon: "🏝️", price: 80e9, rent: 300e6, grow: 0.08, status: 15, seasonal: true },
];
export const PROPERTY = Object.fromEntries(PROPERTIES.map((p) => [p.id, p]));
export const RENT_LEVEL = { murah: { label: "Murah", mult: 0.8, fill: 0.95 }, pasar: { label: "Harga pasar", mult: 1, fill: 0.8 }, mahal: { label: "Mahal", mult: 1.25, fill: 0.55 } };
const TENANT_NAMES = ["keluarga muda", "pasangan pekerja kantoran", "mahasiswa rantau", "pegawai bank", "pedagang online", "keluarga ekspatriat", "dokter muda"];

export function buyProperty(s, id, method = "tunai") {
  const p = PROPERTY[id];
  if (!p) return { ok: false, msg: "Tidak ada." };
  if (s.age < 21) return { ok: false, msg: "Minimal usia 21 untuk akad jual-beli." };
  if (method === "kpr") {
    if (!s.job || s.job.special && s.job.salary < 10e6) return { ok: false, msg: "KPR butuh penghasilan tetap." };
    const dp = Math.round(p.price * 0.2);
    if (s.money < dp) return { ok: false, msg: `DP 20% = ${fmt(dp)}.` };
    s.money -= dp;
    s.loan = (s.loan ?? 0) + p.price - dp;
  } else {
    if (s.money < p.price) return { ok: false, msg: `Butuh ${fmt(p.price)}.` };
    s.money -= p.price;
  }
  s.properties ??= [];
  s.properties.push({ uid: uid("pr"), id, label: p.label, value: p.price, cond: 90, rentLevel: "pasar", tenant: null, renovated: 0 });
  stat(s, "properties");
  return { ok: true, msg: log(s, `Kamu membeli ${p.label} seharga ${fmt(p.price)}${method === "kpr" ? " lewat KPR (DP 20%)" : ""}. ${bump(s, { bahagia: 5, nama: p.status ? Math.round(p.status / 2) : 1 })}`, "big") };
}

const findProp = (s, u) => (s.properties ?? []).find((x) => x.uid === u);

export function propertyAction(s, u, act, arg, rng = Math.random) {
  const pr = findProp(s, u);
  if (!pr) return { ok: false, msg: "Tidak ada." };
  const def = PROPERTY[pr.id];
  switch (act) {
    case "tinggal": s.home = pr.uid; pr.tenant = null; return { ok: true, msg: log(s, `Kamu pindah dan tinggal di ${pr.label}.`) };
    case "sewakan": {
      if (s.home === pr.uid) delete s.home;
      pr.rentLevel = RENT_LEVEL[arg] ? arg : "pasar";
      if (chance(rng, RENT_LEVEL[pr.rentLevel].fill * (pr.cond / 100 + 0.2))) {
        pr.tenant = { who: pick(rng, TENANT_NAMES), since: s.age, mood: 70 };
        return { ok: true, msg: log(s, `${pr.label} disewa oleh ${pr.tenant.who} dengan harga ${RENT_LEVEL[pr.rentLevel].label.toLowerCase()} (${fmt(rentOf(pr))}/bulan).`, "good") };
      }
      return { ok: true, msg: log(s, `Belum ada yang tertarik menyewa ${pr.label}. Coba turunkan harga atau perbaiki kondisinya.`) };
    }
    case "usir": if (!pr.tenant) return { ok: false, msg: "Tidak ada penyewa." }; pr.tenant = null; trait(s, "karma", -1); return { ok: true, msg: log(s, `Kamu meminta penyewa ${pr.label} pindah. Rumahnya kosong lagi.`) };
    case "perbaiki": { const cost = Math.round(pr.value * 0.02); if (s.money < cost) return { ok: false, msg: `Butuh ${fmt(cost)}.` }; s.money -= cost; pr.cond = 100; if (pr.tenant) pr.tenant.mood = clamp(pr.tenant.mood + 20); return { ok: true, msg: log(s, `Kamu memperbaiki atap, cat, dan saluran air ${pr.label} (${fmt(cost)}).`) }; }
    case "renovasi": {
      const cost = Math.round(pr.value * 0.12);
      if (s.money < cost) return { ok: false, msg: `Renovasi butuh ${fmt(cost)}.` };
      if (pr.renovated >= 2) return { ok: false, msg: "Sudah direnovasi maksimal." };
      s.money -= cost; pr.renovated += 1; pr.cond = 100; pr.value = Math.round(pr.value * 1.2);
      return { ok: true, msg: log(s, `Renovasi ${pr.label} selesai: dapur baru, lantai granit, dan taman. Nilai properti naik jadi ${fmt(pr.value)}, sewa ikut naik. ${bump(s, { bahagia: 3 })}`, "good") };
    }
    case "jual": {
      const n = Math.round(pr.value * 0.97);
      s.money += n;
      s.properties = s.properties.filter((x) => x !== pr);
      if (s.home === pr.uid) delete s.home;
      return { ok: true, msg: log(s, `Kamu menjual ${pr.label} seharga ${fmt(n)} (sudah dipotong biaya notaris dan pajak).`) };
    }
    default: return { ok: false, msg: "?" };
  }
}

export const rentOf = (pr) => Math.round(PROPERTY[pr.id].rent * (1 + pr.renovated * 0.15) * RENT_LEVEL[pr.rentLevel ?? "pasar"].mult * (pr.value / PROPERTY[pr.id].price) ** 0.5);

/** Yearly: value growth, wear, PBB, rent and tenant trouble. */
export function propertyYear(s, rng, flowFn) {
  for (const pr of s.properties ?? []) {
    const def = PROPERTY[pr.id];
    pr.value = Math.round(pr.value * (1 + def.grow + (rng() - 0.5) * 0.06 - (pr.cond < 50 ? 0.04 : 0)));
    pr.cond = clamp(pr.cond - rint(rng, 3, 8) - (pr.tenant ? 2 : 0));
    flowFn(s, "PBB & perawatan properti", -Math.round(pr.value * 0.003 + (def.status ? def.price * 0.004 : 0)));
    if (pr.tenant) {
      const t = pr.tenant;
      const units = def.units ?? 1;
      const occ = units > 1 ? Math.min(1, RENT_LEVEL[pr.rentLevel].fill + (pr.cond - 60) / 200 + rng() * 0.2) : 1;
      let months = 12 * (def.seasonal ? 0.55 + rng() * 0.3 : 1);
      t.mood = clamp(t.mood + (pr.cond - 60) / 5 - (pr.rentLevel === "mahal" ? 5 : 0) + rint(rng, -5, 5));
      if (chance(rng, propertyAgent(s) ? 0.03 : 0.08) || (t.mood < 25 && !propertyAgent(s))) {
        const ev = pick(rng, ["telat", "rusak", "kabur"]);
        if (ev === "telat") { months -= 3; log(s, `Penyewa ${pr.label} telat bayar tiga bulan. Kamu harus menagih berkali-kali.`, "bad"); }
        if (ev === "rusak") { pr.cond = clamp(pr.cond - 25); log(s, `Penyewa ${pr.label} merusak dapur dan dinding. Kondisinya turun drastis.`, "bad"); }
        if (ev === "kabur") { months = Math.max(0, months - 6); pr.tenant = null; log(s, `Penyewa ${pr.label} kabur tanpa melunasi sewa.`, "bad"); }
      }
      const income = Math.round(rentOf(pr) * units * occ * months);
      flowFn(s, "Pendapatan sewa properti", income);
      stat(s, "rentIncome", income);
    } else if (s.home !== pr.uid && chance(rng, propertyAgent(s) ? 0.85 : 0.25)) {
      pr.tenant = { who: pick(rng, TENANT_NAMES), since: s.age, mood: 65 };
      log(s, `${pr.label} mendapat penyewa baru: ${pr.tenant.who}.`);
    }
  }
  if (s.home) { const h = findProp(s, s.home); if (h) bump(s, { bahagia: PROPERTY[h.id].status ? 2 : 1 }); }
}

// ============================ Vehicles ============================
export const VEHICLES = [
  { id: "matic", kind: "motor", label: "Motor matic", icon: "🛵", price: 21e6, upkeep: 1.5e6, dep: 0.12 },
  { id: "motor_sport", kind: "motor", label: "Motor sport 250cc", icon: "🏍️", price: 70e6, upkeep: 4e6, dep: 0.12, race: true },
  { id: "moge", kind: "motor", label: "Motor gede (moge)", icon: "🏍️", price: 550e6, upkeep: 20e6, dep: 0.08, race: true, status: 3 },
  { id: "citycar", kind: "mobil", label: "City car", icon: "🚗", price: 210e6, upkeep: 8e6, dep: 0.1 },
  { id: "mpv", kind: "mobil", label: "Mobil keluarga (MPV)", icon: "🚐", price: 300e6, upkeep: 10e6, dep: 0.1 },
  { id: "suv", kind: "mobil", label: "SUV premium", icon: "🚙", price: 900e6, upkeep: 25e6, dep: 0.1, status: 2 },
  { id: "sport", kind: "mobil", label: "Mobil sport", icon: "🏎️", price: 3e9, upkeep: 80e6, dep: 0.09, race: true, status: 5 },
  { id: "supercar", kind: "mobil", label: "Supercar", icon: "🏎️", price: 12e9, upkeep: 300e6, dep: 0.07, race: true, status: 9 },
  { id: "klasik", kind: "mobil", label: "Mobil klasik restorasi", icon: "🚘", price: 650e6, upkeep: 20e6, dep: -0.06, status: 3 },
  { id: "speedboat", kind: "kapal", label: "Speedboat", icon: "🚤", price: 900e6, upkeep: 45e6, dep: 0.08, status: 3 },
  { id: "yacht", kind: "kapal", label: "Kapal pesiar pribadi (yacht)", icon: "🛥️", price: 30e9, upkeep: 1.5e9, dep: 0.07, status: 12 },
  { id: "pesawat", kind: "pesawat", label: "Pesawat kecil bermesin tunggal", icon: "🛩️", price: 15e9, upkeep: 600e6, dep: 0.06, status: 8 },
  { id: "jet", kind: "pesawat", label: "Jet pribadi", icon: "✈️", price: 150e9, upkeep: 8e9, dep: 0.05, status: 20 },
];
export const VEHICLE = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));
export const vehicleKind = (id) => VEHICLE[id]?.kind;

export function buyVehicle(s, id, method = "tunai") {
  const v = VEHICLE[id];
  if (!v) return { ok: false, msg: "Tidak ada." };
  if (s.age < 17) return { ok: false, msg: "Minimal usia 17." };
  if (method === "kredit") {
    if (!s.job) return { ok: false, msg: "Kredit kendaraan butuh penghasilan tetap." };
    const dp = Math.round(v.price * 0.25);
    if (s.money < dp) return { ok: false, msg: `DP 25% = ${fmt(dp)}.` };
    s.money -= dp; s.loan = (s.loan ?? 0) + v.price - dp;
  } else {
    if (s.money < v.price) return { ok: false, msg: `Butuh ${fmt(v.price)}.` };
    s.money -= v.price;
  }
  s.vehicles ??= [];
  s.vehicles.push({ uid: uid("v"), id, kind: v.kind, label: v.label, value: v.price, cond: 100, mods: 0 });
  stat(s, "vehicles");
  const note = ["motor", "mobil"].includes(v.kind) && !s.docs?.sim ? " Jangan lupa bikin SIM sebelum dipakai di jalan." : v.kind === "pesawat" ? " Kamu juga menggaji pilot dan kru." : v.kind === "kapal" ? " Kapalnya ditambatkan di marina." : "";
  return { ok: true, msg: log(s, `Kamu membeli ${v.label} seharga ${fmt(v.price)}${method === "kredit" ? " secara kredit" : ""}.${note} ${bump(s, { bahagia: 4 + (v.status ?? 0), nama: Math.round((v.status ?? 0) / 3) })}`, "big") };
}

const findVeh = (s, u) => (s.vehicles ?? []).find((x) => x.uid === u);

export function vehicleAction(s, u, act, rng = Math.random) {
  const v = findVeh(s, u);
  if (!v) return { ok: false, msg: "Tidak ada." };
  const def = VEHICLE[v.id];
  switch (act) {
    case "servis": { const cost = Math.round(def.upkeep * 0.4); if (s.money < cost) return { ok: false, msg: `Butuh ${fmt(cost)}.` }; s.money -= cost; v.cond = 100; return { ok: true, msg: log(s, `${v.label} diservis lengkap (${fmt(cost)}). Seperti baru lagi.`) }; }
    case "modif": { const cost = Math.round(def.price * 0.1); if (s.money < cost) return { ok: false, msg: `Butuh ${fmt(cost)}.` }; s.money -= cost; v.mods += 1; v.value = Math.round(v.value * (def.race ? 1.04 : 0.97)); return { ok: true, msg: log(s, `Kamu memodifikasi ${v.label}: knalpot, velg, dan tuning mesin. ${bump(s, { bahagia: 3 })}`) }; }
    case "balap": {
      if (!def.race) return { ok: false, msg: "Kendaraan ini tidak cocok untuk balapan." };
      const fee = def.kind === "motor" ? 2e6 : 15e6;
      if (s.money < fee) return { ok: false, msg: `Biaya pendaftaran ${fmt(fee)}.` };
      s.money -= fee;
      const p = 0.15 + v.mods * 0.06 + v.cond / 400 + (s.traits?.tekad ?? 50) / 400;
      if (chance(rng, 0.08)) { v.cond = clamp(v.cond - 50); return { ok: true, msg: log(s, `Kamu tergelincir di tikungan dan menabrak pembatas. Kendaraan rusak berat. ${bump(s, { sehat: -12 })}`, "bad") }; }
      if (chance(rng, p)) { const prize = fee * rint(rng, 4, 10); s.money += prize; stat(s, "raceWins"); return { ok: true, msg: log(s, `Kamu juara di ${def.kind === "motor" ? "kejuaraan road race" : "track day dan balap sirkuit"}! Hadiah ${fmt(prize)}. ${[bump(s, { bahagia: 8 }), trait(s, "ketenaran", 3, true)].filter(Boolean).join(", ")}`, "good") }; }
      return { ok: true, msg: log(s, `Kamu finis di urutan ${rint(rng, 4, 15)}. Seru, tapi belum juara.`) };
    }
    case "liar": {
      if (!["motor", "mobil"].includes(def.kind)) return { ok: false, msg: "Tidak bisa." };
      trait(s, "reputasiJalanan", 4);
      if (chance(rng, 0.2)) { s.money -= 5e6; s.flags.record = true; s.records = [...(s.records ?? []), { crime: "balap liar", age: s.age }]; return { ok: true, msg: log(s, `Polisi menggerebek arena balap liar. Kendaraanmu ditahan seminggu dan kamu didenda ${fmt(5e6)}. Namamu tercatat. ${bump(s, { nama: -5 })}`, "bad") }; }
      if (chance(rng, 0.12)) { v.cond = clamp(v.cond - 40); return { ok: true, msg: log(s, `Kamu kehilangan kendali di jalan raya malam-malam dan jatuh. ${bump(s, { sehat: -15 })}`, "bad") }; }
      const n = rint(rng, 2, 15) * 1e6; s.money += n;
      return { ok: true, msg: log(s, `Kamu menang taruhan balap liar dan pulang membawa ${fmt(n)}. ${bump(s, { bahagia: 5 })}`) };
    }
    case "jual": { const n = Math.round(v.value * 0.92); s.money += n; s.vehicles = s.vehicles.filter((x) => x !== v); return { ok: true, msg: log(s, `Kamu menjual ${v.label} seharga ${fmt(n)}.`) }; }
    default: return { ok: false, msg: "?" };
  }
}

/** Yearly: depreciation, running costs, and accident risk that grows with poor condition. */
export function vehicleYear(s, rng, flowFn) {
  let upkeep = 0;
  for (const v of s.vehicles ?? []) {
    const def = VEHICLE[v.id];
    upkeep += def.upkeep;
    v.value = Math.max(Math.round(def.price * 0.1), Math.round(v.value * (1 - def.dep + (rng() - 0.5) * 0.04)));
    v.cond = clamp(v.cond - rint(rng, 6, 14));
    if (["motor", "mobil"].includes(def.kind) && chance(rng, 0.015 + (100 - v.cond) / 2500 + (s.docs?.sim ? 0 : 0.02) + (s.habits?.miras ?? 0) / 3000)) {
      const bad = chance(rng, 0.3);
      v.cond = clamp(v.cond - (bad ? 60 : 25));
      log(s, `Kamu mengalami kecelakaan dengan ${v.label}${bad ? " dan harus dirawat di rumah sakit" : ", untungnya hanya luka ringan"}. ${bump(s, { sehat: bad ? -18 : -5, bahagia: -4 })}${s.docs?.sim ? "" : " Karena tidak punya SIM, asuransi menolak klaim."}`, "bad");
      if (bad) s.injury = { name: pick(rng, ["patah tulang kaki", "gegar otak ringan", "patah tulang lengan"]), years: 1 };
    }
  }
  if (upkeep) flowFn(s, "Pajak & perawatan kendaraan", -upkeep);
}

// ============================ Collectibles: auctions & black market ============================
export const COLLECTIBLES = [
  { id: "berlian", label: "Cincin berlian 3 karat", icon: "💍", value: 650e6, drift: 0.04 },
  { id: "kalung", label: "Kalung emas & mutiara Lombok", icon: "📿", value: 120e6, drift: 0.05 },
  { id: "lukisan", label: "Lukisan maestro Indonesia", icon: "🖼️", value: 2.5e9, drift: 0.12 },
  { id: "keris", label: "Keris pusaka bersejarah", icon: "🗡️", value: 900e6, drift: 0.1 },
  { id: "keramik", label: "Keramik kuno dari kapal karam", icon: "🏺", value: 1.2e9, drift: 0.1 },
  { id: "batik_antik", label: "Kain batik tulis antik", icon: "🧣", value: 150e6, drift: 0.08 },
  { id: "koin", label: "Koin emas zaman kerajaan", icon: "🪙", value: 300e6, drift: 0.07 },
  { id: "prangko", label: "Prangko langka era kolonial", icon: "✉️", value: 80e6, drift: 0.09 },
  { id: "fosil", label: "Fosil kerang purba", icon: "🐚", value: 200e6, drift: 0.06 },
  { id: "jam_antik", label: "Jam saku antik", icon: "⏱️", value: 400e6, drift: 0.08 },
];
export const COLLECTIBLE = Object.fromEntries(COLLECTIBLES.map((c) => [c.id, c]));

/** This year's auction catalogue: three lots at estimate prices. */
export function auctionLots(s) {
  let h = 0;
  for (const ch of `${s.name}|${s.age}|lelang`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; out.length < 3 && i < 30; i++) { h = (h * 1103515245 + 12345) >>> 0; const c = COLLECTIBLES[h % COLLECTIBLES.length]; if (!out.includes(c)) out.push(c); }
  return out.map((c) => ({ ...c, estimate: Math.round(c.value * (0.8 + (h % 40) / 100)) }));
}

/** Bidding: each raise of 10% may beat the rival collector; stop to walk away. */
export function bid(s, id, rounds = 1, rng = Math.random) {
  const lot = auctionLots(s).find((x) => x.id === id);
  if (!lot) return { ok: false, msg: "Lot tidak ada di katalog tahun ini." };
  if (s.used?.[`lelang:${id}`]) return { ok: false, msg: "Lot ini sudah terjual." };
  const price = Math.round(lot.estimate * (1 + 0.1 * rounds));
  if (s.money < price) return { ok: false, msg: `Tawaranmu ${fmt(price)} melebihi uangmu.` };
  s.used ??= {}; s.used[`lelang:${id}`] = 1;
  const rivalMax = lot.estimate * (1 + 0.1 * rint(rng, 0, 4));
  if (price < rivalMax) return { ok: true, msg: log(s, `Kolektor lain terus menaikkan tawaran untuk ${lot.label}. Palu diketuk untuknya di ${fmt(rivalMax)}.`) };
  s.money -= price;
  const fake = chance(rng, 0.03);
  s.collection ??= [];
  s.collection.push({ uid: uid("c"), id, label: lot.label, value: fake ? Math.round(price * 0.05) : price, paid: price, fake, source: "lelang" });
  stat(s, "collected");
  return { ok: true, msg: log(s, `Palu diketuk! Kamu memenangkan ${lot.label} seharga ${fmt(price)}.${fake ? " (Belakangan ahli menyatakan barang ini palsu.)" : ""} ${bump(s, { bahagia: 4, nama: 1 })}`, fake ? "bad" : "good") };
}

/** The black market: well below market price, but fakes and raids are common. */
export function blackMarket(s, id, rng = Math.random) {
  const c = COLLECTIBLE[id];
  if (!c) return { ok: false, msg: "Tidak ada." };
  if (s.age < 18) return { ok: false, msg: "Kamu masih terlalu muda untuk urusan begini." };
  const price = Math.round(c.value * (0.35 + rng() * 0.2));
  if (s.money < price) return { ok: false, msg: `Penjual minta ${fmt(price)} tunai.` };
  s.money -= price;
  trait(s, "karma", -3);
  trait(s, "reputasiJalanan", 2);
  if (chance(rng, 0.12)) {
    s.flags.record = true;
    s.records = [...(s.records ?? []), { crime: "penadahan barang ilegal", age: s.age }];
    const fine = Math.round(price * 0.5);
    s.money -= fine;
    return { ok: true, msg: log(s, `Transaksi digerebek polisi. Barang disita, kamu didenda ${fmt(fine)} dan tercatat sebagai penadah. ${bump(s, { nama: -8, bahagia: -6 })}`, "bad") };
  }
  const fake = chance(rng, 0.3);
  s.collection ??= [];
  s.collection.push({ uid: uid("c"), id, label: c.label, value: fake ? Math.round(price * 0.05) : c.value, paid: price, fake, source: "pasar gelap" });
  stat(s, "collected");
  return { ok: true, msg: log(s, `Di sebuah gudang di pinggir kota, kamu membeli ${c.label} seharga ${fmt(price)}.${fake ? " Belakangan ketahuan barangnya palsu." : " Barangnya asli, dan harganya jauh di bawah pasar."}`, fake ? "bad" : "neutral") };
}

export function sellCollectible(s, u, rng = Math.random) {
  const it = (s.collection ?? []).find((x) => x.uid === u);
  if (!it) return { ok: false, msg: "Tidak ada." };
  const n = it.fake ? Math.round(it.value) : Math.round(it.value * (0.85 + rng() * 0.25));
  s.money += n;
  s.collection = s.collection.filter((x) => x !== it);
  return { ok: true, msg: log(s, it.fake ? `Kolektor menolak ${it.label} karena palsu. Kamu menjualnya ke pedagang loak seharga ${fmt(n)}.` : `Kamu menjual ${it.label} ke kolektor seharga ${fmt(n)}.`, it.fake ? "bad" : "good") };
}

export function collectionYear(s, rng) {
  for (const it of s.collection ?? []) {
    if (it.fake) continue;
    const d = COLLECTIBLE[it.id]?.drift ?? 0.05;
    it.value = Math.round(it.value * (1 + (rng() - 0.35) * d * 2));
  }
}
