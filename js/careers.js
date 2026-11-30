// Career depth: the corporate ladder up to CEO, performance bonuses and awards, and special
// careers with their own progression (actor, musician, footballer, fighter, model, film director,
// astronaut). A special career sits in s.job like any job (so salary, tax and the yearly flow
// work unchanged) plus s.career for its own level, skill and achievements.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { RANKS } from "./data.js";
import { bump, log, stat, trait } from "./core.js";
import { careerBoost } from "./team.js";

const fmt = rupiah;

// ============================ Corporate ladder ============================
const DEPT = { staf: "administrasi", bank: "perbankan", hrd: "SDM", akuntan: "keuangan", programmer: "teknologi", data_analyst: "data", sales: "penjualan", humas: "komunikasi", admin_gudang: "logistik", teller: "layanan", cs_bank: "layanan", insinyur: "teknik", arsitek: "desain", wartawan: "redaksi" };
export const isCorporate = (jobId) => !!DEPT[jobId];
export const maxRank = (j) => (DEPT[j.id] ? 6 : RANKS.length - 1);
export function rankTitle(j, rank) {
  const d = DEPT[j.id];
  if (!d) return j.title + RANKS[rank];
  return [j.title, `${j.title} senior`, `Supervisor ${d}`, `Manajer ${d}`, `Senior manajer ${d}`, `Direktur ${d}`, "Direktur utama (CEO)"][rank];
}
/** Extra requirements for the top of the ladder. Returns a reason string, or "" when allowed. */
export function rankBlock(s, j, next) {
  if (!DEPT[j.id]) return "";
  const mba = (s.edu.certs ?? []).includes("mba") || ["s2", "s3"].includes(s.edu.level);
  if (next >= 5 && !mba) return "Kursi direktur biasanya butuh gelar MBA atau S2.";
  if (next >= 5 && s.job.years < 6) return "Belum cukup lama di perusahaan untuk jadi direktur.";
  if (next === 6 && (s.stats.karisma < 60 || (s.job.rep ?? 50) < 65)) return "Dewan komisaris belum yakin kamu bisa memimpin seluruh perusahaan.";
  return "";
}

/** Yearly: bonus for strong performance, sometimes an award, sometimes a conflict. */
export function careerYear(s, rng, flowFn) {
  const j = s.job;
  if (!j || j.informal || j.special) return;
  if (j.perf >= 75) {
    const bonus = Math.round(j.salary * (0.5 + (j.perf - 75) / 25) * (1 + j.rank * 0.25));
    flowFn(s, "Bonus kinerja", bonus);
    log(s, `Kinerjamu bagus, kantor membayar bonus tahunan ${fmt(bonus)}.`, "good");
  }
  if (j.perf >= 88 && (j.rep ?? 50) >= 60 && chance(rng, 0.3)) {
    stat(s, "awards");
    log(s, `Kamu terpilih sebagai karyawan teladan tahun ini. Fotomu dipajang di lobi kantor. ${bump(s, { nama: 4, bahagia: 5 })}`, "big");
  }
}

// ============================ Special careers ============================
/**
 * levels: [title, yearly income]. skill: talent that drives success. req: entry conditions.
 * acts: what you can do each year. Each act returns a message; some may level you up.
 */
