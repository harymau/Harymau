// Crime, trial and prison. Crimes are abstracted (no "how-to"): each has a payoff, a chance of
// being caught, and a sentence range loosely based on the KUHP / special laws. Consequences last:
// a criminal record blocks jobs that require an SKCK.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { addPerson, bump, log, parents, partner, people, sweetheart, trait } from "./core.js";
import { flow } from "./economy.js";

const fmt = rupiah;
const GOV = ["asn", "asn_guru", "polisi", "tni", "dprd", "pajak", "jaksa", "hakim", "camat"];

export const CRIMES = [
  { id: "vandal", label: "Corat-coret fasilitas umum", icon: "🖍️", minAge: 12, catch: 0.3, reward: [0, 0], months: [0, 0], fine: [1e6, 5e6], law: "Perda ketertiban umum", nama: -4, desc: "Denda dan kerja sosial" },
  { id: "copet", label: "Mencopet di pasar", icon: "👛", minAge: 12, catch: 0.28, reward: [1e5, 1.5e6], months: [3, 24], law: "Pasal 362 KUHP (pencurian)", nama: -10 },
  { id: "keroyok", label: "Ikut mengeroyok orang", icon: "👊", minAge: 14, catch: 0.45, reward: [0, 0], months: [6, 30], law: "Pasal 170 KUHP (kekerasan bersama)", nama: -12, sehat: -6 },
  { id: "judol", label: "Main judi online", icon: "🎰", minAge: 17, catch: 0.05, reward: [0, 0], months: [6, 24], law: "Pasal 303 KUHP & UU ITE", nama: -6, gamble: true },
  { id: "curanmor", label: "Mencuri motor", icon: "🛵", minAge: 16, catch: 0.32, reward: [5e6, 12e6], months: [24, 60], law: "Pasal 363 KUHP (pencurian dengan pemberatan)", nama: -18 },
  { id: "tipu_online", label: "Penipuan online", icon: "💻", minAge: 17, minIlmu: 50, catch: 0.22, reward: [5e6, 60e6], months: [24, 60], law: "Pasal 378 KUHP & UU ITE", nama: -18 },
  { id: "gelap", label: "Menggelapkan uang kantor", icon: "🧾", minAge: 19, needsJob: true, catch: 0.35, reward: "salary", months: [24, 48], law: "Pasal 374 KUHP (penggelapan dalam jabatan)", nama: -20, fired: true },
  { id: "pungli", label: "Terima pungli / suap", icon: "💵", minAge: 19, needsGov: true, catch: 0.18, reward: [5e6, 40e6], months: [12, 48], law: "UU Tipikor", nama: -22, fired: true },
  { id: "korupsi", label: "Korupsi anggaran proyek", icon: "🏛️", minAge: 22, needsGov: true, catch: 0.28, reward: "corruption", months: [48, 144], law: "UU Tipikor (pasal 2 & 3)", nama: -35, fired: true, restitution: true },
  { id: "maling_rumah", label: "Membobol rumah kosong", icon: "🏚️", minAge: 15, catch: 0.3, reward: [3e6, 25e6], months: [24, 84], law: "Pasal 363 KUHP (pencurian dengan pemberatan)", nama: -18 },
  { id: "rampok_toko", label: "Merampok minimarket", icon: "🏪", minAge: 17, catch: 0.5, reward: [5e6, 30e6], months: [48, 108], law: "Pasal 365 KUHP (pencurian dengan kekerasan)", nama: -25, cred: 6 },
  { id: "peras", label: "Memeras orang dengan ancaman", icon: "📵", minAge: 18, catch: 0.35, reward: [10e6, 80e6], months: [24, 108], law: "Pasal 368 KUHP (pemerasan)", nama: -22, cred: 5 },
  { id: "investasi_bodong", label: "Menjalankan investasi bodong", icon: "📈", minAge: 21, minIlmu: 55, catch: 0.3, reward: [100e6, 2e9], months: [48, 180], law: "UU Perbankan & Pasal 378 KUHP", nama: -35, restitution: true },
  { id: "edar_narkoba", label: "Mengedarkan narkoba", icon: "💊", minAge: 17, catch: 0.35, reward: [20e6, 200e6], months: [60, 240], law: "UU Narkotika", nama: -35, cred: 10 },
  { id: "aniaya", label: "Menganiaya seseorang", icon: "🩸", minAge: 15, catch: 0.55, reward: [0, 0], months: [24, 60], law: "Pasal 351 KUHP (penganiayaan)", nama: -20, cred: 5, karma: -12 },
  { id: "rampok_bank", label: "Merampok bank", icon: "🏦", minAge: 20, catch: 0.7, reward: [300e6, 3e9], months: [96, 180], law: "Pasal 365 KUHP (perampokan berat)", nama: -40, cred: 25 },
  { id: "coba_bunuh", label: "Percobaan pembunuhan", icon: "⚠️", minAge: 18, catch: 0.7, reward: [0, 0], months: [84, 180], law: "Pasal 338 jo. 53 KUHP", nama: -40, cred: 12, karma: -30 },
  { id: "bunuh", label: "Pembunuhan", icon: "⚰️", minAge: 18, catch: 0.75, reward: [0, 0], months: [144, 240], law: "Pasal 338/340 KUHP", nama: -60, cred: 20, karma: -45 },
  { id: "pajak", label: "Gelapkan pajak bisnis", icon: "📉", minAge: 18, needsBiz: true, catch: 0.2, reward: "tax", months: [24, 72], law: "UU KUP pasal 39", nama: -15, finePct: 2 },
];

