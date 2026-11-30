// Your professional team: people you hire who actually do work for you. Each role has
// candidates with different skill, honesty and fees. Good ones make you money; dishonest ones
// can cost you dearly. Household staff and consultants live in business.js (STAFF_TYPES).
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { makeName } from "./data.js";
import { bump, log, trait } from "./core.js";

const fmt = rupiah;
const sumv = (o) => Object.values(o ?? {}).reduce((t, v) => t + v, 0);
const ENT = ["aktor", "musisi", "model", "sutradara"];
const SPORT = ["atlet", "petarung"];

/**
 * fee: { pct } share of the income they manage, or { month } a flat monthly retainer.
 * req: why you can't hire them yet ("" when you can).
 */
export const ROLES = [
  { id: "manajer_artis", label: "Manajer artis", icon: "🎬", fee: { pct: 0.15 }, desc: "Mencarikan job, menegosiasikan honor, menjaga citramu. Peluang naik level dan honor manggung/syuting lebih besar.", req: (s) => (ENT.includes(s.job?.special) ? "" : "Untuk karier aktor, musisi, model, atau sutradara") },
  { id: "agen_atlet", label: "Agen olahraga / promotor", icon: "🏟️", fee: { pct: 0.1 }, desc: "Mengurus kontrak, transfer, dan jadwal laga. Peluang naik level dan bayaran laga lebih besar.", req: (s) => (SPORT.includes(s.job?.special) ? "" : "Untuk karier pesepak bola atau petarung") },
  { id: "manajer_investasi", label: "Manajer investasi pribadi", icon: "📈", fee: { pct: 0.015, aum: true }, desc: "Mengelola uangmu: menyisakan dana darurat, sisanya diinvestasikan sesuai profil risiko, dan diatur ulang tiap tahun.", req: (s) => (s.age >= 21 ? "" : "Minimal usia 21") },
  { id: "agen_properti", label: "Agen & pengelola properti", icon: "🏘️", fee: { pct: 0.08, rent: true }, desc: "Mencarikan penyewa, menagih sewa, mengurus perbaikan kecil. Properti jarang kosong, penyewa jarang bermasalah.", req: (s) => ((s.properties ?? []).length ? "" : "Butuh properti dulu") },
  { id: "humas", label: "Humas / PR pribadi", icon: "📣", fee: { month: 25e6 }, desc: "Menjaga citra publik: kontroversi diredam, skandal tidak separah biasanya, ketenaran naik pelan-pelan.", req: (s) => ((s.traits?.ketenaran ?? 0) >= 25 || s.politics?.office ? "" : "Butuh ketenaran 25 atau sedang menjabat") },
  { id: "konsultan_politik", label: "Konsultan politik", icon: "🗳️", fee: { month: 40e6 }, desc: "Strategi kampanye, survei, dan komunikasi. Peluang menang pemilu dan kepuasan publik lebih tinggi.", req: (s) => (s.politics?.party ? "" : "Gabung partai dulu") },
  { id: "tutor", label: "Guru les privat", icon: "📚", fee: { month: 2.5e6 }, desc: "Les di rumah untukmu dan anak-anak yang masih sekolah. Ilmu dan nilai rapor naik.", req: (s) => (s.edu.current || s.people.some((p) => p.alive && p.role === "anak" && p.age >= 6 && p.age < 18) ? "" : "Untuk kamu yang masih sekolah atau anak usia sekolah") },
  { id: "akuntan", label: "Akuntan & konsultan pajak", icon: "🧮", fee: { month: 12e6 }, desc: "Pembukuan bisnis rapi, pajak efisien secara legal, dan terhindar dari denda.", req: (s) => ((s.businesses ?? []).length || (s.properties ?? []).length >= 2 ? "" : "Untuk pemilik bisnis atau beberapa properti") },
];
export const ROLE = Object.fromEntries(ROLES.map((r) => [r.id, r]));
export const RISK = { konservatif: { label: "Konservatif", mix: { deposito: 0.5, sbn: 0.4, reksadana: 0.1 } }, moderat: { label: "Moderat", mix: { sbn: 0.3, reksadana: 0.4, saham: 0.3 } }, agresif: { label: "Agresif", mix: { reksadana: 0.2, saham: 0.65, kripto: 0.15 } } };

export const hired = (s, roleId) => (s.team ?? []).find((m) => m.role === roleId);