export const CAREERS = {
  aktor: {
    label: "Aktor / aktris", icon: "🎬", skill: "akting", minAge: 12,
    levels: [["Figuran", 18e6], ["Pemeran pendukung sinetron", 120e6], ["Pemeran utama sinetron", 450e6], ["Aktor film layar lebar", 1.2e9], ["Bintang film papan atas", 4e9]],
    req: (s) => s.stats.penampilan >= 45 || s.stats.karisma >= 55 ? "" : "Butuh Penampilan 45 atau Karisma 55",
    acts: [
      { id: "kelas", label: "Kelas akting", icon: "🎭", cost: 2e6 },
      { id: "audisi", label: "Ikut audisi peran", icon: "🎟️" },
      { id: "syuting", label: "Syuting proyek tahun ini", icon: "🎥", once: true },
      { id: "talkshow", label: "Jadi bintang tamu talkshow", icon: "📺", minLevel: 2 },
    ],
  },
  musisi: {
    label: "Musisi / penyanyi", icon: "🎤", skill: "musik", minAge: 13,
    levels: [["Musisi kafe", 30e6], ["Penyanyi indie", 120e6], ["Artis label rekaman", 600e6], ["Bintang musik nasional", 2.5e9], ["Legenda musik", 6e9]],
    req: (s) => ((s.skills?.musik ?? 0) >= 30 ? "" : "Butuh keahlian Musik 30"),
    acts: [
      { id: "latihan", label: "Latihan vokal & alat musik", icon: "🎶" },
      { id: "single", label: "Rekam & rilis single", icon: "💿", cost: 8e6 },
      { id: "album", label: "Rilis album", icon: "📀", minLevel: 2, once: true, cost: 40e6 },
      { id: "tur", label: "Tur konser", icon: "🎪", minLevel: 2, once: true },
      { id: "label", label: "Kirim demo ke label besar", icon: "✉️", maxLevel: 2 },
    ],
  },
  atlet: {
    label: "Pesepak bola profesional", icon: "⚽", skill: "bola", minAge: 15, maxAge: 36,
    levels: [["Pemain akademi klub", 24e6], ["Pemain Liga 2", 180e6], ["Pemain Liga 1", 900e6], ["Pemain timnas", 2.4e9], ["Legenda timnas", 5e9]],
    req: (s) => ((s.skills?.bola ?? 0) >= 40 && s.stats.sehat >= 60 ? "" : "Butuh Sepak bola 40 dan Sehat 60"),
    acts: [
      { id: "latihan", label: "Latihan keras", icon: "🏃" },
      { id: "musim", label: "Main semusim penuh", icon: "🏟️", once: true },
      { id: "trial", label: "Ikut trial klub yang lebih besar", icon: "📋" },
      { id: "abroad", label: "Pindah ke klub luar negeri", icon: "✈️", minLevel: 3, once: true },
    ],
  },
  petarung: {
    label: "Petarung MMA", icon: "🥊", skill: "beladiri", minAge: 17, maxAge: 40,
    levels: [["Petarung amatir", 12e6], ["Petarung semi-pro", 60e6], ["Petarung MMA profesional", 300e6], ["Juara nasional", 1e9], ["Juara Asia", 3e9]],
    req: (s) => (s.stats.sehat >= 65 ? "" : "Butuh Sehat 65"),
    acts: [
      { id: "latihan", label: "Latihan di sasana", icon: "🥋" },
      { id: "laga", label: "Bertanding resmi", icon: "🏆" },
      { id: "ilegal", label: "Tarung bebas ilegal (uang cepat)", icon: "💸" },
    ],
  },
  model: {
    label: "Model", icon: "📸", skill: null, minAge: 15, maxAge: 40,
    levels: [["Model katalog online", 20e6], ["Model runway lokal", 90e6], ["Brand ambassador", 400e6], ["Supermodel nasional", 1.5e9], ["Model internasional", 4e9]],
    req: (s) => (s.stats.penampilan >= 70 ? "" : "Butuh Penampilan 70"),
    acts: [
      { id: "catwalk", label: "Latihan catwalk & pose", icon: "🚶" },
      { id: "casting", label: "Ikut casting", icon: "🎟️" },
      { id: "pemotretan", label: "Pemotretan musim ini", icon: "📷", once: true },
      { id: "fashionweek", label: "Tampil di pekan mode", icon: "👗", minLevel: 2, once: true },
    ],
  },
  sutradara: {
    label: "Sutradara film", icon: "🎞️", skill: "seni", minAge: 18,
    levels: [["Pembuat film pendek", 10e6], ["Sutradara FTV", 150e6], ["Sutradara film", 500e6], ["Sutradara laris", 1.5e9], ["Sutradara legendaris", 3e9]],
    req: (s) => ((s.skills?.seni ?? 0) >= 35 ? "" : "Butuh keahlian Seni 35"),
    acts: [
      { id: "pendek", label: "Bikin film pendek", icon: "🎬", cost: 20e6 },
      { id: "festival", label: "Kirim ke festival film", icon: "🏅" },
      { id: "produksi", label: "Produksi film layar lebar", icon: "🎥", minLevel: 1, once: true },
    ],
  },
  astronot: {
    label: "Astronot", icon: "🚀", skill: null, minAge: 25, maxAge: 50,
    levels: [["Kandidat astronot", 180e6], ["Astronot dalam pelatihan", 360e6], ["Astronot", 700e6], ["Astronot veteran", 1e9]],
    req: (s) => (["s1", "s2", "s3"].includes(s.edu.level) && s.stats.ilmu >= 85 && s.stats.sehat >= 80 && /pilot|peneliti|TNI|programmer|insinyur|dokter/i.test(s.job?.title ?? s.flags.lastJob ?? "") ? "" : "Butuh S1, Ilmu 85, Sehat 80, dan pengalaman sebagai pilot, peneliti, perwira TNI, insinyur, atau dokter"),
    acts: [
      { id: "simulasi", label: "Latihan fisik & simulator", icon: "🛰️" },
      { id: "seleksi", label: "Ikut seleksi misi", icon: "📋" },
      { id: "misi", label: "Berangkat misi luar angkasa", icon: "🚀", minLevel: 2, once: true },
    ],
  },
};