export function crimeOptions(s) {
  return CRIMES.filter((c) => s.age >= c.minAge && !s.prison).map((c) => {
    let reason = null;
    if (c.minIlmu && s.stats.ilmu < c.minIlmu) reason = `Butuh Ilmu ${c.minIlmu}`;
    else if (c.needsJob && !s.job) reason = "Butuh pekerjaan";
    else if (c.needsGov && !GOV.includes(s.job?.id) && s.job?.special !== "politik") reason = "Hanya untuk pejabat/aparat";
    else if (c.needsBiz && !(s.businesses ?? []).length) reason = "Butuh bisnis";
    return { ...c, ok: !reason, reason };
  });
}

function payoff(s, c, rng) {
  if (c.reward === "salary") return Math.round(s.job.salary * rint(rng, 3, 12));
  if (c.reward === "corruption") return Math.round(rint(rng, 50, 400) * 1e6 * (1 + (s.job.rank ?? 0)));
  if (c.reward === "tax") return Math.round((s.businesses ?? []).reduce((t, b) => t + Math.max(0, b.last?.profit ?? 0), 0) * 0.22) || 2e6;
  return rint(rng, c.reward[0], c.reward[1]);
}

/** Commits a crime. If caught, queues a trial choice; returns a message either way. */
export function commitCrime(s, id, rng) {
  const c = crimeOptions(s).find((x) => x.id === id);
  if (!c || !c.ok) return { ok: false, msg: c?.reason ?? "Tidak bisa." };
  bump(s, { bahagia: -2 }); // guilt and fear
  if (c.gamble) {
    const stake = Math.max(100000, Math.min(Math.max(0, s.money), rint(rng, 1, 10) * 500000));
    const win = rng() < 0.25;
    flow(s, "Judi online", win ? Math.round(stake * (0.5 + rng())) : -stake);
    s.flags.judol = (s.flags.judol ?? 0) + 1;
    if (s.flags.judol >= 3) bump(s, { bahagia: -4, nama: -2 });
    const caught = chance(rng, c.catch);
    if (!caught) return { ok: true, msg: log(s, win ? `Kamu menang sedikit di situs judi. Rasanya ingin main lagi — begitulah jebakannya.` : `Kamu kalah ${fmt(stake)} di situs judi online.`, "bad") };
  } else {
    const gain = payoff(s, c, rng);
    const odds = clamp(c.catch + (s.flags.record ? 0.1 : 0) - (s.stats.ilmu - 50) / 400, 0.03, 0.9);
    if (c.karma) trait(s, "karma", c.karma);
    if (c.cred) trait(s, "reputasiJalanan", c.cred);
    if (!chance(rng, clamp(odds - (s.gang ? 0.08 : 0) + (s.gang?.heat ?? 0) / 200, 0.03, 0.95))) {
      if (gain) flow(s, "Hasil kejahatan", gain);
      if (s.gang) s.gang.heat = clamp((s.gang.heat ?? 0) + 6);
      s.flags.crimes = (s.flags.crimes ?? 0) + 1;
      return { ok: true, msg: log(s, gain ? `Kamu lolos dan mendapat ${fmt(gain)}. Tapi rasa was-was tidak hilang. ${bump(s, { bahagia: -3 })}` : `Kamu lolos kali ini, tapi rasa bersalah menghantui. ${bump(s, { bahagia: -3 })}`, "bad") };
    }
    if (gain && c.restitution) { flow(s, "Hasil kejahatan", gain); s.flags.restitution = gain; } // the money was taken before the case surfaced
  }
  // caught
  if (!c.months[1]) {
    const fine = rint(rng, c.fine[0], c.fine[1]);
    flow(s, "Denda", -fine);
    return { ok: true, msg: log(s, `Kamu ketahuan dan didenda ${fmt(fine)} plus kerja sosial membersihkan taman kota. ${bump(s, { nama: c.nama })}`, "bad") };
  }
  const months = rint(rng, c.months[0], c.months[1]);
  s.queue.unshift({ id: "sidang", ctx: { crime: c.id, months }, text: `Kamu ditangkap dan disidang dengan dakwaan ${c.law}. Jaksa menuntut ${Math.round(months * 1.2)} bulan penjara. Bagaimana pembelaanmu?`, choices: ["Sewa pengacara (biaya besar)", "Pakai pengacara negara (prodeo)", "Mengaku dan minta keringanan"] });
  bump(s, { bahagia: -10, nama: c.nama });
  if (c.sehat) bump(s, { sehat: c.sehat });
  return { ok: true, msg: log(s, "Kamu tertangkap! Polisi membawamu ke kantor untuk diperiksa.", "bad") };
}