/** Three candidates per role, refreshed each year. */
export function candidates(s, roleId) {
  s.teamPool ??= {};
  const key = `${roleId}:${s.age}`;
  if (!s.teamPool[key]) {
    let h = 0;
    for (const c of `${s.name}|${key}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rng = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    s.teamPool = { ...Object.fromEntries(Object.entries(s.teamPool).filter(([k]) => k.endsWith(`:${s.age}`))), [key]: [0, 1, 2].map((i) => {
      const skill = rint(rng, 35, 95);
      const honesty = rint(rng, 25, 98);
      const mult = 0.7 + skill / 120 + (i === 0 ? -0.15 : 0);
      const g = rng() < 0.5 ? "L" : "P";
      const hints = [skill >= 80 && "portofolio meyakinkan", skill < 50 && "masih junior", honesty < 45 && "testimoni kliennya simpang siur", honesty >= 85 && "direkomendasikan banyak orang"].filter(Boolean);
      return { id: `c${i}`, name: makeName(rng, s.ethnic, g), gender: g, skill, honesty, mult: Math.round(mult * 100) / 100, hints };
    }) };
  }
  return s.teamPool[key];
}

export const feeText = (r, mult = 1) => (r.fee.pct ? `${Math.round(r.fee.pct * mult * 1000) / 10}% ${r.fee.aum ? "dari dana kelolaan per tahun" : r.fee.rent ? "dari uang sewa" : "dari penghasilan karier"}` : `${fmt(r.fee.month * mult)}/bulan`);

export function hireTeam(s, roleId, candId) {
  const r = ROLE[roleId];
  if (!r) return { ok: false, msg: "?" };
  const why = r.req(s);
  if (why) return { ok: false, msg: why };
  if (hired(s, roleId)) return { ok: false, msg: `Kamu sudah punya ${r.label.toLowerCase()}. Berhentikan dulu kalau mau ganti.` };
  const c = candidates(s, roleId).find((x) => x.id === candId);
  if (!c) return { ok: false, msg: "Kandidat tidak ada." };
  s.team ??= [];
  s.team.push({ role: roleId, name: c.name, gender: c.gender, skill: c.skill, honesty: c.honesty, mult: c.mult, years: 0, since: s.age, risk: "moderat" });
  return { ok: true, msg: log(s, `Kamu merekrut ${c.name} sebagai ${r.label.toLowerCase()} dengan bayaran ${feeText(r, c.mult)}.`, "good") };
}

export function fireTeam(s, roleId) {
  const m = hired(s, roleId);
  if (!m) return { ok: false, msg: "Tidak ada." };
  s.team = s.team.filter((x) => x !== m);
  return { ok: true, msg: log(s, `Kamu memutus kerja sama dengan ${m.name} (${ROLE[roleId].label.toLowerCase()}).`) };
}

export function setRisk(s, risk) {
  const m = hired(s, "manajer_investasi");
  if (!m || !RISK[risk]) return { ok: false, msg: "?" };
  m.risk = risk;
  return { ok: true, msg: `Profil risiko investasimu diatur: ${RISK[risk].label.toLowerCase()}.` };
}

// ---- effects used elsewhere ----
/** Extra chance to level up in a special career, and the income multiplier on gigs. */
export function careerBoost(s) {
  const m = hired(s, ENT.includes(s.job?.special) ? "manajer_artis" : "agen_atlet");
  return m ? { level: m.skill / 400, income: 1 + m.skill / 250 } : { level: 0, income: 1 };
}
export const campaignBoost = (s) => (hired(s, "konsultan_politik")?.skill ?? 0) / 10;
export const prShield = (s) => !!hired(s, "humas");
export const propertyAgent = (s) => hired(s, "agen_properti");

/** Yearly: fees, the work they do, and what a dishonest hire may do. */
export function teamYear(s, rng, flowFn) {
  for (const m of [...(s.team ?? [])]) {
    const r = ROLE[m.role];
    m.years += 1;
    m.skill = clamp(m.skill + rint(rng, 0, 2));
    if (r.req(s)) { s.team = s.team.filter((x) => x !== m); log(s, `Kerja sama dengan ${m.name} (${r.label.toLowerCase()}) berakhir karena sudah tidak relevan.`); continue; }
    // dishonest people
    if (m.honesty < 45 && chance(rng, (45 - m.honesty) / 160)) {
      const lost = m.role === "manajer_investasi" ? Math.round(sumv(s.portfolio) * (0.2 + rng() * 0.4)) : m.role === "manajer_artis" || m.role === "agen_atlet" ? Math.round((s.job?.salary ?? 0) * rint(rng, 2, 8)) : rint(rng, 10, 80) * 1e6;
      if (m.role === "manajer_investasi") { const tot = sumv(s.portfolio) || 1; for (const k of Object.keys(s.portfolio ?? {})) s.portfolio[k] = Math.round(s.portfolio[k] * (1 - lost / tot)); }
      else flowFn(s, "Uang digelapkan", -lost);
      s.team = s.team.filter((x) => x !== m);
      log(s, `${m.name}, ${r.label.toLowerCase()}-mu, ketahuan menggelapkan ${fmt(lost)} lalu menghilang. Kamu melapor ke polisi, tapi uangnya sulit kembali. ${bump(s, { bahagia: -10 })}`, "bad");
      continue;
    }
    switch (m.role) {
      case "manajer_artis": case "agen_atlet":
        if (chance(rng, 0.4 + m.skill / 300)) { const n = Math.round((s.job?.salary ?? 5e6) * rint(rng, 2, 6) * (m.skill / 70)); flowFn(s, "Honor karier", n); log(s, `${m.name} mendapatkanmu ${m.role === "agen_atlet" ? "kontrak sponsor dan bonus laga" : pick(rng, ["kontrak iklan", "job off-air", "tawaran tampil di acara TV", "kontrak brand ambassador"])} senilai ${fmt(n)}.`, "good"); trait(s, "ketenaran", 2); }
        break;
      case "manajer_investasi": manageMoney(s, m, rng); break;
      case "humas": trait(s, "ketenaran", 2); bump(s, { nama: 1 }); break;
      case "konsultan_politik": if (s.politics?.office) s.politics.approval = clamp(s.politics.approval + Math.round(m.skill / 30)); break;
      case "tutor":
        if (s.edu.current) bump(s, { ilmu: 2 + Math.round(m.skill / 40) });
        for (const k of s.people.filter((p) => p.alive && p.role === "anak" && p.age >= 6 && p.age < 18)) k.ilmu = clamp((k.ilmu ?? 50) + 2 + Math.round(m.skill / 40));
        break;
      case "akuntan": if ((s.ledgerNow?.["Denda perizinan"] ?? 0) < 0) flowFn(s, "Denda perizinan", -s.ledgerNow["Denda perizinan"]); break;
    }
    // fees, charged on what they handled this year
    let fee = 0;
    if (r.fee.month) fee = r.fee.month * 12 * m.mult;
    else if (r.fee.aum) fee = sumv(s.portfolio) * r.fee.pct * m.mult;
    else if (r.fee.rent) fee = (s.ledgerNow?.["Pendapatan sewa properti"] ?? 0) * r.fee.pct * m.mult;
    else fee = ((s.job?.salary ?? 0) * 12 + (s.ledgerNow?.["Honor karier"] ?? 0)) * r.fee.pct * m.mult;
    if (fee > 0) flowFn(s, `Fee ${r.label.toLowerCase()}`, -Math.round(fee));
  }
}

/** The investment manager keeps an emergency fund in cash and invests the rest by the chosen mix. */
function manageMoney(s, m, rng) {
  const yearlySpend = 12 * 4e6 * (s.lifestyle === "mewah" ? 4 : s.lifestyle === "nyaman" ? 2 : 1);
  const keep = yearlySpend / 2;
  const excess = Math.max(0, s.money - keep);
  const total = excess + sumv(s.portfolio);
  if (total < 10e6) return;
  const mix = RISK[m.risk ?? "moderat"].mix;
  s.money -= excess;
  s.portfolio = Object.fromEntries(Object.entries(mix).map(([k, w]) => [k, Math.round(total * w)]));
  // skill shows up as a small extra return each year
  const extra = Math.round(total * (m.skill - 60) / 3000);
  if (extra) s.portfolio[Object.keys(mix)[0]] += extra;
  log(s, `${m.name} menata ulang portofoliomu (${RISK[m.risk ?? "moderat"].label.toLowerCase()}): ${fmt(total)} dikelola, ${fmt(keep)} disisakan sebagai dana darurat.`);
}