export function careerList(s) {
  return Object.entries(CAREERS).map(([id, c]) => {
    const reason = s.age < c.minAge ? `Min. usia ${c.minAge}` : c.maxAge && s.age > c.maxAge ? `Maks. usia ${c.maxAge}` : s.prison ? "Sedang di lapas" : c.req(s);
    return { id, ...c, ok: !reason, reason, current: s.career?.id === id };
  });
}

function setLevel(s, lvl) {
  const c = CAREERS[s.career.id];
  s.career.level = Math.max(0, Math.min(c.levels.length - 1, lvl));
  const [title, pay] = c.levels[s.career.level];
  s.job.title = title;
  s.job.salary = Math.round(pay / 12);
}

export function startCareer(s, id) {
  const c = careerList(s).find((x) => x.id === id);
  if (!c) return { ok: false, msg: "Tidak dikenal." };
  if (!c.ok) return { ok: false, msg: c.reason };
  if (s.politics?.office) return { ok: false, msg: "Kamu sedang menjabat. Mundur dulu dari jabatanmu." };
  if (s.job) log(s, `Kamu meninggalkan pekerjaan sebagai ${s.job.title}.`);
  s.job = { id: `karier_${id}`, title: c.levels[0][0], salary: Math.round(c.levels[0][1] / 12), years: 0, perf: 55, rank: 0, special: id, informal: true };
  s.career = { id, level: 0, xp: 0, record: { win: 0, loss: 0 } };
  stat(s, "jobs");
  return { ok: true, msg: log(s, `Kamu memulai karier sebagai ${c.label.toLowerCase()}: ${c.levels[0][0]}. Jalannya panjang, tapi ini mimpimu. ${bump(s, { bahagia: 6 })}`, "big") };
}

const skillOf = (s, c) => (c.skill ? s.skills?.[c.skill] ?? 0 : Math.round((s.stats.penampilan + s.stats.karisma) / 2));
const fame = (s, d) => trait(s, "ketenaran", d, true);

/** Tries to move up one level. */
function tryLevelUp(s, rng, c, bonus = 0) {
  const lvl = s.career.level;
  if (lvl >= c.levels.length - 1) return "Kamu sudah di puncak.";
  const p = 0.15 + (skillOf(s, c) - 40 - lvl * 12) / 100 + (s.stats.karisma - 50) / 300 + (s.traits?.ketenaran ?? 0) / 400 + bonus + careerBoost(s).level;
  if (chance(rng, clamp(p, 0.03, 0.9) * 100 / 100)) {
    setLevel(s, lvl + 1);
    return `Berhasil! Sekarang kamu ${s.job.title}, penghasilan sekitar ${fmt(c.levels[s.career.level][1])}/tahun. ${[fame(s, 6 + lvl * 4), bump(s, { bahagia: 6, nama: 3 })].filter(Boolean).join(", ")}`;
  }
  return `Belum berhasil kali ini. ${bump(s, { bahagia: -3 })}`;
}