const lawyerFee = (c) => ({ maling_rumah: 30e6, rampok_toko: 40e6, peras: 50e6, investasi_bodong: 400e6, edar_narkoba: 150e6, aniaya: 40e6, rampok_bank: 300e6, coba_bunuh: 200e6, bunuh: 300e6,  copet: 15e6, keroyok: 20e6, judol: 20e6, curanmor: 30e6, tipu_online: 50e6, gelap: 75e6, pungli: 100e6, korupsi: 300e6, pajak: 150e6 })[c.id] ?? 25e6;

export const TRIAL = {
  id: "sidang",
  text: () => "",
  choices: [
    {
      label: "Sewa pengacara (biaya besar)",
      run: (s, rng, ctx) => {
        const c = CRIMES.find((x) => x.id === ctx.crime);
        const fee = lawyerFee(c);
        flow(s, "Biaya pengacara", -fee);
        if (chance(rng, 0.18)) return log(s, `Pengacaramu menunjukkan bukti yang lemah. Hakim memutus bebas! Biaya pengacara ${fmt(fee)}. ${bump(s, { bahagia: 10 })}`, "big");
        return sentence(s, c, Math.round(ctx.months * 0.6), rng, `Pengacara (${fmt(fee)}) berhasil meringankan vonis.`);
      },
    },
    { label: "Pakai pengacara negara (prodeo)", run: (s, rng, ctx) => sentence(s, CRIMES.find((x) => x.id === ctx.crime), ctx.months, rng, "Pengacara negara mendampingimu seadanya.") },
    { label: "Mengaku dan minta keringanan", run: (s, rng, ctx) => sentence(s, CRIMES.find((x) => x.id === ctx.crime), Math.round(ctx.months * 0.75), rng, `Hakim mempertimbangkan sikap kooperatifmu. ${bump(s, { nama: 2 })}`) },
  ],
};

