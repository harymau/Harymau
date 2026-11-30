// Politics: join a (fictional) party, run campaigns with a budget and promises against an
// opponent, hold office from village head to president, manage approval during the term, face
// scandals and impeachment. Plus fame & scandal handling, seasonal events and emigration.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { bump, log, stat, trait } from "./core.js";
import { campaignBoost, prShield } from "./team.js";

const fmt = rupiah;

export const PARTIES = ["Partai Nusantara Raya", "Partai Rakyat Bersatu", "Partai Karya Muda", "Partai Hijau Kebangsaan", "Partai Suara Desa"];

/** Offices from the bottom up. needs: previous office required (or fame). salary per month. */
export const OFFICES = [
  { id: "kades", label: "Kepala desa", minAge: 25, cost: 150e6, salary: 4e6, base: 0.45 },
  { id: "dprd_kab", label: "Anggota DPRD kabupaten/kota", minAge: 21, cost: 400e6, salary: 18e6, base: 0.35, party: true },
  { id: "bupati", label: "Bupati / wali kota", minAge: 30, cost: 8e9, salary: 45e6, base: 0.22, party: true, needs: ["kades", "dprd_kab", "dprd", "dpr"] },
  { id: "dpr", label: "Anggota DPR RI", minAge: 21, cost: 5e9, salary: 65e6, base: 0.2, party: true },
  { id: "gubernur", label: "Gubernur", minAge: 30, cost: 40e9, salary: 80e6, base: 0.15, party: true, needs: ["bupati", "dpr"] },
  { id: "presiden", label: "Presiden", minAge: 40, cost: 500e9, salary: 300e6, base: 0.08, party: true, needs: ["gubernur", "dpr"], fame: 70 },
];
export const OFFICE = Object.fromEntries(OFFICES.map((o) => [o.id, o]));
export const PROMISES = [
  ["sekolah", "Sekolah & kuliah gratis"], ["jalan", "Perbaikan jalan & infrastruktur"], ["kerja", "Lapangan kerja untuk anak muda"],
  ["sehat", "Layanan kesehatan gratis"], ["korupsi", "Pemerintahan bersih tanpa korupsi"], ["bansos", "Bansos & sembako murah"],
];

export function joinParty(s, name) {
  if (s.age < 17) return { ok: false, msg: "Minimal usia 17 untuk menjadi anggota partai." };
  s.politics ??= {};
  if (s.politics.party) return { ok: false, msg: `Kamu sudah anggota ${s.politics.party}.` };
  s.politics.party = PARTIES.includes(name) ? name : PARTIES[0];
  return { ok: true, msg: log(s, `Kamu resmi menjadi kader ${s.politics.party} dan mulai rajin datang ke rapat ranting. ${bump(s, { nama: 1 })}`) };
}

export function officeList(s) {
  const held = s.politics?.held ?? [];
  return OFFICES.map((o) => {
    let reason = "";
    if (s.age < o.minAge) reason = `Minimal usia ${o.minAge}`;
    else if (o.party && !s.politics?.party) reason = "Harus diusung partai (gabung partai dulu)";
    else if (o.needs && !o.needs.some((x) => held.includes(x)) && !(o.fame && (s.traits?.ketenaran ?? 0) >= o.fame)) reason = `Butuh pengalaman sebagai ${o.needs.map((x) => OFFICE[x]?.label ?? "anggota DPRD").join(" / ")}`;
    else if (o.fame && (s.traits?.ketenaran ?? 0) < o.fame && !held.includes("gubernur")) reason = `Butuh ketenaran ${o.fame} atau pernah jadi gubernur`;
    else if (s.flags?.record) reason = "Punya catatan kriminal";
    else if (s.politics?.office) reason = "Sedang menjabat";
    else if (s.prison) reason = "Sedang di lapas";
    return { ...o, ok: !reason, reason };
  });
}

