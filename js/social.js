// School and workplace social life: classmates and teachers, extracurricular clubs, popularity,
// office reputation, and the network these leave behind. Relationships carry forward: a teacher's
// recommendation and club achievements help university admission and scholarships, alumni and
// ex-colleagues refer you to jobs ("orang dalam"), and a wide network helps elections and businesses.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { loveGender, addPerson, bump, log, people, uniqueName } from "./core.js";
import { makeName } from "./data.js";

const fmt = rupiah;
const STAGE_LABEL = { sd: "SD", smp: "SMP", sma: "SMA", kuliah: "kampus", s2: "kampus S2" };
export const stageLabel = (st) => STAGE_LABEL[st] ?? st;

// ============================ Clubs ============================
/** tags link a club to the jobs it helps you get later. */
export const CLUBS = [
  { id: "pramuka", label: "Pramuka", icon: "⚜️", stages: ["sd", "smp", "sma"], per: { sehat: 2, karisma: 1 }, tags: ["disiplin"], contest: "Jambore / lomba tingkat penggalang" },
  { id: "menari", label: "Tari daerah", icon: "💃", stages: ["sd", "smp", "sma"], per: { penampilan: 1, bahagia: 2 }, skill: "seni", tags: ["seni"], contest: "festival tari pelajar" },
  { id: "sepakbola", label: "Sepak bola / futsal", icon: "⚽", stages: ["sd", "smp", "sma", "kuliah"], per: { sehat: 3, bahagia: 1 }, skill: "bola", tags: ["olahraga"], contest: "turnamen antarsekolah" },
  { id: "drumband", label: "Drumband / marching band", icon: "🥁", stages: ["sd", "smp"], per: { bahagia: 2 }, skill: "musik", tags: ["seni", "disiplin"], contest: "lomba drumband 17 Agustus" },
  { id: "osis", label: "OSIS", icon: "🎤", stages: ["smp", "sma"], per: { karisma: 2, bahagia: -1 }, tags: ["pemimpin"], contest: "LDKS & program kerja sekolah", pop: 4 },
  { id: "paskibra", label: "Paskibra", icon: "🇮🇩", stages: ["smp", "sma"], per: { sehat: 2, karisma: 1 }, tags: ["disiplin"], contest: "seleksi Paskibraka kabupaten", pop: 3 },
  { id: "basket", label: "Basket", icon: "🏀", stages: ["smp", "sma", "kuliah"], per: { sehat: 3, penampilan: 1 }, tags: ["olahraga"], contest: "DBL / liga basket pelajar", pop: 3 },
  { id: "voli", label: "Bola voli", icon: "🏐", stages: ["smp", "sma"], per: { sehat: 3 }, tags: ["olahraga"], contest: "O2SN cabang voli" },
  { id: "band", label: "Band / paduan suara", icon: "🎸", stages: ["smp", "sma", "kuliah"], per: { bahagia: 3 }, skill: "musik", tags: ["seni"], contest: "festival band pelajar", pop: 3 },
  { id: "pmr", label: "PMR (Palang Merah Remaja)", icon: "⛑️", stages: ["smp", "sma"], per: { ilmu: 1, nama: 1 }, tags: ["kesehatan"], contest: "lomba pertolongan pertama" },
  { id: "kir", label: "KIR (Karya Ilmiah Remaja)", icon: "🔬", stages: ["smp", "sma"], per: { ilmu: 3 }, tags: ["sains"], contest: "olimpiade sains / lomba karya tulis" },
  { id: "english", label: "English club & debat", icon: "🗣️", stages: ["smp", "sma", "kuliah"], per: { ilmu: 2, karisma: 1 }, tags: ["bahasa"], contest: "lomba debat bahasa Inggris" },
  { id: "robotik", label: "Robotik & coding", icon: "🤖", stages: ["smp", "sma", "kuliah"], per: { ilmu: 2 }, skill: "kode", tags: ["teknologi"], contest: "kompetisi robotik nasional" },
  { id: "jurnalistik", label: "Jurnalistik & mading", icon: "📰", stages: ["smp", "sma", "kuliah"], per: { ilmu: 1, karisma: 1 }, tags: ["media"], contest: "lomba jurnalistik pelajar" },
  { id: "teater", label: "Teater", icon: "🎭", stages: ["smp", "sma", "kuliah"], per: { karisma: 2, bahagia: 1 }, skill: "akting", tags: ["seni", "media"], contest: "festival teater", pop: 2 },
  { id: "silat", label: "Pencak silat", icon: "🥋", stages: ["sd", "smp", "sma"], per: { sehat: 3 }, skill: "beladiri", tags: ["olahraga", "disiplin"], contest: "kejuaraan silat pelajar" },
  { id: "pecinta_alam", label: "Pecinta alam", icon: "🏔️", stages: ["sma", "kuliah"], per: { sehat: 3, bahagia: 1 }, tags: ["alam"], contest: "ekspedisi pendakian" },
  { id: "bem", label: "BEM / himpunan mahasiswa", icon: "🏛️", stages: ["kuliah"], per: { karisma: 2, nama: 1, bahagia: -1 }, tags: ["pemimpin"], contest: "program kerja & aksi kampus", pop: 4 },
  { id: "kewirausahaan", label: "Klub kewirausahaan", icon: "💼", stages: ["kuliah"], per: { ilmu: 1, karisma: 1 }, tags: ["bisnis"], contest: "kompetisi rencana bisnis" },
  { id: "relawan", label: "Komunitas relawan", icon: "🤝", stages: ["sma", "kuliah"], per: { nama: 2, bahagia: 1 }, tags: ["sosial"], contest: "program pengabdian masyarakat" },
];
export const CLUB = Object.fromEntries(CLUBS.map((c) => [c.id, c]));