function sentence(s, c, months, rng, intro) {
  if ((s.staff ?? []).some((x) => x.type === "k_hukum")) { if (chance(rng, 0.3)) return log(s, `Pengacara pribadimu membongkar kelemahan dakwaan. Kamu divonis bebas. ${bump(s, { bahagia: 10 })}`, "big"); months = Math.max(1, Math.round(months * 0.6)); intro += " Pengacara pribadimu mendampingi sejak penyidikan."; }
  const minor = s.age < 18;
  if (minor) months = Math.max(1, Math.round(months / 2)); // UU SPPA: max half the adult sentence, served in an LPKA
  const lapas = minor ? "LPKA (lembaga pembinaan khusus anak)" : pick(rng, ["Lapas Cipinang", "Lapas Sukamiskin", "Lapas Kelas IIA", "Rutan setempat", "Lapas Nusakambangan"].slice(0, c.id === "korupsi" ? 2 : 4));
  s.prison = { months, served: 0, crime: c.id, label: c.label, lapas, behavior: 50 };
  // the people inside
  s.people = s.people.filter((p) => !["napi", "sipir"].includes(p.role));
  for (let i = 0; i < 2; i++) addPerson(s, rng, { role: "napi", gender: s.gender, age: s.age + rint(rng, -8, 15), rel: rint(rng, 30, 55), extra: { job: pick(rng, ["kasus narkoba", "kasus pencurian", "kasus penipuan", "kasus korupsi", "kasus penganiayaan"]) } });
  addPerson(s, rng, { role: "sipir", age: rint(rng, 28, 50), rel: 40, extra: { job: "petugas lapas" } });
  s.flags.record = (s.flags.record ?? 0) + 1;
  s.records ??= [];
  s.records.push({ crime: c.label, months, age: s.age, law: c.law });
  let extra = "";
  if (c.finePct && c.reward === "tax") { const f = Math.round(payoff(s, c, rng) * c.finePct); flow(s, "Denda pajak", -f); extra += ` Denda pajak ${fmt(f)}.`; }
  if (c.restitution && s.flags.restitution) { flow(s, "Uang pengganti negara", -s.flags.restitution); extra += ` Wajib membayar uang pengganti ${fmt(s.flags.restitution)}.`; delete s.flags.restitution; }
  if (s.job) { extra += ` Kamu diberhentikan dari pekerjaan sebagai ${s.job.title}.`; s.job = null; }
  if (s.edu.current) { extra += " Sekolah/kuliahmu terputus."; s.edu.current = null; }
  const pc = sweetheart(s);
  if (pc && chance(rng, 0.6)) { pc.role = "mantan"; extra += ` ${pc.name} memutuskan hubungan.`; }
  const sp = partner(s);
  if (sp && chance(rng, 0.25 + months / 240)) { sp.role = "mantan"; extra += ` ${sp.name} mengajukan cerai.`; }
  parents(s).forEach((p) => (p.rel = clamp(p.rel - 15)));
  return log(s, `${intro} Vonis: ${fmtMonths(months)} penjara di ${lapas}.${extra} ${bump(s, { bahagia: -15, nama: -10 })}`, "big");
}

export const fmtMonths = (m) => (m >= 12 ? `${Math.floor(m / 12)} tahun${m % 12 ? ` ${m % 12} bulan` : ""}` : `${m} bulan`);