/** Runs an election. budget: 0.5–2 x the usual cost. promises: up to 3 ids. */
export function runCampaign(s, officeId, budgetMult = 1, promises = [], rng = Math.random) {
  const o = officeList(s).find((x) => x.id === officeId);
  if (!o) return { ok: false, msg: "?" };
  if (!o.ok) return { ok: false, msg: o.reason };
  const cost = Math.round(o.cost * budgetMult);
  if (s.money < cost) return { ok: false, msg: `Dana kampanye ${fmt(cost)}. Cari donatur atau kurangi anggaran.` };
  s.money -= cost;
  const prom = promises.slice(0, 3);
  const opp = rint(rng, 35, 70);
  const appeal = prom.length * 3 + (prom.includes("korupsi") && (s.traits?.karma ?? 50) > 60 ? 4 : 0) + (prom.includes("bansos") ? 3 : 0);
  const me = 25 + (s.stats.nama - 50) / 2 + (s.stats.karisma - 50) / 2.5 + (s.traits?.ketenaran ?? 0) / 3 + Math.log2(budgetMult) * 8 + appeal + (s.school?.fame ?? 0) / 10 + rint(rng, -12, 12) + o.base * 40 + campaignBoost(s);
  const share = clamp(Math.round((me / (me + opp)) * 100), 5, 85);
  s.politics ??= {};
  stat(s, "campaigns");
  if (share < 50) return { ok: true, msg: log(s, `Kampanye ${o.label.toLowerCase()} selesai: baliho di setiap tiang listrik, blusukan ke pasar, debat di TV lokal. Hasil hitung cepat: ${share}% melawan ${100 - share}%. Kamu kalah. Dana ${fmt(cost)} habis. ${bump(s, { bahagia: -12 })}`, "bad") };
  s.politics.office = officeId;
  s.politics.term = 5;
  s.politics.terms = s.politics.office === s.politics.lastOffice ? (s.politics.terms ?? 1) + 1 : 1;
  s.politics.lastOffice = officeId;
  s.politics.approval = 55;
  s.politics.promises = prom;
  s.politics.kept = [];
  s.politics.held = [...new Set([...(s.politics.held ?? []), officeId])];
  s.flags.office = officeId;
  stat(s, "wins");
  if (s.job) log(s, `Kamu melepas pekerjaan sebagai ${s.job.title}.`);
  delete s.career;
  s.job = { id: `jabatan_${officeId}`, title: o.label, salary: o.salary, years: 0, perf: 55, rank: 0, special: "politik", informal: false };
  trait(s, "ketenaran", { kades: 5, dprd_kab: 8, bupati: 15, dpr: 15, gubernur: 25, presiden: 50 }[officeId], false);
  return { ok: true, msg: log(s, `Kamu menang pemilihan ${o.label.toLowerCase()} dengan ${share}% suara! Janji kampanyemu: ${prom.map((p) => PROMISES.find(([k]) => k === p)[1].toLowerCase()).join(", ") || "tidak ada yang spesifik"}. Dilantik untuk masa jabatan 5 tahun. ${bump(s, { bahagia: 15, nama: 8 })}`, "big") };
}

export const TERM_ACTS = [
  { id: "program", label: "Jalankan program janji kampanye", icon: "📋" },
  { id: "blusukan", label: "Blusukan ke warga", icon: "🚶" },
  { id: "proyek", label: "Resmikan proyek infrastruktur", icon: "🏗️" },
  { id: "kritik", label: "Tanggapi kritik di media", icon: "🎙️" },
  { id: "mundur", label: "Mengundurkan diri", icon: "🚪" },
];