/** Which jobs each club tag helps with. */
const TAG_JOBS = {
  pemimpin: ["asn", "dprd", "hrd", "pengacara", "jaksa", "staf", "sales", "bank", "presenter", "dosen"],
  disiplin: ["tni", "polisi", "pramugari", "asn", "satpam", "pilot"],
  olahraga: ["atlet", "tni", "polisi"],
  sains: ["dokter", "peneliti", "dosen", "apoteker", "data_analyst", "arsitek"],
  teknologi: ["programmer", "data_analyst", "desainer"],
  seni: ["penyanyi", "desainer", "pembatik", "mua", "fotografer", "model", "presenter"],
  media: ["wartawan", "humas", "presenter", "kreator"],
  kesehatan: ["perawat", "dokter", "bidan", "apoteker"],
  bahasa: ["pramugari", "cs_bank", "humas", "pengacara", "dosen", "tki"],
  bisnis: ["sales", "bank", "akuntan", "teller"],
  alam: ["penyuluh"],
  sosial: ["psikolog", "humas", "asn_guru", "honorer"],
};

export function ensureSchool(s) {
  s.school ??= { stage: null, pop: 30, fame: 0, clubs: {}, history: [], achievements: [], recs: 0, ketuaKelas: false };
  return s.school;
}

export const popLabel = (n) => (n >= 85 ? "Idola sekolah" : n >= 65 ? "Populer" : n >= 45 ? "Cukup dikenal" : n >= 25 ? "Biasa aja" : "Kurang dikenal");
const changePop = (s, d) => { const sc = ensureSchool(s); sc.pop = clamp(sc.pop + d); sc.fame = Math.max(sc.fame, sc.pop); return d ? `${d > 0 ? "+" : ""}${d} Popularitas` : ""; };

// ============================ Classmates & teachers ============================
const TEACHER = { sd: "Wali kelas SD", smp: "Wali kelas SMP", sma: "Wali kelas SMA", kuliah: "Dosen pembimbing", s2: "Dosen pembimbing" };