export function careerAct(s, actId, rng = Math.random) {
  const id = s.career?.id;
  const c = CAREERS[id];
  if (!c || s.job?.special !== id) return { ok: false, msg: "Kamu tidak sedang menjalani karier ini." };
  const a = c.acts.find((x) => x.id === actId);
  if (!a) return { ok: false, msg: "Tidak dikenal." };
  const lvl = s.career.level;
  if (a.minLevel && lvl < a.minLevel) return { ok: false, msg: "Belum cukup tinggi kariermu." };
  if (a.maxLevel != null && lvl > a.maxLevel) return { ok: false, msg: "Sudah tidak perlu lagi." };
  const key = `karier:${actId}`;
  s.used ??= {};
  if (a.once && s.used[key]) return { ok: false, msg: "Sudah tahun ini." };
  if (a.cost && s.money < a.cost) return { ok: false, msg: `Butuh ${fmt(a.cost)}.` };
  if (a.cost) s.money -= a.cost;
  const n = (s.used[key] = (s.used[key] ?? 0) + 1);
  const k = n <= 2 ? 1 : n <= 4 ? 0.5 : 0.2;
  const train = (key2, lo, hi) => { if (!key2) return ""; s.skills ??= {}; const b = s.skills[key2] ?? 0; s.skills[key2] = clamp(b + Math.max(1, Math.round(rint(rng, lo, hi) * k * (1 - b / 130)))); return `+${s.skills[key2] - b} ${{ akting: "Akting", musik: "Musik", bola: "Sepak bola", beladiri: "Bela diri", seni: "Seni" }[key2] ?? key2}`; };
  const gig = (base) => { const v = Math.round(base * (0.6 + rng() * 0.8) * careerBoost(s).income); s.money += v; s.ledgerNow ??= {}; s.ledgerNow["Honor karier"] = (s.ledgerNow["Honor karier"] ?? 0) + v; stat(s, "earned", v); return v; };
  const yearly = c.levels[lvl][1];
  let msg = "";
  switch (`${id}:${actId}`) {
    // ---- acting
    case "aktor:kelas": msg = `Kamu ikut kelas akting: improvisasi, olah vokal, dan menangis sungguhan di depan kamera. ${train("akting", 4, 9)}`; break;
    case "aktor:audisi": msg = `Kamu ikut audisi untuk peran ${pick(rng, ["anak kos yang jenaka", "hantu penunggu rumah tua", "dokter muda", "anak orang kaya yang sombong", "pahlawan daerah"])}. ${tryLevelUp(s, rng, c)}`; break;
    case "aktor:syuting": {
      const v = gig(yearly * 0.3);
      msg = `Kamu syuting ${lvl >= 3 ? "film layar lebar" : lvl >= 1 ? "sinetron striping" : "iklan dan FTV"} dan dibayar ${fmt(v)}. ${fame(s, 2 + lvl * 2)}`;
      if (lvl >= 3) { stat(s, "films"); if (chance(rng, 0.2 + skillOf(s, c) / 300)) { stat(s, "awards"); msg += ` Filmmu laris dan kamu menang penghargaan Pemeran Terbaik di Festival Film Nusantara! ${bump(s, { nama: 6, bahagia: 8 })}`; } }
      break;
    }
    case "aktor:talkshow": msg = `Kamu jadi bintang tamu talkshow dan cerita soal perjalanan kariermu. ${[fame(s, 4), bump(s, { karisma: 1 })].filter(Boolean).join(", ")}`; s.social && (s.social.followers += rint(rng, 2000, 20000)); break;
    // ---- music
    case "musisi:latihan": msg = `Kamu latihan berjam-jam di studio. ${train("musik", 3, 8)}`; break;
    case "musisi:single": { const hit = chance(rng, 0.1 + skillOf(s, c) / 250 + lvl * 0.05); if (hit) { const v = gig(yearly * 0.4); s.social && (s.social.followers += rint(rng, 5000, 80000)); msg = `Singlemu viral di aplikasi musik dan jadi lagu latar ribuan video! Royaltinya ${fmt(v)}. ${fame(s, 8)}`; if (lvl < 2) msg += ` ${tryLevelUp(s, rng, c, 0.3)}`; } else msg = `Singlemu dirilis, didengar teman-teman dan beberapa ribu orang. Belum meledak.`; break; }
    case "musisi:album": { stat(s, "albums"); const v = gig(yearly * 0.5); msg = `Kamu merilis album penuh berisi 10 lagu. Penjualan dan royalti: ${fmt(v)}. ${fame(s, 6)}`; if (chance(rng, 0.15 + lvl * 0.05)) { stat(s, "awards"); msg += ` Albummu menang penghargaan Album Terbaik di Anugerah Musik Nusantara! ${bump(s, { nama: 6 })}`; } break; }
    case "musisi:tur": { const v = gig(yearly * 0.6); msg = `Tur ${rint(rng, 8, 25)} kota, dari ${pick(rng, ["Medan", "Palembang", "Bandung"])} sampai ${pick(rng, ["Makassar", "Manado", "Jayapura"])}. Pendapatan tur ${fmt(v)}. ${[fame(s, 5), bump(s, { sehat: -3, bahagia: 4 })].filter(Boolean).join(", ")}`; break; }
    case "musisi:label": msg = `Kamu mengirim demo ke label rekaman besar. ${tryLevelUp(s, rng, c, -0.05)}`; if (s.career.level >= 2) msg += " Kamu menandatangani kontrak rekaman!"; break;
    // ---- football
    case "atlet:latihan": msg = `Latihan fisik dan taktik setiap hari. ${[train("bola", 3, 7), bump(s, { sehat: 2 })].join(", ")}`; break;
    case "atlet:musim": {
      if (chance(rng, 0.12)) { msg = `Kamu cedera ligamen di pertengahan musim dan harus absen berbulan-bulan. ${bump(s, { sehat: -15, bahagia: -8 })}`; break; }
      const goals = rint(rng, 0, Math.round(skillOf(s, c) / 6));
      const v = gig(yearly * 0.2);
      msg = `Kamu main semusim penuh dan mencetak ${goals} gol. Bonus pertandingan ${fmt(v)}. ${fame(s, 2 + Math.round(goals / 3))}`;
      if (goals >= 12) msg += ` Kamu jadi top skor liga! ${tryLevelUp(s, rng, c, 0.25)}`;
      break;
    }
    case "atlet:trial": msg = `Kamu ikut trial di klub yang lebih besar. ${tryLevelUp(s, rng, c)}`; break;
    case "atlet:abroad": { const ok = chance(rng, 0.3 + skillOf(s, c) / 300); if (ok) { s.flags.countries = [...new Set([...(s.flags.countries ?? []), pick(rng, ["Jepang", "Belgia", "Thailand", "Korea Selatan"])])]; s.job.salary = Math.round(s.job.salary * 1.5); msg = `Kamu dikontrak klub luar negeri. Gajimu naik 50%. ${fame(s, 10)}`; } else msg = "Tidak ada klub luar negeri yang tertarik musim ini."; break; }
    // ---- fighting
    case "petarung:latihan": msg = `Sparring, angkat beban, dan grappling di sasana. ${[train("beladiri", 4, 8), bump(s, { sehat: 2 })].join(", ")}`; break;
    case "petarung:laga": {
      const win = chance(rng, 0.3 + (skillOf(s, c) - lvl * 12) / 120 + (s.stats.sehat - 60) / 300);
      if (win) { s.career.record.win++; const v = gig(yearly * 0.15); msg = `Kamu menang ${pick(rng, ["KO di ronde kedua", "angka mutlak", "submission"])}! Hadiah ${fmt(v)}. Rekor ${s.career.record.win}-${s.career.record.loss}. ${fame(s, 3)}`; if (s.career.record.win % 3 === 0) msg += ` ${tryLevelUp(s, rng, c, 0.3)}`; }
      else { s.career.record.loss++; msg = `Kamu kalah. Pelipis sobek dan harus dijahit. Rekor ${s.career.record.win}-${s.career.record.loss}. ${bump(s, { sehat: -6, bahagia: -4 })}`; }
      break;
    }
    case "petarung:ilegal": {
      trait(s, "reputasiJalanan", 4);
      if (chance(rng, 0.15)) { s.flags.record = true; s.records = [...(s.records ?? []), { crime: "tarung ilegal", age: s.age }]; msg = `Tempat tarung digerebek polisi. Kamu kena wajib lapor dan namamu tercatat. ${bump(s, { nama: -6 })}`; break; }
      const v = gig(rint(rng, 3, 20) * 1e6);
      msg = `Di gudang tua penuh penonton yang bertaruh, kamu bertarung tanpa sarung tangan dan pulang membawa ${fmt(v)}. ${bump(s, { sehat: -rint(rng, 3, 10) })}`;
      break;
    }
    // ---- modelling
    case "model:catwalk": msg = `Kamu latihan catwalk dan pose. ${bump(s, { penampilan: Math.round(2 * k) || 1, karisma: 1 })}`; break;
    case "model:casting": msg = `Kamu ikut casting untuk ${pick(rng, ["brand fesyen lokal", "iklan skincare", "majalah gaya hidup", "kampanye sepatu"])}. ${tryLevelUp(s, rng, c)}`; break;
    case "model:pemotretan": { const v = gig(yearly * 0.3); msg = `Pemotretan seharian untuk katalog dan kampanye. Honormu ${fmt(v)}. ${fame(s, 2 + lvl)}`; break; }
    case "model:fashionweek": { const v = gig(yearly * 0.2); msg = `Kamu tampil di pekan mode ${lvl >= 4 ? "Paris" : "Jakarta"}. Fotomu ada di mana-mana. Honor ${fmt(v)}. ${fame(s, 6)}`; if (lvl >= 4) s.flags.countries = [...new Set([...(s.flags.countries ?? []), "Prancis"])]; break; }
    // ---- directing
    case "sutradara:pendek": msg = `Kamu menyutradarai film pendek bersama teman-teman. ${train("seni", 3, 6)}`; s.career.shorts = (s.career.shorts ?? 0) + 1; break;
    case "sutradara:festival": { const win = chance(rng, 0.1 + (s.career.shorts ?? 0) * 0.05 + skillOf(s, c) / 300); msg = win ? `Filmmu menang di festival film! Produser mulai menghubungimu. ${tryLevelUp(s, rng, c, 0.4)}` : "Filmmu tidak lolos seleksi festival tahun ini."; if (win) stat(s, "awards"); break; }
    case "sutradara:produksi": {
      const budget = [3e9, 8e9, 20e9][Math.min(2, Math.floor(lvl / 2))];
      const quality = skillOf(s, c) + rint(rng, -25, 25) + lvl * 5;
      const ratio = quality >= 80 ? rng() * 3 + 1.5 : quality >= 55 ? rng() * 1.2 + 0.6 : rng() * 0.6 + 0.1;
      const profit = Math.round(budget * (ratio - 1) * 0.3);
      stat(s, "films");
      if (ratio >= 2) { stat(s, "hitFilms"); s.money += profit; stat(s, "earned", profit); msg = `Filmmu ditonton ${(ratio * 1.2).toFixed(1).replace(".", ",")} juta orang! Bagian keuntunganmu ${fmt(profit)}. ${[fame(s, 10), tryLevelUp(s, rng, c, 0.3)].filter(Boolean).join(" ")}`; }
      else if (ratio >= 1) { s.money += Math.max(0, profit); msg = `Filmmu balik modal dengan ${(ratio * 1.2).toFixed(1).replace(".", ",")} juta penonton. ${fame(s, 3)}`; }
      else { msg = `Filmmu sepi penonton dan dikritik habis-habisan. Produser rugi besar, namamu ikut tercoreng. ${bump(s, { nama: -4, bahagia: -8 })}`; if (lvl > 0 && chance(rng, 0.4)) setLevel(s, lvl - 1); }
      break;
    }
    // ---- astronaut
    case "astronot:simulasi": msg = `Latihan di centrifuge, kolam gravitasi nol, dan simulator. ${bump(s, { sehat: 2, ilmu: 2 })}`; s.career.xp += 1; break;
    case "astronot:seleksi": msg = `Kamu mengikuti seleksi misi bersama kandidat dari banyak negara. ${tryLevelUp(s, rng, c, s.career.xp * 0.05)}`; break;
    case "astronot:misi": {
      if (chance(rng, 0.02)) { msg = "Peluncuran ditunda karena masalah teknis. Misi dibatalkan tahun ini."; break; }
      s.flags.space = true; stat(s, "awards");
      msg = `Roket meluncur. Untuk pertama kalinya kamu melihat Nusantara dari orbit: pulau-pulau seperti untaian zamrud. Seluruh negeri bangga. ${[fame(s, 25), bump(s, { bahagia: 15, nama: 10 })].filter(Boolean).join(", ")}`;
      if (s.career.level < 3) setLevel(s, s.career.level + 1);
      break;
    }
    default: return { ok: false, msg: "Tidak dikenal." };
  }
  log(s, msg, "neutral");
  return { ok: true, msg };
}

/** Yearly: special careers age out, fade without effort, or end with an injury. */
export function specialYear(s, rng) {
  const id = s.job?.special;
  if (!id || !CAREERS[id] || !s.career) return;
  const c = CAREERS[id];
  const active = c.acts.some((a) => (s.used?.[`karier:${a.id}`] ?? 0) > 0);
  if (!active && s.career.level > 0 && chance(rng, 0.5)) { setLevel(s, s.career.level - 1); log(s, `Kamu kurang aktif tahun ini. Tawaran berkurang, dan sekarang kamu ${s.job.title}.`, "bad"); }
  if (c.maxAge && s.age > c.maxAge) { log(s, `Di usia ${s.age}, kamu pensiun dari karier ${c.label.toLowerCase()}.`, "big"); s.flags.lastJob = s.job.title; s.job = null; delete s.career; }
}