export function termAct(s, act, rng = Math.random) {
  const p = s.politics;
  if (!p?.office) return { ok: false, msg: "Kamu tidak sedang menjabat." };
  s.used ??= {};
  const key = `jabatan:${act}`;
  const n = (s.used[key] = (s.used[key] ?? 0) + 1);
  const k = n <= 1 ? 1 : n <= 3 ? 0.4 : 0.1;
  let msg;
  switch (act) {
    case "program": {
      const todo = (p.promises ?? []).filter((x) => !p.kept.includes(x));
      if (!todo.length) { p.approval = clamp(p.approval + Math.round(2 * k)); msg = "Semua janji kampanye sudah kamu jalankan. Kamu fokus merawat program yang ada."; break; }
      const pr = todo[0];
      if (chance(rng, 0.55 + (s.stats.ilmu - 50) / 200)) { p.kept.push(pr); p.approval = clamp(p.approval + Math.round(10 * k)); msg = `Program "${PROMISES.find(([x]) => x === pr)[1]}" berjalan dan dirasakan warga. Kepuasan publik naik.`; }
      else { p.approval = clamp(p.approval - 4); msg = `Program "${PROMISES.find(([x]) => x === pr)[1]}" tersendat di birokrasi dan anggaran.`; }
      break;
    }
    case "blusukan": p.approval = clamp(p.approval + Math.round(5 * k)); msg = `Kamu blusukan ke ${pick(rng, ["pasar tradisional", "kampung nelayan", "permukiman padat", "sawah petani"])} dan mendengar keluhan warga langsung. ${bump(s, { karisma: 1 })}`; break;
    case "proyek": p.approval = clamp(p.approval + Math.round(6 * k)); msg = `Kamu meresmikan ${pick(rng, ["jembatan baru", "puskesmas", "jalan desa", "pasar rakyat"])} dengan gunting pita. Fotonya terpampang di koran lokal.`; break;
    case "kritik": { const good = chance(rng, 0.4 + s.stats.karisma / 250); p.approval = clamp(p.approval + (good ? 4 : -6)); msg = good ? "Jawabanmu tenang dan berbasis data. Kritik mereda." : "Jawabanmu terdengar defensif dan dipotong-potong jadi bahan meme."; break; }
    case "mundur": return { ok: true, msg: endTerm(s, "mengundurkan diri") };
    default: return { ok: false, msg: "?" };
  }
  log(s, msg);
  return { ok: true, msg };
}

function endTerm(s, how) {
  const o = OFFICE[s.politics.office];
  const t = `Kamu ${how} dari jabatan ${o.label.toLowerCase()} dengan tingkat kepuasan publik ${s.politics.approval}%.`;
  s.politics.office = null;
  s.flags.lastJob = o.label;
  s.job = null;
  return log(s, t, "big");
}

/** Yearly: approval drifts, scandals happen, the term ends, low approval can mean impeachment. */
export function politicsYear(s, rng) {
  const p = s.politics;
  if (!p?.office) return;
  p.term -= 1;
  p.approval = clamp(p.approval + rint(rng, -6, 3) + (p.kept.length - (p.promises?.length ?? 0)));
  if (chance(rng, 0.12)) { p.approval = clamp(p.approval - 12); log(s, `Skandal: ${pick(rng, ["rekaman obrolanmu bocor ke media", "proyek di wilayahmu mangkrak", "kerabatmu kedapatan memenangkan tender", "kamu terekam tertidur saat rapat paripurna"])}. Kepuasan publik turun.`, "bad"); }
  if (p.approval < 18 && ["presiden", "gubernur", "bupati"].includes(p.office) && chance(rng, 0.4)) {
    endTerm(s, p.office === "presiden" ? "dimakzulkan MPR dan diberhentikan" : "diberhentikan setelah DPRD mengajukan hak angket dan Mahkamah Agung menyetujuinya,");
    bump(s, { nama: -15, bahagia: -12 });
    return;
  }
  if (p.term <= 0) {
    const again = p.terms < 2 && p.approval >= 50;
    const done = endTerm(s, "menyelesaikan masa jabatan");
    if (again) log(s, "Partai mendorongmu maju lagi untuk periode kedua. Buka tab Karier khusus → Politik untuk mendaftar.", "good");
    void done;
  }
}