function enroll(s, rng, stage) {
  const sc = ensureSchool(s);
  sc.stage = stage;
  sc.ketuaKelas = false;
  sc.pop = clamp(Math.round(sc.pop * 0.35 + 15 + (s.stats.karisma - 50) / 3 + (s.stats.penampilan - 50) / 5));
  if (!["sd", "smp", "sma", "kuliah"].includes(stage)) return;
  const g = rng() < 0.5 ? "L" : "P";
  addPerson(s, rng, { role: "guru", gender: g, age: rint(rng, 30, 55), rel: 50, name: uniqueName(s, () => makeName(rng, s.ethnic, g)), extra: { stage, job: TEACHER[stage] } });
  const n = stage === "kuliah" ? 4 : 4;
  for (let i = 0; i < n; i++) addPerson(s, rng, { role: "sekelas", age: s.age + rint(rng, -1, 1), rel: rint(rng, 40, 62), ethnic: stage === "kuliah" && rng() < 0.4 ? pick(rng, ["jawa", "sunda", "batak", "minang", "bugis", "bali", "betawi", "tionghoa"]) : s.ethnic, extra: { stage } });
  const where = stage === "kuliah" ? "kampus" : `kelas barumu di ${stageLabel(stage)}`;
  log(s, `Di ${where} kamu kenal ${people(s, "sekelas").filter((p) => p.stage === stage).map((p) => p.name.split(" ")[0]).join(", ")}. ${TEACHER[stage]}mu ${people(s, "guru").find((p) => p.stage === stage)?.name}.`);
}

function graduate(s, stage) {
  const sc = ensureSchool(s);
  const mates = s.people.filter((p) => p.role === "sekelas" && p.stage === stage && !p.alumni);
  let kept = 0;
  for (const p of mates) {
    if (p.rel >= 55) { p.alumni = true; kept++; } else p.gone = true;
  }
  for (const g of s.people.filter((p) => p.role === "guru" && p.stage === stage && !p.alumni)) {
    if (g.rel >= 75) g.alumni = true; else g.gone = true;
  }
  s.people = s.people.filter((p) => !p.gone);
  const jabatan = Object.entries(sc.clubs).filter(([, c]) => c.pos !== "anggota").map(([id, c]) => `${c.pos} ${CLUB[id]?.label ?? id}`);
  sc.history.push({ stage, pop: sc.pop, jabatan });
  sc.clubs = {};
  if (stage !== "s2") log(s, `Kamu lulus dari ${stageLabel(stage)} dikenal sebagai "${popLabel(sc.pop).toLowerCase()}"${jabatan.length ? `, pernah jadi ${jabatan.join(" dan ")}` : ""}. ${kept ? `${kept} teman sekelas tetap akrab setelah lulus.` : "Tidak ada teman sekelas yang benar-benar dekat."}`);
}

/** Keeps classmates/teachers in step with the current school stage. Call after any change to s.edu.current. */
export function syncSchool(s, rng = Math.random) {
  const sc = ensureSchool(s);
  const now = s.edu.current?.stage ?? null;
  if (now === sc.stage) return;
  if (sc.stage) graduate(s, sc.stage);
  sc.stage = now;
  if (now) enroll(s, rng, now);
}

/** Yearly school life: popularity drifts, unattended clubs fade, social standing has effects. */
export function schoolYear(s, rng) {
  const sc = ensureSchool(s);
  if (!s.edu.current) return;
  for (const [id, c] of Object.entries(sc.clubs)) {
    if (!(s.used?.[`klub:${id}`] > 0) && !c.fresh) { c.lvl = Math.max(0, c.lvl - 8); if (c.pos !== "anggota" && chance(rng, 0.5)) { log(s, `Kamu jarang datang ke ${CLUB[id].label}, jabatan ${c.pos}-mu diganti orang lain.`); c.pos = "anggota"; } }
    delete c.fresh;
    c.years = (c.years ?? 0) + 1;
  }
  const drift = Math.round((s.stats.karisma - 55) / 15 + (s.stats.penampilan - 55) / 25);
  sc.pop = clamp(sc.pop + drift - (Object.keys(sc.clubs).length ? 0 : 2));
  if (sc.pop >= 70) bump(s, { bahagia: 2 });
  if (sc.pop < 20 && chance(rng, 0.5)) log(s, `Di sekolah kamu sering merasa sendirian. ${bump(s, { bahagia: -2 })}`);
  if (sc.pop >= 65 && s.age >= 13 && chance(rng, 0.3) && !people(s, "pacar", "pasangan", "gebetan").length) {
    const p = addPerson(s, rng, { role: "gebetan", gender: loveGender(s, rng), age: s.age + rint(rng, -1, 1), rel: 55 });
    log(s, `Karena kamu cukup populer, ${p.name} dari kelas sebelah terang-terangan mencari perhatianmu.`, "good");
  }
}