// ---------------- Prison life ----------------
export const PRISON_ACTIONS = [
  { id: "p_olahraga", label: "Olahraga di lapangan lapas", icon: "🏃", run: (s, rng) => { s.prison.behavior = clamp(s.prison.behavior + 2); return `Kamu rutin olahraga pagi bersama warga binaan. ${bump(s, { sehat: rint(rng, 2, 5), bahagia: 1 })}`; } },
  { id: "p_rohani", label: "Ikut pembinaan rohani", icon: "🙏", run: (s) => { s.prison.behavior = clamp(s.prison.behavior + 8); return `Kamu ikut pengajian/kebaktian dan konseling. ${bump(s, { bahagia: 3, nama: 1 })}`; } },
  { id: "p_kerja", label: "Pelatihan kerja di bengkel lapas", icon: "🛠️", run: (s, rng) => { s.prison.behavior = clamp(s.prison.behavior + 6); s.skills.seni = clamp((s.skills.seni ?? 0) + rint(rng, 3, 7)); flow(s, "Premi kerja lapas", rint(rng, 3, 10) * 100000); return `Kamu belajar mebel, menjahit, dan sablon. Ada premi kecil dari hasil karya. ${bump(s, { ilmu: 2 })}`; } },
  {
    id: "p_paket", label: "Ikut kejar Paket A/B/C", icon: "📘", when: (s) => ["none", "sd", "smp"].includes(s.edu.level),
    run: (s) => { const next = { none: "sd", sd: "smp", smp: "sma" }[s.edu.level]; s.edu.level = next; s.prison.behavior = clamp(s.prison.behavior + 6); return `Kamu lulus ujian kesetaraan dan kini setara ${next.toUpperCase()}. ${bump(s, { ilmu: 5, bahagia: 4 })}`; },
  },
  { id: "p_surat", label: "Menulis surat untuk keluarga", icon: "✉️", run: (s) => { people(s, "ayah", "ibu", "pasangan", "anak").forEach((p) => (p.rel = clamp(p.rel + 5))); return `Kamu menulis surat panjang meminta maaf. ${bump(s, { bahagia: 2 })}`; } },
  { id: "p_sipir", label: "Dekati sipir", icon: "👮", run: (s, rng) => { const g = people(s, "sipir")[0]; if (g) g.rel = clamp(g.rel + rint(rng, 5, 10)); s.prison.behavior = clamp(s.prison.behavior + 2); return `Kamu sopan dan membantu sipir ${g ? g.name : ""} membagikan makanan. Dia mulai bersikap lebih ramah. ${bump(s, { bahagia: 1 })}`; } },
  { id: "p_napi", label: "Berteman dengan napi lain", icon: "🤝", run: (s, rng) => { const n = people(s, "napi"); n.forEach((p) => (p.rel = clamp(p.rel + rint(rng, 4, 9)))); trait(s, "reputasiJalanan", 2); return `Kamu ngobrol dan main catur dengan teman satu sel. Di dalam, kawan berarti perlindungan. ${bump(s, { bahagia: 2 })}`; } },
  { id: "p_geng", label: "Gabung kelompok di dalam lapas", icon: "🛡️", when: (s) => !s.prison.gang, run: (s, rng) => { s.prison.gang = true; s.prison.behavior = clamp(s.prison.behavior - 8); trait(s, "reputasiJalanan", 6); return `Kamu masuk ke kelompok yang berkuasa di blok ini. Kamu aman dari gangguan, tapi catatan perilakumu tercoreng.`; } },
  { id: "p_rencana", label: "Susun rencana kabur", icon: "🗺️", run: (s, rng) => { s.prison.plan = (s.prison.plan ?? 0) + 1; if (chance(rng, 0.12)) { s.prison.behavior = clamp(s.prison.behavior - 20); s.prison.months += 6; s.prison.plan = 0; return `Rencanamu ketahuan saat penggeledahan sel. Hukuman ditambah 6 bulan. ${bump(s, { bahagia: -6 })}`; } return `Kamu diam-diam mempelajari jadwal penjagaan dan titik lemah tembok (persiapan ${s.prison.plan}/3). Peluang kabur makin besar.`; } },
  { id: "p_kelahi", label: "Berkelahi dengan napi lain", icon: "🥊", run: (s, rng) => { s.prison.behavior = clamp(s.prison.behavior - 15); s.prison.months += rint(rng, 0, 3); return `Kamu dijebloskan ke sel isolasi. Catatan perilakumu buruk. ${bump(s, { sehat: -8, bahagia: -4 })}`; } },
  {
    id: "p_banding", label: "Ajukan banding / PK", icon: "⚖️",
    run: (s, rng) => {
      const fee = 20e6;
      if (s.money < fee) return "Banding butuh pengacara (±Rp 20 jt). Uangmu tidak cukup.";
      flow(s, "Biaya banding", -fee);
      if (chance(rng, 0.3)) { const cut = Math.round(s.prison.months * 0.3); s.prison.months -= cut; return `Banding dikabulkan sebagian: hukuman dikurangi ${fmtMonths(cut)}.`; }
      return `Banding ditolak. Biaya ${fmt(fee)} melayang. ${bump(s, { bahagia: -4 })}`;
    },
  },
  {
    id: "p_kabur", label: "Mencoba kabur", icon: "🚪",
    run: (s, rng) => {
      if (chance(rng, 0.07 + (s.prison.plan ?? 0) * 0.08)) { s.prison = null; s.flags.buron = true; s.flags.escaped = true; return `Kamu berhasil kabur! Mulai sekarang kamu buronan dan bisa ditangkap kapan saja. ${bump(s, { bahagia: 2, nama: -15 })}`; }
      s.prison.months += rint(rng, 12, 24); s.prison.behavior = clamp(s.prison.behavior - 30);
      return `Kamu tertangkap saat memanjat tembok. Hukuman ditambah. ${bump(s, { sehat: -6, bahagia: -8 })}`;
    },
  },
];