// ============================ Fame & scandal ============================
/** Yearly: famous people attract sponsors, media, controversy and, if they misbehave, scandals. */
export function fameYear(s, rng) {
  const f = s.traits?.ketenaran ?? 0;
  if (f >= 50 && chance(rng, 0.35)) {
    const n = Math.round(f * rint(rng, 3, 12) * 1e6);
    s.money += n; stat(s, "earned", n);
    s.ledgerNow ??= {}; s.ledgerNow["Kontrak sponsor & brand"] = (s.ledgerNow["Kontrak sponsor & brand"] ?? 0) + n;
    log(s, `Sebuah brand ${pick(rng, ["minuman", "skincare", "aplikasi e-commerce", "otomotif", "bank digital"])} mengontrakmu sebagai bintang iklan: ${fmt(n)}.`, "good");
  }
  if (f >= 40 && chance(rng, 0.2) && prShield(s)) log(s, "Sebuah potongan videomu sempat digoreng warganet, tapi humasmu cepat meluruskan dan isunya reda dalam sehari.");
  else if (f >= 40 && chance(rng, 0.2)) {
    s.queue.push({ id: "kontroversi", ctx: {}, text: `Potongan videomu ${pick(rng, ["salah mengucapkan nama daerah", "terlihat cuek ke penggemar", "berkomentar soal isu sensitif", "memakai barang yang dianggap pamer"])} viral dan dihujat warganet.`, choices: CONTROVERSY.choices.map((c) => c.label) });
  }
  const sins = (s.people ?? []).some((p) => p.role === "selingkuhan") || (s.records ?? []).some((r) => r.age === s.age) || (s.habits?.narkoba ?? 0) > 20;
  if (f >= 30 && sins && chance(rng, 0.4)) {
    trait(s, "ketenaran", 5);
    if (s.social) s.social.followers = Math.round(s.social.followers * 0.8);
    if (prShield(s)) bump(s, { nama: 7 }); // the PR team limits the damage
    log(s, `Skandal! Media gosip membongkar ${(s.people ?? []).some((p) => p.role === "selingkuhan") ? "perselingkuhanmu" : (s.habits?.narkoba ?? 0) > 20 ? "kebiasaanmu memakai narkoba" : "kasus hukummu"}. Kontrak iklan dibatalkan dan pengikut berkurang. ${bump(s, { nama: -15, bahagia: -10 })}`, "bad");
  }
  if (f >= 70 && chance(rng, 0.3)) log(s, `Kamu diundang ke acara penghargaan dan jadi tajuk utama media hiburan. ${bump(s, { bahagia: 3 })}`, "good");
}

export const CONTROVERSY = {
  id: "kontroversi",
  choices: [
    { label: "Klarifikasi dan minta maaf", run: (s) => { trait(s, "karma", 2); return log(s, `Video klarifikasimu dianggap tulus. Badai mereda. ${bump(s, { nama: 2 })}`); } },
    { label: "Diam, tunggu reda", run: (s) => { trait(s, "ketenaran", -4); return log(s, "Kamu menghilang sebulan dari media sosial. Pelan-pelan orang lupa, tapi sebagian pengikut pergi."); } },
    { label: "Balas para pengkritik", run: (s, rng) => { trait(s, "ketenaran", 6); return log(s, `Kamu membalas dengan konten pedas. Namamu makin ramai dibicarakan, tapi tidak dalam arti yang baik. ${bump(s, { nama: -8 })}`, "bad"); } },
    { label: "Sewa konsultan citra (Rp 50 jt)", run: (s) => { s.money -= 50e6; return log(s, `Tim PR menyusun narasi, mengatur wawancara, dan mengalihkan isu. Citramu pulih. ${bump(s, { nama: 4 })}`, "good"); } },
  ],
};