// ============================ Club actions ============================
export function clubList(s) {
  const sc = ensureSchool(s);
  const st = s.edu.current?.stage;
  return CLUBS.filter((c) => st && c.stages.includes(st)).map((c) => ({ ...c, mine: sc.clubs[c.id] ?? null }));
}

export function joinClub(s, id) {
  const sc = ensureSchool(s);
  const c = clubList(s).find((x) => x.id === id);
  if (!c) return { ok: false, msg: "Ekskul ini tidak ada di sekolahmu." };
  if (Object.keys(sc.clubs).length >= 2) return { ok: false, msg: "Maksimal ikut 2 ekskul supaya nilai tidak keteteran. Keluar dari salah satu dulu." };
  sc.clubs[id] = { lvl: 5, pos: "anggota", years: 0, fresh: true };
  return { ok: true, msg: log(s, `Kamu mendaftar ekskul ${c.label}. ${s.edu.current.stage === "kuliah" ? "Ada masa orientasi anggota baru yang lumayan melelahkan." : "Kakak kelas menyambutmu dengan perkenalan dan sedikit tugas lucu."}`) };
}

export function quitClub(s, id) {
  const sc = ensureSchool(s);
  if (!sc.clubs[id]) return { ok: false, msg: "Kamu tidak ikut ekskul ini." };
  delete sc.clubs[id];
  return { ok: true, msg: log(s, `Kamu keluar dari ${CLUB[id].label}.`) };
}

export function practiceClub(s, id, rng = Math.random) {
  const sc = ensureSchool(s);
  const c = CLUB[id];
  const st = sc.clubs[id];
  if (!c || !st) return { ok: false, msg: "Kamu belum ikut ekskul ini." };
  const used = (s.used ??= {});
  const n = (used[`klub:${id}`] = (used[`klub:${id}`] ?? 0) + 1);
  const scale = n <= 2 ? 1 : n <= 4 ? 0.5 : 0.2;
  const before = st.lvl;
  st.lvl = clamp(before + Math.max(1, Math.round(rint(rng, 6, 12) * scale * (1 - before / 130))));
  const fx = Object.fromEntries(Object.entries(c.per).map(([k, v]) => [k, v > 0 ? Math.max(0, Math.round(v * scale)) : v]));
  const parts = [bump(s, fx)];
  if (c.skill) { s.skills[c.skill] = clamp((s.skills[c.skill] ?? 0) + Math.max(1, Math.round(3 * scale))); }
  const popTxt = changePop(s, Math.round((c.pop ?? 1) * scale));
  if (popTxt) parts.push(popTxt);
  // a classmate in the same club gets closer
  const mate = pick(rng, people(s, "sekelas").filter((p) => !p.alumni));
  if (mate) mate.rel = clamp(mate.rel + 2);
  let text = `Kamu latihan ${c.label}.`;
  // positions
  if (st.pos === "anggota" && st.lvl >= 40 && (st.years ?? 0) >= 1 && chance(rng, 0.5)) { st.pos = "pengurus"; text += " Kamu diangkat jadi pengurus."; parts.push(changePop(s, 4)); }
  else if (st.pos === "pengurus" && st.lvl >= 65 && s.stats.karisma >= 55 && chance(rng, 0.35 + (sc.pop - 50) / 200)) {
    st.pos = "ketua"; text += ` Kamu terpilih jadi ketua ${c.label}!`; parts.push(changePop(s, 8), bump(s, { karisma: 3, nama: 3 }));
    sc.achievements.push({ text: `Ketua ${c.label} (${stageLabel(sc.stage)})`, tags: c.tags, lead: true, age: s.age });
  }
  // competitions
  if (before < 60 && st.lvl >= 60 || (st.lvl >= 70 && chance(rng, 0.15))) {
    if (chance(rng, 0.3 + st.lvl / 300 + (s.stats.ilmu - 50) / 400)) {
      text += ` Timmu juara di ${c.contest}!`;
      sc.achievements.push({ text: `Juara ${c.contest}`, tags: c.tags, age: s.age });
      parts.push(changePop(s, 8), bump(s, { nama: 4, bahagia: 5 }));
    } else text += ` Kamu ikut ${c.contest}, belum juara tapi jadi pengalaman.`;
  }
  const msg = `${text} (${c.label} ${st.lvl}/100, ${st.pos}) ${parts.filter(Boolean).join(", ")}`;
  log(s, msg);
  return { ok: true, msg };
}