/** One year passes in prison. Remisi on 17 August for good behaviour; parole after 2/3 of the sentence. */
export function prisonYear(s, rng) {
  const p = s.prison;
  if (!p) {
    if (s.flags.buron && chance(rng, 0.35)) {
      log(s, "Buronanmu berakhir: polisi menangkapmu di rumah saudara.", "bad");
      s.prison = { months: rint(rng, 24, 48), served: 0, crime: "kabur", label: "Melarikan diri dari lapas", lapas: "Lapas Nusakambangan", behavior: 20 };
      delete s.flags.buron;
    }
    return;
  }
  let served = 12;
  const remisi = p.behavior >= 60 ? rint(rng, 1, 6) : 0;
  p.served += served;
  p.months -= served + remisi;
  if (remisi) log(s, `Remisi 17 Agustus: masa hukumanmu dipotong ${remisi} bulan karena berkelakuan baik.`, "good");
  bump(s, { bahagia: -rint(rng, 2, 6), sehat: -rint(rng, 0, 3), penampilan: -1 });
  p.behavior = clamp(p.behavior + rint(rng, -5, 3));
  const total = p.served + Math.max(0, p.months);
  const parole = p.behavior >= 60 && p.served >= total * (2 / 3);
  if (!p.gang && chance(rng, 0.25)) { log(s, `Napi senior memalakmu dan mengambil kiriman makanan dari keluarga. ${bump(s, { sehat: -3, bahagia: -4 })}`, "bad"); }
  if (p.months <= 0 || parole) {
    s.prison = null;
    for (const x of s.people.filter((q) => q.role === "napi" && q.rel >= 65)) { x.role = "teman"; x.note = "teman dari lapas"; }
    s.people = s.people.filter((q) => !["napi", "sipir"].includes(q.role));
    log(s, `${parole && p.months > 0 ? "Kamu mendapat pembebasan bersyarat" : "Kamu bebas"} setelah ${fmtMonths(p.served)} di ${p.lapas}. Keluarga menjemput di gerbang. Catatan kriminal tetap tercatat di SKCK. ${bump(s, { bahagia: 12 })}`, "big");
  } else {
    log(s, `Tahun di ${p.lapas}. Sisa hukuman ${fmtMonths(Math.max(0, p.months))}.`);
    for (const v of people(s, "ayah", "ibu", "pasangan", "anak", "saudara")) {
      if (v.rel >= 55 && chance(rng, 0.5)) { log(s, `${v.name} datang membesuk membawa makanan rumah.`, "good"); bump(s, { bahagia: 3 }); break; }
    }
  }
}