// ============================ Seasonal & limited-time events ============================
/** Which season is active right now, based on the real-world date the game is played. */
export function currentSeason(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (m === 8) return { id: "agustus", label: "Bulan kemerdekaan", icon: "🇮🇩" };
  if (m === 12 && d >= 10) return { id: "akhir_tahun", label: "Liburan akhir tahun & Harbolnas", icon: "🎄" };
  if (m === 1 || (m === 2 && d <= 20)) return { id: "imlek", label: "Musim Imlek", icon: "🧧" };
  const ramadan = { 2026: [2, 18], 2027: [2, 8], 2028: [1, 28], 2029: [1, 16], 2030: [1, 6] }[date.getFullYear()];
  if (ramadan) { const start = new Date(date.getFullYear(), ramadan[0] - 1, ramadan[1]); const diff = (date - start) / 864e5; if (diff >= 0 && diff <= 33) return { id: "ramadan", label: "Ramadan & Lebaran", icon: "🌙" }; }
  if (m === 10) return { id: "batik", label: "Bulan batik nasional", icon: "👘" };
  return null;
}

// ============================ Emigration ============================
export const COUNTRIES = [
  { id: "Malaysia", city: "Kuala Lumpur", pay: 1.4, cost: 1.3 }, { id: "Singapura", city: "Singapura", pay: 3, cost: 2.6 },
  { id: "Jepang", city: "Tokyo", pay: 2.6, cost: 2.2 }, { id: "Australia", city: "Melbourne", pay: 3.2, cost: 2.7 },
  { id: "Belanda", city: "Amsterdam", pay: 3.3, cost: 2.8 }, { id: "Amerika Serikat", city: "San Francisco", pay: 4, cost: 3.4 },
];

export function emigrate(s, countryId) {
  const c = COUNTRIES.find((x) => x.id === countryId);
  if (!c) return { ok: false, msg: "?" };
  if (!s.docs?.paspor) return { ok: false, msg: "Butuh paspor." };
  if (s.politics?.office) return { ok: false, msg: "Kamu sedang menjabat." };
  if (s.age < 18) return { ok: false, msg: "Minimal usia 18." };
  const cost = 60e6;
  if (s.money < cost) return { ok: false, msg: `Pindah negara butuh sekitar ${fmt(cost)} untuk visa, tiket, dan biaya awal.` };
  s.money -= cost;
  s.country = c.id; s.place = c.city; s.abroadSince = s.age;
  s.flags.countries = [...new Set([...(s.flags.countries ?? []), c.id])];
  if (s.job) { log(s, `Kamu melepas pekerjaan sebagai ${s.job.title}.`); s.job = null; }
  return { ok: true, msg: log(s, `Kamu pindah ke ${c.city}, ${c.id}. Penghasilan di sana bisa ${c.pay} kali lipat, tapi biaya hidupnya juga ${c.cost} kali. Rindu sambal dan suara azan/lonceng gereja dari kampung halaman. ${bump(s, { bahagia: 3 })}`, "big") };
}

export function naturalize(s) {
  if (!s.country || s.country === "Indonesia") return { ok: false, msg: "Kamu tinggal di Indonesia." };
  if (s.age - (s.abroadSince ?? s.age) < 5) return { ok: false, msg: "Butuh tinggal minimal 5 tahun." };
  s.citizenship = `Warga negara ${s.country}`;
  return { ok: true, msg: log(s, `Kamu mengucapkan sumpah sebagai warga negara ${s.country}. Karena Indonesia tidak mengenal kewarganegaraan ganda, status WNI-mu gugur. ${bump(s, { bahagia: -2 })}`, "big") };
}

export function goHome(s) {
  if (!s.country || s.country === "Indonesia") return { ok: false, msg: "Kamu sudah di Indonesia." };
  s.country = "Indonesia"; s.place = "Jakarta";
  if (s.job) s.job = null;
  return { ok: true, msg: log(s, `Kamu pulang ke Indonesia. Bau tanah basah dan gorengan di bandara langsung menyambut. ${bump(s, { bahagia: 6 })}`, "good") };
}