// ============================ Everyday school actions ============================
export const SCHOOL_ACTS = [
  { id: "belajar_bareng", label: "Belajar bareng", icon: "📚" },
  { id: "kantin", label: "Nongkrong di kantin", icon: "🍜" },
  { id: "bantu_teman", label: "Bantu teman yang kesulitan", icon: "🤲" },
  { id: "panitia", label: "Jadi panitia acara", icon: "📋" },
  { id: "ketua_kelas", label: "Mencalonkan diri jadi ketua kelas", icon: "🙋", once: true },
  { id: "dekati_guru", label: "Aktif bertanya ke guru/dosen", icon: "✋" },
  { id: "konten", label: "Bikin konten tentang sekolah", icon: "📱", minAge: 13 },
  { id: "caper", label: "Cari perhatian (pamer, gaya)", icon: "😎", minAge: 12 },
];

export function schoolActs(s) {
  const sc = ensureSchool(s);
  return SCHOOL_ACTS.filter((a) => !a.minAge || s.age >= a.minAge).filter((a) => a.id !== "ketua_kelas" || (!sc.ketuaKelas && ["sd", "smp", "sma"].includes(s.edu.current?.stage)));
}

export function schoolAct(s, id, rng = Math.random) {
  if (!s.edu.current) return { ok: false, msg: "Kamu sedang tidak sekolah." };
  const sc = ensureSchool(s);
  const used = (s.used ??= {});
  const n = (used[`sekolah:${id}`] = (used[`sekolah:${id}`] ?? 0) + 1);
  const k = n <= 2 ? 1 : n <= 4 ? 0.5 : 0.25;
  const mates = people(s, "sekelas").filter((p) => p.stage === sc.stage && !p.alumni);
  const mate = pick(rng, mates);
  const guru = people(s, "guru").find((p) => p.stage === sc.stage && !p.alumni);
  const upMate = (p, d) => { if (p) p.rel = clamp(p.rel + Math.round(d * k)); };
  const pop = (d) => changePop(s, Math.round(d * k));
  let msg;
  switch (id) {
    case "belajar_bareng": upMate(mate, 8); msg = `Kamu belajar bareng ${mate ? mate.name.split(" ")[0] : "teman sekelas"} ${pick(rng, ["di perpustakaan", "lewat video call sampai malam", "di rumahnya sambil makan gorengan"])}. ${bump(s, { ilmu: Math.max(1, Math.round(3 * k)) })}`; break;
    case "kantin": mates.forEach((p) => upMate(p, 3)); msg = `Istirahat kamu habiskan di kantin, ngobrol dan bercanda sama teman-teman. ${[pop(2), bump(s, { bahagia: Math.round(2 * k) })].filter(Boolean).join(", ")}`; break;
    case "bantu_teman": upMate(mate, 10); msg = `Kamu membantu ${mate ? mate.name.split(" ")[0] : "teman"} yang ketinggalan pelajaran. ${[pop(2), bump(s, { nama: Math.round(2 * k), ilmu: 1 })].filter(Boolean).join(", ")}`; break;
    case "panitia": mates.forEach((p) => upMate(p, 2)); if (guru) guru.rel = clamp(guru.rel + 3); msg = `Kamu jadi panitia ${pick(rng, sc.stage === "kuliah" ? ["ospek", "seminar nasional", "dies natalis"] : ["pensi", "lomba 17-an", "class meeting", "perpisahan kakak kelas"])}. Rapat sampai sore, tapi acaranya sukses. ${[pop(4), bump(s, { karisma: Math.round(2 * k), bahagia: -1 })].filter(Boolean).join(", ")}`; break;
    case "ketua_kelas": {
      sc.ketuaKelas = true;
      const win = chance(rng, 0.2 + sc.pop / 150 + (s.stats.karisma - 50) / 150);
      if (win) { sc.achievements.push({ text: `Ketua kelas (${stageLabel(sc.stage)})`, tags: ["pemimpin"], lead: true, age: s.age }); if (guru) guru.rel = clamp(guru.rel + 5); msg = `Kamu terpilih jadi ketua kelas! Sekarang kamu yang mengurus absen dan uang kas. ${[changePop(s, 6), bump(s, { karisma: 3, nama: 2 })].join(", ")}`; }
      else msg = `Kamu kalah suara dari ${mate ? mate.name.split(" ")[0] : "teman sekelas"}. Lain kali. ${bump(s, { bahagia: -2 })}`;
      break;
    }
    case "dekati_guru": if (guru) guru.rel = clamp(guru.rel + Math.round(8 * k)); msg = `Kamu rajin bertanya dan mengumpulkan tugas tepat waktu. ${guru ? `${guru.name} mulai hafal namamu.` : ""} ${bump(s, { ilmu: Math.max(1, Math.round(2 * k)) })}`; break;
    case "konten": { const viral = chance(rng, 0.1 + sc.pop / 500); if (s.social) s.social.followers += viral ? rint(rng, 500, 3000) : rint(rng, 10, 80); msg = viral ? `Video kamu tentang kelakuan teman sekelas ditonton ribuan orang. Satu sekolah membicarakannya. ${[changePop(s, 10), bump(s, { bahagia: 4 })].join(", ")}` : `Kamu bikin konten soal sekolah. Yang nonton kebanyakan teman sendiri. ${pop(1)}`; break; }
    case "caper": { const ok = chance(rng, (s.stats.penampilan + s.stats.karisma) / 220); msg = ok ? `Gaya barumu jadi bahan omongan, dalam arti yang bagus. ${[pop(5), bump(s, { bahagia: 2 })].filter(Boolean).join(", ")}` : `Kamu dianggap sok keren dan jadi bahan ledekan. ${[changePop(s, -4), bump(s, { bahagia: -3 })].join(", ")}`; break; }
    default: return { ok: false, msg: "Tidak dikenal." };
  }
  log(s, msg);
  return { ok: true, msg };
}