// ---------------- Organised crime & police investigations ----------------
const GANGS = ["Kelompok Naga Hitam", "Geng Pelabuhan Utara", "Sindikat Kampung Baru", "Kelompok Serigala Malam", "Jaringan Timur Raya"];
export const GANG_RANKS = ["Anggota baru", "Anggota", "Tangan kanan", "Bos"];

export function gangOptions(s) {
  if (s.prison || s.age < 17) return { can: false, reason: s.prison ? "Sedang di lapas" : "Minimal usia 17" };
  if (!s.gang && (s.traits?.reputasiJalanan ?? 0) < 15) return { can: false, reason: "Reputasi jalanan minimal 15 (lakukan kejahatan atau balap liar dulu)" };
  return { can: true };
}

export function joinGang(s, rng = Math.random) {
  const o = gangOptions(s);
  if (!o.can) return { ok: false, msg: o.reason };
  if (s.gang) return { ok: false, msg: "Kamu sudah anggota." };
  s.gang = { name: pick(rng, GANGS), rank: 0, loyalty: 50 };
  s.heat = s.heat ?? 0;
  trait(s, "karma", -8);
  return { ok: true, msg: log(s, `Kamu dibaiat masuk ${s.gang.name}. Mulai sekarang kamu punya "keluarga" baru, dan musuh baru. ${bump(s, { nama: -5 })}`, "bad") };
}

export function gangAct(s, act, rng = Math.random) {
  const g = s.gang;
  if (!g) return { ok: false, msg: "Kamu bukan anggota organisasi mana pun." };
  if (s.prison) return { ok: false, msg: "Kamu di lapas." };
  s.heat = s.heat ?? 0;
  switch (act) {
    case "tugas": {
      const n = Math.round(rint(rng, 3, 20) * 1e6 * (1 + g.rank));
      s.heat = clamp(s.heat + rint(rng, 6, 14));
      g.loyalty = clamp(g.loyalty + 6);
      trait(s, "reputasiJalanan", 4); trait(s, "karma", -4);
      flow(s, "Hasil 'pekerjaan' organisasi", n);
      return { ok: true, msg: log(s, `Kamu menjalankan "tugas" dari atas: ${pick(rng, ["menagih utang ke pedagang pasar", "mengawal kiriman barang tengah malam", "menjaga lahan parkir liar", "mengintimidasi saingan"])}. Bagianmu ${fmt(n)}.`, "bad") };
    }
    case "setor": { const n = Math.round(Math.max(0, s.money) * 0.1); flow(s, "Setoran ke organisasi", -n); g.loyalty = clamp(g.loyalty + 12); return { ok: true, msg: log(s, `Kamu menyetor ${fmt(n)} ke kas organisasi. Pimpinan mulai percaya padamu.`) }; }
    case "naik": {
      if (g.rank >= GANG_RANKS.length - 1) return { ok: false, msg: "Kamu sudah jadi bos." };
      const need = [20, 40, 70][g.rank];
      if ((s.traits?.reputasiJalanan ?? 0) < need || g.loyalty < 60) return { ok: false, msg: `Butuh reputasi jalanan ${need} dan loyalitas 60.` };
      if (g.rank === 2 && chance(rng, 0.3)) { s.heat = clamp(s.heat + 25); return { ok: true, msg: log(s, `Perebutan kursi bos berakhir ricuh. Kamu terluka dan polisi mulai mengendus. ${bump(s, { sehat: -15 })}`, "bad") }; }
      g.rank += 1;
      return { ok: true, msg: log(s, `Kamu naik menjadi ${GANG_RANKS[g.rank].toLowerCase()} di ${g.name}.${g.rank === 3 ? " Sekarang semua setoran mengalir kepadamu." : ""}`, "big") };
    }
    case "keluar": {
      const hurt = chance(rng, 0.4);
      delete s.gang;
      trait(s, "karma", 5);
      return { ok: true, msg: log(s, `Kamu keluar dari organisasi.${hurt ? ` Mereka tidak terima: kamu dihadang dan dipukuli di gang gelap. ${bump(s, { sehat: -12 })}` : " Untungnya mereka membiarkanmu pergi."}`, hurt ? "bad" : "neutral") };
    }
    default: return { ok: false, msg: "?" };
  }
}