// ============================ Workplace ============================
export const OFFICE_ACTS = [
  { id: "makan_siang", label: "Makan siang bareng rekan", icon: "🍱" },
  { id: "komunitas", label: "Ikut futsal/komunitas kantor", icon: "⚽" },
  { id: "panitia_kantor", label: "Jadi panitia acara kantor", icon: "🎉" },
  { id: "bantu_rekan", label: "Bantu rekan yang kewalahan", icon: "🤝" },
  { id: "presentasi", label: "Presentasi di rapat", icon: "📊" },
  { id: "mentor", label: "Bimbing anak magang", icon: "🧑‍🏫" },
  { id: "networking", label: "Datang ke acara industri", icon: "🪪" },
  { id: "gosip", label: "Ikut gosip di pantry", icon: "🤫" },
];
export const repLabel = (n) => (n >= 80 ? "Andalan kantor" : n >= 60 ? "Disegani" : n >= 40 ? "Biasa saja" : n >= 20 ? "Kurang dikenal" : "Dicap bermasalah");

export function officeAct(s, id, rng = Math.random) {
  if (!s.job) return { ok: false, msg: "Kamu belum bekerja." };
  const j = s.job;
  j.rep ??= 50;
  const used = (s.used ??= {});
  const n = (used[`kantor:${id}`] = (used[`kantor:${id}`] ?? 0) + 1);
  const k = n <= 2 ? 1 : n <= 4 ? 0.5 : 0.25;
  const coworkers = people(s, "rekan");
  const boss = people(s, "atasan")[0];
  const mate = pick(rng, coworkers);
  const rep = (d) => { const v = Math.round(d * (d > 0 ? k : 1)); j.rep = clamp(j.rep + v); return v ? `${v > 0 ? "+" : ""}${v} Reputasi kantor` : ""; };
  const up = (p, d) => { if (p) p.rel = clamp(p.rel + Math.round(d * (d > 0 ? k : 1))); };
  let msg;
  switch (id) {
    case "makan_siang": coworkers.forEach((p) => up(p, 4)); msg = `Kamu makan siang bareng rekan di ${pick(rng, ["warteg depan kantor", "food court", "warung soto langganan"])}. ${[rep(1), bump(s, { bahagia: Math.round(2 * k) })].filter(Boolean).join(", ")}`; break;
    case "komunitas": coworkers.forEach((p) => up(p, 3)); up(boss, 2); msg = `Kamu ikut ${pick(rng, ["futsal kantor tiap Jumat", "komunitas lari kantor", "badminton antar-divisi"])}. ${[rep(2), bump(s, { sehat: Math.round(3 * k) })].filter(Boolean).join(", ")}`; break;
    case "panitia_kantor": coworkers.forEach((p) => up(p, 2)); up(boss, 5); msg = `Kamu jadi panitia ${pick(rng, ["outing kantor", "lomba 17-an kantor", "acara ulang tahun perusahaan", "buka bersama"])}. Repot, tapi namamu disebut di sambutan direktur. ${[rep(6), bump(s, { karisma: Math.round(2 * k), bahagia: -1 })].filter(Boolean).join(", ")}`; break;
    case "bantu_rekan": up(mate, 10); j.perf = clamp(j.perf - 1); msg = `Kamu membantu ${mate ? mate.name.split(" ")[0] : "rekan"} menyelesaikan kerjaannya yang menumpuk. Kerjaanmu sendiri sedikit tertunda. ${[rep(3), bump(s, { nama: Math.round(2 * k) })].filter(Boolean).join(", ")}`; break;
    case "presentasi": {
      const good = chance(rng, 0.25 + s.stats.karisma / 200 + s.stats.ilmu / 300);
      if (good) { up(boss, 6); j.perf = clamp(j.perf + 4); msg = `Presentasimu lancar dan atasan mengangguk-angguk. ${[rep(6), bump(s, { karisma: Math.round(2 * k) })].filter(Boolean).join(", ")}`; }
      else { up(boss, -3); msg = `Laptop hang, slide berantakan, dan kamu gugup. Rapatnya jadi canggung. ${[rep(-4), bump(s, { bahagia: -3 })].join(", ")}`; }
      break;
    }
    case "mentor": msg = `Kamu membimbing anak magang sampai dia bisa kerja sendiri. Dia bilang kamu senior terbaik. ${[rep(4), bump(s, { karisma: Math.round(2 * k), nama: 1 })].filter(Boolean).join(", ")}`; break;
    case "networking": {
      let t = `Kamu datang ke ${pick(rng, ["seminar industri", "pameran dagang", "acara komunitas profesi"])} dan bertukar kartu nama.`;
      if (chance(rng, 0.5 * k) && people(s, "mantan_rekan").length < 12) {
        const p = addPerson(s, rng, { role: "mantan_rekan", age: s.age + rint(rng, -5, 15), rel: 55, extra: { contact: true, job: pick(rng, ["manajer HRD", "pemilik usaha", "kepala cabang bank", "konsultan", "pejabat dinas", "manajer proyek"]), salary: rint(rng, 10, 40) * 1e6 } });
        t += ` Kamu ngobrol lama dengan ${p.name}, ${p.job}.`;
      }
      msg = `${t} ${bump(s, { karisma: Math.round(1 * k) })}`;
      break;
    }
    case "gosip": coworkers.forEach((p) => up(p, chance(rng, 0.5) ? 4 : -2)); msg = `Kamu ikut menggosipkan ${pick(rng, ["atasan divisi sebelah", "rekan yang baru resign", "pembagian bonus"])}. Seru, tapi gosip cepat menyebar. ${[rep(-2), bump(s, { bahagia: 2 })].filter(Boolean).join(", ")}`; break;
    default: return { ok: false, msg: "Tidak dikenal." };
  }
  log(s, msg);
  return { ok: true, msg };
}

/** When a job ends, the people you got on well with stay in your network. */
export function keepColleagues(s) {
  for (const p of s.people) {
    if (!["atasan", "rekan"].includes(p.role) || (s.job && p.jobId === s.job.id)) continue;
    if (p.rel >= 60) { p.wasBoss = p.role === "atasan"; p.role = "mantan_rekan"; p.workedAt = p.jobId; delete p.jobId; }
  }
  const ex = s.people.filter((p) => p.role === "mantan_rekan" && p.alive).sort((a, b) => b.rel - a.rel);
  for (const p of ex.slice(12)) p.gone = true;
  s.people = s.people.filter((p) => !p.gone);
}

// ============================ The future: network effects ============================
export const NETWORK_ROLES = ["sekelas", "mantan_rekan", "teman", "paman", "bibi", "sepupu", "saudara", "guru"];
export const network = (s, minRel = 60) => s.people.filter((p) => p.alive && NETWORK_ROLES.includes(p.role) && p.rel >= minRel && p.age >= 18);

/** A close contact with a job who can put in a word for you ("orang dalam"). */
export function insider(s, jobId, rng = Math.random) {
  const pool = network(s, 65).filter((p) => p.salary || p.contact || p.role === "mantan_rekan");
  if (!pool.length) return null;
  const sameField = pool.find((p) => p.jobId === jobId || p.workedAt === jobId);
  return sameField ?? (chance(rng, Math.min(0.7, 0.2 + pool.length * 0.08)) ? pick(rng, pool) : null);
}