/** Yearly: a boss collects; the heat cools slowly; heavy heat brings a police investigation. */
export function underworldYear(s, rng) {
  if (s.gang && !s.prison) {
    if (s.gang.rank === 3) { const n = rint(rng, 100, 600) * 1e6; flow(s, "Setoran anak buah", n); s.heat = clamp((s.heat ?? 0) + 8); }
    else if (s.gang.loyalty < 30 && chance(rng, 0.3)) { log(s, `Organisasi meragukan kesetiaanmu. Kamu diberi "peringatan". ${bump(s, { sehat: -8 })}`, "bad"); }
  }
  s.heat = Math.max(0, (s.heat ?? 0) - 10);
  if ((s.heat ?? 0) >= 35 && !s.prison && !s.queue.some((q) => q.id === "penyelidikan") && chance(rng, 0.5)) {
    s.queue.push({ id: "penyelidikan", ctx: {}, text: "Polisi membuka penyelidikan. Beberapa kenalanmu sudah dipanggil untuk dimintai keterangan, dan namamu mulai disebut.", choices: INVESTIGATION.choices.map((c) => c.label) });
  }
}

export const INVESTIGATION = {
  id: "penyelidikan",
  choices: [
    { label: "Hilangkan barang bukti", run: (s, rng) => { if (chance(rng, 0.6)) { s.heat = 5; return log(s, "Barang bukti lenyap dan saksi tiba-tiba lupa. Penyelidikan buntu, untuk sekarang."); } s.heat = 60; return investigationCaught(s, rng, "Upayamu menghilangkan bukti malah ketahuan dan memperberat kasus."); } },
    { label: "Suap oknum (Rp 100 jt)", run: (s, rng) => { flow(s, "Suap", -100e6); trait(s, "karma", -6); if (chance(rng, 0.55)) { s.heat = 0; return log(s, "Kasusnya \"masuk angin\". Untuk sementara kamu aman."); } return investigationCaught(s, rng, "Oknum yang kamu suap ternyata sedang diawasi tim internal. Kamu ikut terseret."); } },
    { label: "Kabur ke luar kota", run: (s, rng) => { s.flags.buron = true; s.heat = 0; const from = s.place; s.place = pick(rng, ["Pontianak", "Kupang", "Ternate", "Sorong", "Bengkulu"]); return log(s, `Kamu kabur dari ${from} ke ${s.place} dan hidup dengan identitas baru. Kamu kini buronan. ${bump(s, { bahagia: -6 })}`, "bad"); } },
    { label: "Menyerahkan diri", run: (s, rng) => { s.heat = 0; trait(s, "karma", 6); return investigationCaught(s, rng, "Kamu datang sendiri ke kantor polisi dan mengakui perbuatanmu.", 0.5); } },
  ],
};

function investigationCaught(s, rng, intro, factor = 1) {
  const months = Math.round(rint(rng, 24, 84) * factor) + (s.gang ? 24 : 0);
  delete s.gang;
  return sentence(s, { id: "organisasi", label: "Terlibat kejahatan terorganisir", law: "Pasal 55 KUHP & pasal terkait", nama: -20 }, months, rng, intro);
}