/** Bonus to a job application from clubs, positions and achievements that match the job. */
export function cvBonus(s, jobId) {
  const sc = ensureSchool(s);
  let b = 0;
  const why = [];
  for (const a of sc.achievements) {
    const fit = a.tags?.some((t) => TAG_JOBS[t]?.includes(jobId));
    if (fit) { b += a.lead ? 0.06 : 0.05; why.push(a.text); }
    else if (a.lead) b += 0.02;
  }
  for (const h of sc.history) for (const j of h.jabatan) { const id = CLUBS.find((c) => j.endsWith(c.label))?.id; if (id && CLUB[id].tags.some((t) => TAG_JOBS[t]?.includes(jobId))) { b += 0.04; why.push(j); } }
  return { bonus: Math.min(0.25, b), why: [...new Set(why)].slice(0, 2) };
}

/** University admission: achievements and a teacher's recommendation help (jalur prestasi). */
export function admissionBonus(s) {
  const sc = ensureSchool(s);
  const rec = s.people.some((p) => p.role === "guru" && p.alive && p.rel >= 75 && ["sma"].includes(p.stage));
  const n = sc.achievements.filter((a) => a.age >= 12).length;
  return { score: Math.min(15, n * 3 + (rec ? 4 : 0) + (sc.recs ? 3 : 0)), rec, n, scholarship: n >= 2 && (rec || sc.recs > 0) };
}

export const socialLabel = (p) => {
  switch (p.role) {
    case "sekelas": return p.alumni ? `Teman ${stageLabel(p.stage)} (alumni)` : `Teman sekelas ${stageLabel(p.stage)}`;
    case "guru": return p.alumni ? `Mantan ${(p.job ?? "guru").toLowerCase()}` : p.job ?? "Guru";
    case "mantan_rekan": return p.contact ? `Relasi kerja · ${p.job}` : p.wasBoss ? "Mantan atasan" : "Mantan rekan kerja";
    default: return null;
  }
};

/** Yearly: classmates and old colleagues drift apart unless you keep in touch. */
export function networkYear(s) {
  for (const p of s.people) {
    if (!p.alive || !["sekelas", "mantan_rekan", "guru"].includes(p.role) || s.touched?.[p.id]) continue;
    p.rel = clamp(p.rel - (p.alumni || p.role === "mantan_rekan" ? 2 : 1));
  }
}

export { fmt as _fmt };
