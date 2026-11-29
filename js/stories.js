// Short scenes for person interactions: setting + dialogue + outcome.
// The dialogue is written as small, complete exchanges about everyday things (rice prices, the
// family WhatsApp group, deadlines, chargers that never come back) instead of stitched-together
// slang. Who talks to whom decides the pronouns and address terms: polite to parents and bosses,
// relaxed with peers, gue–lo among young people in Jabodetabek.
import { pick } from "./util.js";
import { inSchool, partner, people, totalDebt } from "./core.js";
import { callOf, grandCall, relLabel, uncleCall } from "./kin.js";
import { MAJORS } from "./data.js";
import { socialLabel } from "./social.js";

const R = Math.random;
const chance = (p) => R() < p;

// ---------------------------------------------------------------------------------------------
// Forms of address
const PARENT_CALL = {
  jawa: ["Bapak", "Ibu"], sunda: ["Apa", "Ema"], batak: ["Amang", "Inang"], minang: ["Apak", "Amak"],
  bugis: ["Ambo", "Indo"], bali: ["Bapa", "Meme"], betawi: ["Babe", "Enyak"], tionghoa: ["Papa", "Mama"],
};
export const parentCall = (ethnic, role) => (PARENT_CALL[ethnic] ?? ["Ayah", "Ibu"])[role === "ayah" ? 0 : 1];
/** Older sibling titles by culture: [male, female]. */
const ELDER = {
  jawa: ["Mas", "Mbak"], sunda: ["Aa", "Teteh"], minang: ["Uda", "Uni"], betawi: ["Bang", "Mpok"], batak: ["Bang", "Kak"],
  tionghoa: ["Koko", "Cici"], bugis: ["Kak", "Kak"], bali: ["Bli", "Mbok"],
};
const elderTitle = (ethnic, gender) => (ELDER[ethnic] ?? ["Kak", "Kak"])[gender === "L" ? 0 : 1];
const IGNORE = ["I", "Ni", "Muhammad", "Siti", "Andi", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"];
const short = (name) => name.split(" ").filter((w) => !IGNORE.includes(w))[0] ?? name.split(" ")[0];
const URBAN = ["Jakarta", "Bekasi", "Depok", "Tangerang", "Bogor"];
const HOLIDAY = { tionghoa: "Imlek", bali: "Galungan", batak: "libur Natal" };
const OTHERS = ["Dimas", "Rina", "Bayu", "Sari", "Putri", "Fajar", "Wulan", "Agus", "Dewi", "Rizky", "Nanda", "Yoga"];
const CITIES = ["Jakarta", "Surabaya", "Bandung", "Batam", "Balikpapan", "Makassar", "Semarang"];

/** Speech register by age. */
const regOf = (age) => (age < 12 ? "bocil" : age <= 27 ? "genz" : age <= 44 ? "milenial" : "ortu");

/**
 * Pronouns and address terms for one side of the conversation.
 * side: "kamu" (the player speaks) or "dia" (the other person speaks).
 */
function voice(s, p, side) {
  const playerSpeaks = side === "kamu";
  const age = playerSpeaks ? s.age : p.age;
  const reg = regOf(age);
  const ethnic = playerSpeaks ? s.ethnic : p.ethnic ?? s.ethnic;
  const urban = URBAN.includes(s.place) || ethnic === "betawi";
  const gueLo = urban && age >= 15 && age <= 40;
  const v = { reg, aku: "aku", kamu: "kamu", nama: "", sopan: false };
  const role = p.role;
  const listenerName = short(playerSpeaks ? p.name : s.name);

  if (["ayah", "ibu"].includes(role)) {
    const call = parentCall(s.ethnic, role);
    if (playerSpeaks) Object.assign(v, { kamu: call, nama: call, sopan: true });
    else Object.assign(v, { aku: call, nama: s.age < 14 || chance(0.5) ? "Nak" : listenerName });
  } else if (role === "mertua") {
    const call = p.gender === "L" ? "Bapak" : "Ibu";
    if (playerSpeaks) Object.assign(v, { aku: "saya", kamu: call, nama: call, sopan: true });
    else Object.assign(v, { reg: "ortu", aku: call, nama: listenerName });
  } else if (role === "cucu") {
    const call = grandCall(s.ethnic, s.gender);
    if (playerSpeaks) Object.assign(v, { reg: "ortu", aku: call, nama: pick(R, ["Cu", listenerName]) });
    else Object.assign(v, { kamu: call, nama: call, sopan: true });
  } else if (["kakek", "nenek"].includes(role)) {
    const call = grandCall(s.ethnic, p.gender);
    if (playerSpeaks) Object.assign(v, { kamu: call, nama: call, sopan: true });
    else Object.assign(v, { reg: "ortu", aku: call, nama: pick(R, ["Cu", listenerName]) });
  } else if (["paman", "bibi"].includes(role)) {
    const call = uncleCall(s.ethnic, p.gender, p.side, p.older);
    if (playerSpeaks) Object.assign(v, { kamu: call, nama: call, sopan: true });
    else Object.assign(v, { aku: call, nama: listenerName });
  } else if (role === "anak") {
    const call = parentCall(s.ethnic, s.gender === "L" ? "ayah" : "ibu");
    if (playerSpeaks) Object.assign(v, { aku: call, nama: p.age < 12 && chance(0.5) ? "Nak" : listenerName });
    else Object.assign(v, { kamu: call, nama: call, sopan: true });
  } else if (role === "guru" || (role === "mantan_rekan" && (p.wasBoss || p.contact))) {
    const call = `${p.gender === "L" ? "Pak" : "Bu"} ${short(p.name)}`;
    const lecturer = role === "guru" && ["kuliah", "s2"].includes(p.stage);
    if (playerSpeaks) Object.assign(v, { aku: s.age >= 18 ? "saya" : "aku", kamu: p.gender === "L" ? "Bapak" : "Ibu", nama: call, sopan: true });
    else Object.assign(v, { reg: "ortu", aku: role === "guru" && !lecturer ? (p.gender === "L" ? "Bapak" : "Ibu") : "saya", nama: listenerName });
  } else if (role === "atasan") {
    const call = p.gender === "L" ? "Bapak" : "Ibu";
    if (playerSpeaks) Object.assign(v, { aku: "saya", kamu: call, nama: `${p.gender === "L" ? "Pak" : "Bu"} ${short(p.name)}`, sopan: true });
    else Object.assign(v, { aku: "saya", nama: short(s.name) });
  } else if (["pasangan", "pacar", "selingkuhan"].includes(role)) {
    const pet = age < 30 ? pick(R, ["Yang", "Sayang", listenerName]) : age < 50 ? pick(R, ["Sayang", "Yang", listenerName]) : pick(R, (playerSpeaks ? p.gender : s.gender) === "L" ? ["Pak", "Mas"] : ["Bu", "Dik"]);
    Object.assign(v, { nama: pet });
  } else if (role === "saudara" || role === "sepupu") {
    const iAmOlder = playerSpeaks ? s.age > p.age : p.age > s.age;
    const listenerGender = playerSpeaks ? p.gender : s.gender;
    Object.assign(v, { aku: gueLo ? "gue" : "aku", kamu: gueLo ? "lo" : "kamu", nama: iAmOlder ? (age < 12 ? listenerName : pick(R, ["Dek", listenerName])) : elderTitle(ethnic, listenerGender) });
  } else {
    const bothMale = s.gender === "L" && p.gender === "L";
    const nick = ethnic === "batak" && age >= 25 && bothMale ? "lae" : bothMale && age >= 15 && age < 40 && chance(0.2) ? "bro" : listenerName;
    Object.assign(v, { aku: gueLo ? "gue" : "aku", kamu: gueLo ? "lo" : "kamu", nama: nick });
  }
  return v;
}

/** Fills the tokens and fixes capitalisation at sentence starts. */
function speak(v, text, ctx) {
  let t = text
    .replace(/\{aku\}/g, v.aku).replace(/\{kamu\}/g, v.kamu).replace(/\{nama\}/g, v.nama)
    .replace(/\{orang\}/g, ctx.orang).replace(/\{kota\}/g, ctx.kota).replace(/\{ibu\}/g, ctx.ibu).replace(/\{ayah\}/g, ctx.ayah)
    .replace(/\{kakek\}/g, ctx.kakek).replace(/\{om\}/g, ctx.om).replace(/\{kelas\}/g, ctx.kelas).replace(/\{jurusan\}/g, ctx.jurusan)
    .replace(/\{hariraya\}/g, ctx.hariraya).replace(/\{perlu\}/g, ctx.perlu).replace(/\{asal\}/g, ctx.asal);
  return t.replace(/(^|[^.][.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

/** Picks an exchange whose condition fits. Each script: { when?, lines: [["d"|"k", text], ...] } */
function script(list, s, p) {
  const ok = list.filter((x) => !x.when || x.when(s, p));
  return ok.length ? pick(R, ok).lines : pick(R, s.age < 7 || p.age < 7 ? SAFE_KID : SAFE);
}
const S_ = (lines, when) => ({ lines, when });
const d = (t) => ["d", t];
const k = (t) => ["k", t];

// helpers for conditions
const adult = (s) => s.age >= 18;
const working = (s) => !!s.job;
const jobless = (s) => s.age >= 19 && s.age < 50 && !s.job && !inSchool(s) && !s.pension;
const college = (s) => ["kuliah", "s2"].includes(s.edu.current?.stage);
const single = (s) => !people(s, "pasangan", "pacar").length;
const hasKids = (s) => people(s, "anak").length > 0;
const parentsAlive = (s) => people(s, "ayah", "ibu").length > 0;

// Small talk that fits anyone, used when nothing more specific applies.
const SAFE = [
  [d("Lagi apa?"), k("Nggak ngapa-ngapain. {kamu}?"), d("Sama. Gabut.")],
  [d("Panas banget ya hari ini."), k("Iya. Kipas angin aja nggak kerasa."), d("Kayaknya mau hujan nanti sore.")],
  [d("Eh, tadi lewat depan pasar, macet parah."), k("Ada apa?"), d("Ada truk mogok.")],
];

const SAFE_KID = [
  [d("Main yuk!"), k("Ayo! Main apa?"), d("Petak umpet!")],
  [d("Lihat, ada semut banyak."), k("Mereka mau ke mana?"), d("Pulang ke rumahnya.")],
  [d("Aku punya permen. Mau?"), k("Mau!"), d("Satu aja ya.")],
];

// ---------------------------------------------------------------------------------------------
// Everyday exchanges for "Ngobrol", by relationship.
const CHAT = {
  // a parent talking with the player
  ortu: [
    S_([d("{nama}, sudah mandi belum?"), k("Belum! Ndak mau mandi!"), d("Habis mandi nanti nonton kartun."), k("Oke deh.")], (s) => s.age < 6),
    S_([d("Ini warna apa, {nama}?"), k("Melah!"), d("Pintar. Merah.")], (s) => s.age < 5),
    S_([k("{kamu}, itu apa?"), d("Itu kupu-kupu."), k("Kupu-kupu mau ke mana?"), d("Pulang ke rumahnya.")], (s) => s.age < 6),
    S_([d("Tadi di TK main apa?"), k("Main ayunan. Sama nyanyi."), d("Nyanyi apa?"), k("Balonku ada lima!")], (s) => s.age >= 4 && s.age < 7),
    S_([k("{kamu}, aku mau adek."), d("Lho, kenapa?"), k("Biar ada temen main.")], (s) => s.age >= 3 && s.age < 7),
    S_([d("Tadi di sekolah belajar apa?"), k("Perkalian. Susah."), d("Coba, tujuh kali delapan berapa?"), k("Lima puluh... enam?"), d("Pintar. Sekarang cuci kaki, terus tidur.")], (s) => s.age >= 6 && s.age < 12),
    S_([d("{nama}, mainannya diberesin dulu."), k("Bentar lagi, lagi seru."), d("{aku} hitung sampai tiga ya. Satu... dua..."), k("Iya, iya, ini diberesin!")], (s) => s.age < 11),
    S_([d("Kok cemberut? Ada apa di sekolah?"), k("Temanku ngejek sepatuku."), d("Sepatumu masih bagus. Yang penting kamu jangan ikut-ikutan ngejek orang.")], (s) => s.age >= 6 && s.age < 13),
    S_([d("Jangan jajan sembarangan di depan sekolah ya."), k("Tapi cilok depan sekolah enak."), d("Cilok boleh. Yang warnanya ngejreng itu jangan.")], (s) => s.age >= 6 && s.age < 13),
    S_([d("HP terus. Sudah belajar belum?"), k("Sudah, {kamu}. Ini lagi cari bahan tugas."), d("Cari tugas kok sambil ketawa-ketawa?"), k("Ya kan sambil istirahat sebentar.")], (s) => s.age >= 12 && s.age < 18),
    S_([d("Nanti malam mau ke mana?"), k("Kerja kelompok di rumah {orang}."), d("Jam sembilan sudah di rumah. Jangan sampai {aku} telepon berkali-kali.")], (s) => s.age >= 12 && s.age < 18),
    S_([d("Rapor kemarin gimana?"), k("Ada yang turun sedikit, {kamu}."), d("Yang mana?"), k("Matematika..."), d("Ya sudah, semester depan dikejar. Kalau perlu les, bilang.")], (s) => s.age >= 12 && s.age < 18),
    S_([d("Sudah kepikiran mau kuliah di mana?"), k("Belum tahu. Pengennya negeri."), d("Bagus. Belajar yang rajin, biar nggak mahal.")], (s) => s.age >= 15 && s.age < 18),
    S_([d("Sudah makan belum, {nama}?"), k("Sudah tadi, {kamu}."), d("Makan apa? Jangan mi instan terus."), k("Iya, besok masak.")], adult),
    S_([d("Beras sekarang mahal. Kemarin {aku} beli lima kilo, uang seratus ribu kembaliannya tinggal sedikit."), k("Di sini juga sama, {kamu}."), d("Makanya kalau ada rezeki, disisihkan. Jangan buat yang nggak perlu.")], adult),
    S_([d("Di grup WA keluarga ada yang kirim, katanya rebusan daun sirsak bisa menyembuhkan kanker."), k("Itu belum tentu benar, {kamu}. Jangan langsung dipercaya."), d("Lho, yang kirim Pakdemu."), k("Pakde juga cuma meneruskan dari grup lain.")], adult),
    S_([d("Lutut {aku} sakit kalau naik tangga."), k("Sudah periksa ke dokter?"), d("Ah, nanti juga sembuh. Dikasih koyok saja."), k("Jangan ditunda, {kamu}. Nanti aku antar.")], (s, p) => adult(s) && p.age >= 50),
    S_([d("Atap dapur bocor lagi waktu hujan kemarin."), k("Nanti aku carikan tukang."), d("Nggak usah, {aku} tambal sendiri saja."), k("Jangan naik-naik genteng, {kamu}. Bahaya.")], adult),
    S_([d("Sering-sering pulang, {nama}. Rumah sepi."), k("Iya, nanti kalau libur aku pulang."), d("Jangan cuma pas {hariraya}.")], adult),
    S_([d("Gimana, sudah ada panggilan kerja?"), k("Belum, {kamu}. Sudah kirim lamaran ke mana-mana."), d("Sabar. Coba tanya Om-mu, siapa tahu kantornya buka lowongan."), k("Iya, nanti aku coba.")], jobless),
    S_([d("Kerjaanmu gimana? Capek?"), k("Lumayan, {kamu}. Tapi masih bisa."), d("Jangan lupa istirahat. Uang bisa dicari, badan nggak ada gantinya.")], working),
    S_([d("Anak tetangga, si {orang}, kemarin lamaran."), k("Oh ya? Syukurlah."), d("Kamu kapan? Bukan maksa lho, {aku} cuma tanya."), k("Nanti, {kamu}. Kalau sudah ketemu yang cocok.")], (s) => s.age >= 25 && single(s)),
    S_([d("Cucu {aku} sehat? Kapan dibawa ke sini?"), k("Sehat, {kamu}. Nanti libur sekolah kami main ke sana."), d("Bawa semuanya, biar rumah ramai.")], hasKids),
    S_([d("Kuliahnya lancar?"), k("Lancar, {kamu}. Lagi banyak tugas."), d("Uang kosnya masih cukup?"), k("Masih, aman.")], college),
  ],
  // the player's own child talking with the player
  anak: [
    S_([d("{kamu}, mamam!"), k("Lapar ya? Sebentar, {aku} ambilkan.")], (s, p) => p.age >= 2 && p.age < 4),
    S_([d("{kamu}, gendong!"), k("Sini, sini."), d("Lagi! Putal-putal!")], (s, p) => p.age >= 2 && p.age < 5),
    S_([d("Itu apa?"), k("Itu kucing."), d("Cing! Cing!")], (s, p) => p.age >= 2 && p.age < 4),
    S_([d("{kamu}, kenapa langit warnanya biru?"), k("Hmm... karena sinar matahari dipantulkan udara."), d("Kenapa dipantulkan?"), k("Nanti kita cari di buku ya.")], (s, p) => p.age >= 3 && p.age < 9),
    S_([d("{kamu}, aku mau es krim."), k("Tadi kan sudah makan permen."), d("Satu aja. Yang kecil."), k("Ya sudah, tapi habis itu gosok gigi.")], (s, p) => p.age >= 3 && p.age < 10),
    S_([d("{kamu}, teman-teman aku udah punya HP sendiri."), k("Kamu masih kecil. Nanti kalau sudah SMP."), d("Tapi semua udah punya..."), k("Pakai HP {aku} saja kalau mau video call sama nenek.")], (s, p) => p.age >= 7 && p.age < 12),
    S_([d("{kamu}, tadi aku dapat seratus pas ulangan!"), k("Wah, hebat! Ulangan apa?"), d("Bahasa Indonesia. Dikasih bintang sama bu guru.")], (s, p) => p.age >= 7 && p.age < 12),
    S_([k("Sekolah gimana hari ini?"), d("Biasa aja."), k("Biasa aja gimana?"), d("Ya biasa aja, {kamu}.")], (s, p) => p.age >= 12 && p.age < 18),
    S_([d("{kamu}, boleh nginep di rumah teman nggak?"), k("Teman yang mana? Orang tuanya ada?"), d("Ada kok. Nanti aku share lokasi."), k("Oke. Kabari kalau sudah sampai.")], (s, p) => p.age >= 13 && p.age < 18),
    S_([d("{kamu}, aku pengen ikut les gitar."), k("Serius? Nanti kayak les renang dulu, dua bulan berhenti."), d("Kali ini beneran, janji.")], (s, p) => p.age >= 10 && p.age < 18),
    S_([d("{kamu}, aku keterima kerja di {kota}."), k("Syukurlah. Jauh juga ya."), d("Nanti aku sering video call kok."), k("Jaga diri di sana. Makan yang benar.")], (s, p) => p.age >= 21 && p.age < 30),
    S_([d("{kamu} jangan capek-capek. Listrik bulan ini biar aku yang bayar."), k("Nggak usah, simpan buat kamu."), d("Udah, sekali-sekali.")], (s, p) => p.age >= 23),
    S_([k("Kapan bawa calon ke rumah?"), d("Duh, {kamu} mulai deh."), k("{aku} kan cuma tanya.")], (s, p) => p.age >= 24 && !p.married),
  ],
  pasangan: [
    S_([d("Tagihan listrik bulan ini naik lagi."), k("AC-nya nyala terus kali."), d("Yang nyalain sampai pagi siapa coba?"), k("Iya, iya. Nanti pakai timer.")]),
    S_([d("Weekend mau ngapain?"), k("Rebahan aja, capek seminggu."), d("Boleh, tapi bantu beresin rumah dulu ya.")]),
    S_([d("Tadi aku lihat rumah dijual dekat kantor. Lumayan."), k("Harganya berapa?"), d("Belum tanya. Tapi pasti mahal."), k("Kita nabung dulu. Nanti lihat-lihat bareng.")]),
    S_([d("Kamu sudah transfer ke {ibu} bulan ini?"), k("Belum, nanti sore."), d("Jangan lupa. Kemarin beliau sempat tanya.")], parentsAlive),
    S_([d("Malam ini masak apa ya?"), k("Beli aja, males cuci piring."), d("Kemarin juga beli. Boros."), k("Ya sudah, aku yang masak. Telur dadar.")]),
    S_([d("Anak-anak sebentar lagi masuk sekolah. Uang pangkalnya lumayan."), k("Kita ambil dari tabungan dulu."), d("Tabungan tinggal sedikit, lho."), k("Nanti aku cari tambahan.")], hasKids),
    S_([d("Tadi di kantor ada yang cerita, suaminya kena PHK."), k("Kasihan. Sekarang cari kerja susah."), d("Makanya kita harus punya dana darurat.")], working),
  ],
  pacar: [
    S_([d("Tadi kok lama balas chatnya?"), k("Maaf, lagi di jalan."), d("Bilang dong. Aku kan khawatir.")]),
    S_([d("Minggu depan nonton yuk. Ada film baru."), k("Film apa?"), d("Horor. Katanya serem banget."), k("Kamu yang takut, aku yang dicubit.")]),
    S_([d("Kamu nggak bosan kan sama aku?"), k("Kenapa tanya gitu?"), d("Nggak apa-apa. Pengen dengar aja."), k("Nggak lah.")]),
    S_([d("Keluargaku tanya terus, kita mau serius atau nggak."), k("Aku serius kok. Cuma lagi ngumpulin dulu."), d("Iya, aku tahu. Aku cuma menyampaikan.")], (s, p) => s.age >= 23 && p.age >= 23),
    S_([d("Aku tadi lihat story kamu. Itu siapa yang di sebelahmu?"), k("Teman kantor. Ramai-ramai kok."), d("Oh. Ya sudah.")], working),
  ],
  saudara: [
    S_([d("{nama}, nanti sore main ke lapangan yuk."), k("Ayo. Ajak yang lain juga."), d("Oke, habis makan siang ya.")], (s, p) => s.age >= 7 && s.age < 16 && p.age < 18),
    S_([d("{nama}, remotnya sini. Aku mau nonton kartun."), k("Aku duluan!"), d("Nanti aku bilangin {ibu}!")], (s, p) => s.age < 13 && p.age < 13),
    S_([d("{nama}, ajarin PR dong."), k("PR apa?"), d("Matematika. Pecahan."), k("Sini, aku lihat.")], (s, p) => s.age > p.age && p.age >= 7 && p.age < 15),
    S_([d("{nama}, pinjam charger dong. Punya {aku} rusak."), k("Balikin ya. Yang kemarin aja belum balik."), d("Iya, iya. Cerewet.")], (s, p) => s.age >= 12 && p.age >= 12),
    S_([d("{ibu} tadi nanyain {kamu}. Katanya jarang ngabarin."), k("Lagi sibuk banget akhir-akhir ini."), d("Telepon sebentar aja. Mereka senang kok.")], (s, p) => adult(s) && p.age >= 18 && parentsAlive(s)),
    S_([d("{hariraya} nanti kumpul di rumah siapa?"), k("Kayaknya di rumah {ibu} lagi."), d("Oke. {aku} bawa lauk, {kamu} bawa kue ya.")], (s, p) => adult(s) && p.age >= 18 && parentsAlive(s)),
    S_([d("{kamu} masih pakai akun streaming yang patungan? {aku} kena logout."), k("Passwordnya diganti. Nanti {aku} kirim."), d("Jangan lupa ya.")], (s, p) => s.age >= 15 && p.age >= 15),
    S_([d("Kayaknya kita harus mulai patungan buat {ibu} sama {ayah}. Obatnya makin banyak."), k("Iya, {aku} juga kepikiran."), d("Berapa-berapa enaknya?"), k("Nanti kita hitung bareng.")], (s, p) => s.age >= 25 && p.age >= 25 && parentsAlive(s)),
    S_([d("Anak {aku} sekarang susah dilepas dari HP."), k("Sama kayak kita dulu sama TV."), d("Iya juga sih.")], (s, p) => p.age >= 30),
  ],
  eyang: [
    S_([d("Sini, {nama}. {aku} punya permen jahe."), k("Pedes, {kamu}!"), d("Biar badanmu hangat.")], (s) => s.age < 12),
    S_([d("Wah, cucu {aku} sudah besar. Dulu masih {aku} gendong-gendong."), k("Iya, {kamu}."), d("Sekarang sudah kelas berapa?")], (s) => s.age >= 6 && s.age < 18),
    S_([d("Dulu zaman {aku} muda, sekolah jalan kaki lima kilo, nyeker."), k("Nggak capek, {kamu}?"), d("Capek. Tapi nggak ada yang ngeluh. Kalian sekarang enak.")], (s) => s.age >= 7),
    S_([d("{aku} tanam cabai di belakang. Nanti bawa pulang ya."), k("Wah, makasih, {kamu}."), d("Jangan lupa mampir lagi.")], adult),
    S_([d("Kapan nikah, {nama}? {aku} pengen lihat cicit sebelum dipanggil."), k("Doakan saja, {kamu}."), d("Tiap hari {aku} doakan.")], (s) => s.age >= 24 && single(s)),
    S_([d("Anak-anakmu sehat? Bawa ke sini, {aku} kangen."), k("Sehat, {kamu}. Nanti libur kami datang.")], hasKids),
    S_([d("Lutut {aku} sudah nggak kuat jalan jauh."), k("Nanti aku antar periksa, {kamu}."), d("Halah, sudah tua ya begini.")], adult),
  ],
  om: [
    S_([d("Wah, ponakan {aku} makin tinggi aja. Sudah kelas berapa?"), k("Kelas {kelas}, {kamu}."), d("Ranking berapa?"), k("Hehe...")], (s) => s.age >= 7 && s.age < 18),
    S_([d("Sekarang kerja di mana, {nama}?"), k("Masih di tempat yang lama, {kamu}."), d("Betah? Kalau mau pindah, {aku} punya kenalan.")], working),
    S_([d("Gimana, sudah dapat kerja?"), k("Belum, {kamu}. Masih nyari."), d("Coba kirim CV-mu ke {aku}. Nanti {aku} titipkan ke teman.")], jobless),
    S_([d("Kuliahnya ambil jurusan apa?"), k("{jurusan}, {kamu}."), d("Bagus itu. Prospeknya cerah.")], college),
    S_([d("Calonnya mana? Kok nggak pernah dibawa?"), k("Belum ada, {kamu}."), d("Jangan kelamaan. Nanti keburu tua lho.")], (s) => s.age >= 23 && single(s)),
    S_([d("{nama}, sini bantu {aku} angkat galon."), k("Siap, {kamu}.")], (s) => s.age >= 12),
    S_([d("Sini salim dulu sama {aku}."), k("*salim*"), d("Pintar. Nih, buat jajan.")], (s) => s.age < 12),
  ],
  sepupu: [
    S_([d("{hariraya} nanti kumpul di rumah {kakek} lagi kan?"), k("Kayaknya iya. Seru, rame."), d("Main kembang api lagi ya!")], (s, p) => s.age < 16 && p.age < 16),
    S_([d("{nama}, kamu dapat angpao berapa tadi?"), k("Rahasia dong."), d("Aku dapat lima puluh ribu dari {om} doang. Pelit.")], (s, p) => s.age < 14 && p.age < 14),
    S_([d("Kita udah lama nggak ketemu ya. Terakhir pas nikahan siapa ya?"), k("Pas nikahan anaknya {om}, kayaknya."), d("Iya! Ketemunya cuma pas kondangan doang.")], (s, p) => s.age >= 18 && p.age >= 18),
    S_([d("{aku} lihat di story, {kamu} lagi di {kota}?"), k("Iya, lagi ada urusan."), d("Kabarin kalau ke sini lagi, nanti {aku} ajak makan.")], (s, p) => s.age >= 18 && p.age >= 18),
    S_([d("Ortu {aku} nanyain kabar ortu {kamu} terus."), k("Baik kok. Nanti {aku} sampaikan.")], (s, p) => s.age >= 15 && p.age >= 15),
  ],
  mertua: [
    S_([d("Sehat, {nama}? Anak {aku} merepotkan nggak?"), k("Sehat, {kamu}. Nggak kok, malah saya yang sering merepotkan."), d("Syukurlah. Yang rukun ya.")]),
    S_([d("Kapan kalian mau kasih {aku} cucu?"), k("Doakan saja, {kamu}."), d("Tiap hari {aku} doakan.")], (s) => !hasKids(s)),
    S_([d("Cucu {aku} sudah bisa apa sekarang?"), k("Sudah lancar baca, {kamu}."), d("Pintar. Turun dari siapa itu.")], hasKids),
    S_([d("Lebaran nanti kumpul di sini dulu atau di rumah orang tuamu?"), k("Gantian saja, {kamu}. Tahun ini di sini dulu."), d("Nah, gitu baru adil.")]),
  ],
  musuh: [
    S_([d("Ngapain kamu ke sini?"), k("Cuma lewat."), d("Ya udah, lewat aja.")]),
    S_([d("Masih berani nyapa aku?"), k("Aku cuma mau ngomong baik-baik."), d("Telat.")]),
  ],
  guru: [
    S_([d("{nama}, nilai ulanganmu kemarin naik. Pertahankan ya."), k("Iya, {kamu}. Terima kasih.")], (s) => s.age < 18),
    S_([d("Kamu sudah mikir mau lanjut ke mana setelah lulus?"), k("Masih bingung, {kamu}."), d("Coba pikirkan dari sekarang. Kalau perlu, nanti {aku} bantu carikan info.")], (s) => s.age >= 15 && s.age < 18),
    S_([d("{nama}, tugasmu belum dikumpulkan."), k("Maaf, {kamu}. Besok saya kumpulkan."), d("Jangan diulangi ya.")]),
    S_([d("Bab dua skripsimu sudah saya baca. Tinjauan pustakanya masih kurang."), k("Baik, {kamu}. Saya perbaiki minggu ini."), d("Jangan lupa jadwal bimbingan berikutnya.")], college),
    S_([d("Dulu waktu kamu kecil, kamu yang paling sering lupa bawa PR."), k("Hehe, masih ingat saja, {kamu}."), d("Sekarang sudah jadi orang. {aku} bangga.")], (s, p) => p.alumni),
  ],
  alumni: [
    S_([d("Eh, lama nggak ketemu! Sekarang kerja di mana?"), k("Masih yang dulu. {kamu} gimana?"), d("Pindah ke tempat baru. Nanti {aku} ceritain.")], (s) => s.age >= 20),
    S_([d("Grup alumni lagi rame bahas reuni. {kamu} ikut?"), k("Kalau sempat. Kapan?"), d("Akhir bulan depan. Datang ya, biar rame.")], (s) => s.age >= 20),
    S_([d("Kalau ada info kerjaan, saling kabarin ya."), k("Siap. Kamu juga ya.")], (s) => s.age >= 20),
    S_([d("Masih ingat nggak, dulu kita dihukum lari keliling lapangan bareng?"), k("Ingat banget. Gara-gara telat upacara."), d("Wkwk, masa-masa itu.")], (s, p) => p.role === "sekelas"),
    S_([d("Kantor lama sekarang makin kacau sejak {kamu} keluar."), k("Masa sih?"), d("Serius. Nggak ada yang beresin laporan serapi {kamu}.")], (s, p) => p.role === "mantan_rekan" && !p.contact),
  ],
  rekan: [
    S_([d("Meeting jam empat sore. Siapa sih yang bikin jadwal begini."), k("Pasti bahas target lagi."), d("Fix pulang malam.")]),
    S_([d("{kamu} ambil cuti kapan?"), k("Belum tahu. Kerjaan masih numpuk."), d("Ambil aja, nanti hangus.")]),
    S_([d("Katanya tahun ini nggak ada kenaikan gaji."), k("Tiap tahun juga katanya begitu."), d("Tahun ini kayaknya serius.")]),
    S_([d("Makan siang di mana?"), k("Warteg depan aja, yang murah."), d("Oke. Bawa payung, mendung.")]),
    S_([d("Laptop {aku} hang terus. IT-nya lama banget datang."), k("Coba restart dulu."), d("Udah lima kali.")]),
  ],
  atasan: [
    S_([d("{nama}, laporan kemarin sudah saya baca. Rapi."), k("Terima kasih, {kamu}."), d("Pertahankan.")]),
    S_([d("Minggu depan ada audit. Tolong datanya disiapkan."), k("Siap, {kamu}. Besok saya kirim draftnya."), d("Oke. Jangan mepet ya.")]),
    S_([d("Gimana, betah di tim?"), k("Betah, {kamu}. Masih banyak yang perlu saya pelajari."), d("Bagus. Kalau ada kendala, bilang saja.")]),
  ],
  kenal: [
    S_([d("Kamu suka kopi atau teh?"), k("Kopi. Kamu?"), d("Teh. Kopi bikin aku deg-degan."), k("Masa cuma kopi yang bikin deg-degan?")], (s) => s.age >= 16),
    S_([d("Kamu asli mana sih?"), k("{asal}. Kamu?"), d("Aku pendatang. Udah tiga tahun di sini.")]),
    S_([d("Akhir pekan biasanya ngapain?"), k("Paling rebahan. Kadang jogging."), d("Sama. Rebahan maksudnya.")]),
  ],
  // friends, by age
  teman: [
    S_([d("Main yuk! Ke lapangan."), k("Bentar, aku izin dulu."), d("Cepetan, keburu sore.")], (s) => s.age < 12),
    S_([d("Kamu punya kartu yang ini nggak?"), k("Punya, dua malah."), d("Tukeran yuk!")], (s) => s.age < 12),
    S_([d("Tadi lihat nggak, ada kucing nyangkut di pohon?"), k("Terus gimana?"), d("Turun sendiri. Pintar.")], (s) => s.age < 12),
    S_([d("PR fisika udah belum? Lihat dong."), k("Belum juga. Kerjain bareng aja."), d("Oke, nanti malam video call.")], (s) => s.age >= 12 && s.age < 18),
    S_([d("{kamu} ikut study tour nggak?"), k("Kayaknya ikut. Mahal sih."), d("Ikut aja, kapan lagi.")], (s) => s.age >= 12 && s.age < 18),
    S_([d("Si {orang} katanya jadian sama anak kelas sebelah."), k("Hah, serius? Kok nggak cerita."), d("Ketahuan dari story-nya.")], (s) => s.age >= 12 && s.age < 22),
    S_([d("Main ML yuk, kurang satu."), k("Gas. Tapi {aku} main tank ya."), d("Iya, asal jangan AFK.")], (s) => s.age >= 12 && s.age < 30),
    S_([d("Lagi di mana? Ngopi yuk."), k("Mager, {nama}. Tanggal tua juga."), d("Ya udah, nanti aja pas gajian.")], (s) => s.age >= 18 && s.age < 40),
    S_([d("Tiket konsernya habis dalam lima menit."), k("Serius? {aku} baru masuk antrean."), d("Di calo udah dua kali lipat. Kesel.")], (s) => s.age >= 15 && s.age < 35),
    S_([d("{orang} udah nikah, tahu nggak?"), k("Hah, kapan? Kok nggak ngundang."), d("Katanya acaranya kecil, keluarga aja.")], (s) => s.age >= 21 && s.age < 40),
    S_([d("Kerjaan {kamu} gimana?"), k("Gitu-gitu aja. Gaji numpang lewat."), d("Sama. Habis gajian langsung buat bayar ini-itu.")], (s) => working(s) && s.age < 45),
    S_([d("Udah dapat kerja belum?"), k("Belum. Udah ngelamar ke mana-mana."), d("Sabar. Nanti {aku} kabari kalau di kantor ada lowongan.")], jobless),
    S_([d("Skripsi {kamu} udah sampai mana?"), k("Bab dua. Dosennya susah ditemui."), d("Sama. Chat {aku} cuma di-read.")], college),
    S_([d("Anak {aku} mau masuk SD. Uang pangkalnya bikin kaget."), k("Sekarang memang mahal. Dulu kita cuma beli seragam."), d("Iya. Harus nabung dari sekarang.")], (s, p) => s.age >= 30 && s.age < 50),
    S_([d("{kamu} udah ada dana darurat?"), k("Ada, tapi tipis. Kepakai terus."), d("Sama. Selalu ada aja yang tiba-tiba.")], (s) => s.age >= 25 && s.age < 55),
    S_([d("Kemarin reuni. Banyak yang udah beda banget."), k("{kamu} datang? {aku} nggak sempat."), d("Datang. Ada yang udah jadi pejabat, ada yang masih sama kayak dulu.")], (s) => s.age >= 28 && s.age < 60),
    S_([d("Pinggang {aku} sering pegal sekarang."), k("Faktor umur, {nama}."), d("Jangan ngomong gitu, kita masih muda.")], (s) => s.age >= 35 && s.age < 55),
    S_([d("Kemarin {aku} ketemu teman SMA. Rambutnya sudah putih semua."), k("Sama, {aku} juga sudah banyak uban."), d("Ya namanya umur.")], (s) => s.age >= 50),
    S_([d("Tensi {aku} naik lagi. Kata dokter kurangi garam."), k("Sama. Sekarang makan apa-apa harus dipikir."), d("Padahal dulu makan apa saja aman.")], (s) => s.age >= 50),
    S_([d("Pensiun nanti mau ngapain?"), k("Mungkin berkebun. Atau buka warung kecil."), d("Yang penting badan tetap gerak.")], (s) => s.age >= 45 && s.age < 65),
  ],
};
const chatGroup = (p) => (p.role === "mertua" ? "mertua" : p.role === "cucu" ? "anak" : p.role === "ipar" ? "saudara" : p.role === "musuh" ? "musuh" : p.role === "guru" ? "guru" : p.role === "mantan_rekan" || (p.role === "sekelas" && p.alumni) ? "alumni" : ["kakek", "nenek"].includes(p.role) ? "eyang" : ["paman", "bibi"].includes(p.role) ? "om" : p.role === "sepupu" ? "sepupu" : ["ayah", "ibu"].includes(p.role) ? "ortu" : p.role === "anak" ? "anak" : p.role === "pasangan" ? "pasangan" : ["pacar", "selingkuhan"].includes(p.role) ? "pacar"
  : p.role === "saudara" ? "saudara" : p.role === "rekan" ? "rekan" : p.role === "atasan" ? "atasan" : ["gebetan", "kenalan"].includes(p.role) ? "kenal" : "teman");

// ---------------------------------------------------------------------------------------------
// "Curhat": the player brings up what is actually going on in their life; the reply depends on
// who is listening.
const WORRIES = [
  { when: (s) => s.age < 12, me: "Tadi aku dimarahin guru. Padahal bukan aku yang ribut.", ortu: "Besok bilang baik-baik ke gurunya ya. Jangan ngambek.", teman: "Guru itu memang galak. Aku juga pernah." },
  { when: (s) => s.age >= 12 && s.age < 18, me: "Aku nggak diajak ke ulang tahun {orang}. Semua teman diajak.", ortu: "Mungkin ada salah paham. Teman yang baik nggak hilang cuma karena satu acara.", teman: "Udah, nggak usah dipikirin. Kita jalan sendiri aja." },
  { when: (s) => s.age >= 15 && s.age < 18, me: "Aku takut nggak lolos masuk kampus negeri.", ortu: "Coba saja dulu. Kalau belum rezeki, swasta juga bagus.", teman: "Kita belajar bareng aja. Biar ada yang ngingetin." },
  { when: college, me: "Tugas numpuk, nilai turun. Aku takut nggak lulus tepat waktu.", ortu: "Yang penting kamu sudah usaha. Kalau perlu bantuan, bilang.", teman: "Kerjain satu-satu. Besok mau bareng di perpus?" },
  { when: jobless, me: "Udah berbulan-bulan ngelamar kerja, belum ada yang manggil.", ortu: "Sabar. Rezeki nggak ke mana. Sambil nunggu, bantu-bantu di rumah dulu.", teman: "Aku dulu juga hampir setahun. Sini CV-nya, nanti aku bantu benerin.", pasangan: "Pelan-pelan. Kita masih bisa hidup dari gajiku dulu." },
  { when: working, me: "Kerjaan lagi berat. Atasan minta ini-itu, deadline mepet terus.", ortu: "Kerja memang begitu. Tapi kalau sudah bikin sakit, jangan dipaksakan.", teman: "Kantorku juga gitu. Tapi jangan resign sebelum dapat yang baru ya.", pasangan: "Malam ini jangan buka laptop. Istirahat dulu." },
  { when: (s) => totalDebt(s) > Math.max(5e6, (s.job?.salary ?? 3e6) * 3), me: "Utangku lumayan numpuk. Aku bingung bayarnya dari mana.", ortu: "Kenapa baru bilang sekarang? Ya sudah, kita pikirkan bareng. Lunasi yang bunganya paling besar dulu.", teman: "Jangan gali lubang tutup lubang. Catat semua, bayar yang bunganya paling tinggi dulu.", pasangan: "Kita bahas berdua ya. Jangan dipendam sendiri." },
  { when: (s) => s.age >= 26 && single(s), me: "Teman-teman udah pada nikah. Kadang aku ngerasa ketinggalan.", ortu: "Jodoh ada waktunya. Jangan buru-buru cuma karena omongan orang.", teman: "Nikah bukan lomba. Mending telat daripada salah pilih." },
  { when: (s) => hasKids(s) && s.age < 55, me: "Biaya anak makin besar. Kadang aku takut nggak cukup.", ortu: "Dulu {aku} juga begitu waktu membesarkan kamu. Ternyata bisa.", teman: "Semua orang tua ngerasain itu. Yang penting dibagi pos-posnya.", pasangan: "Kita atur bareng. Mulai bulan ini kita catat pengeluaran." },
  { when: (s) => s.age >= 60, me: "Badan makin gampang sakit. Kadang aku takut merepotkan.", anak: "Jangan ngomong gitu. Kami senang kok ngurus {kamu}.", teman: "Sama. Yang penting rutin kontrol.", pasangan: "Kita jalani berdua. Besok kita kontrol bareng." },
  { when: (s) => s.stats.bahagia < 55 && s.age >= 15, me: "Akhir-akhir ini aku capek terus, padahal nggak ngapa-ngapain.", ortu: "Mungkin kurang istirahat. Pulang dulu sebentar, makan masakan rumah.", teman: "Mungkin {kamu} butuh libur. Atau cerita ke psikolog, nggak apa-apa kok.", pasangan: "Akhir pekan ini kita ke luar kota yuk. Berdua aja." },
  { when: (s) => s.age >= 12, me: "Aku lagi bingung mau ngapain ke depannya.", ortu: "Pelan-pelan. Coba yang kamu suka dulu, nanti kelihatan jalannya.", teman: "Sama, {aku} juga. Kayaknya semua orang seumuran kita gitu.", pasangan: "Apa pun yang kamu pilih, aku dukung." },
];
const listenerKind = (p) => (["ayah", "ibu"].includes(p.role) ? "ortu" : p.role === "anak" ? "anak" : ["pasangan", "pacar", "selingkuhan"].includes(p.role) ? "pasangan" : "teman");

// ---------------------------------------------------------------------------------------------
const NEED = (s) => (s.age < 12 ? pick(R, ["beli buku gambar", "jajan", "beli pensil warna"]) : s.age < 18 ? pick(R, ["study tour", "beli sepatu sekolah", "bayar kas kelas", "fotokopi materi"]) : pick(R, ["bayar kos", "servis motor", "bayar tagihan", "ongkos pulang"]));

const MONEY = {
  ask_sopan: ["{kamu}, maaf... boleh minta sedikit? Lagi butuh buat {perlu}.", "{kamu}, uangku lagi tipis. Boleh minta sedikit buat {perlu}?"],
  ask_kid: ["{kamu}, minta uang dong. Buat {perlu}.", "{kamu}, boleh minta uang? Aku mau {perlu}."],
  ask_peer: ["{nama}, lagi bokek nih. Bisa bantu sedikit?", "{nama}, tanggal tua banget. Ada lebih sedikit nggak?", "{nama}, maaf ya, boleh minta tolong? Lagi butuh buat {perlu}."],
  yes_ortu: ["Buat apa? Ya sudah, ini. Jangan boros.", "Nih. Hemat-hemat, cari uang itu susah.", "Ini. Lain kali bilang dari jauh hari."],
  yes_peer: ["Nih, udah {aku} transfer. Cek ya.", "Oke, {aku} kirim. Jangan sering-sering ya.", "Ya udah, nih. Sekali ini aja."],
  no_ortu_kid: ["Kemarin kan sudah dikasih. Belajar menabung.", "Nanti dulu. Uang jajanmu masih ada, kan?"],
  no_ortu: ["Kemarin kan sudah. Belajar mengatur uang.", "{aku} lagi pas-pasan juga, {nama}.", "Kamu sudah besar. Cari dulu sendiri, kalau benar-benar mepet baru bilang."],
  no_peer: ["Aduh, {aku} juga lagi bokek. Maaf ya.", "Gajian masih seminggu lagi. Beneran nggak ada.", "Bukannya nggak mau, tapi lagi banyak bayaran."],
  pinjam_sopan: ["{kamu}, maaf, boleh aku pinjam uang dulu? Nanti aku kembalikan.", "{kamu}, aku lagi kepepet. Boleh pinjam dulu? Bulan depan aku balikin."],
  pinjam_peer: ["{nama}, boleh pinjam duit dulu? Gajian nanti langsung {aku} balikin.", "{nama}, {aku} lagi kepepet. Pinjam dulu ya, bulan depan dibalikin."],
  pinjam_yes: ["Boleh. Tapi jangan lupa ya, {aku} juga butuh.", "Oke, {aku} transfer. Jangan sampai pas ditagih malah {kamu} yang galak ya.", "Nih. {aku} catat ya, biar sama-sama ingat."],
  pinjam_yes_ortu: ["Pakai dulu. Kalau sudah ada, kembalikan.", "Ini. Nggak usah buru-buru, tapi jangan lupa."],
  pinjam_no: ["Waduh, {aku} juga lagi seret.", "Maaf banget, uangku lagi kepakai.", "Yang kemarin aja belum balik, lho."],
};

const L = {
  pdkt: {
    genz: [["Belum tidur?", "Belum. Lagi nonton."], ["Lagi apa?", "Lagi gabut. Kamu?"], ["Kok balasnya lama?", "Maaf, tadi HP dicas."], ["Besok kosong nggak?", "Kosong sih. Mau ngajak ke mana?"]],
    milenial: [["Udah makan?", "Belum, kamu?"], ["Lagi sibuk?", "Nggak terlalu. Kenapa?"], ["Sampai rumah jam berapa tadi?", "Jam delapan. Macet."]],
    ortu: [["Sudah di rumah?", "Sudah. Kamu hati-hati di jalan ya."]],
  },
  tembak_ask: {
    genz: ["{nama}, aku suka sama kamu. Mau nggak jadi pacar aku?", "Aku nggak mau kita gini-gini terus. Kita jadian, yuk?", "Jadi kita ini apa sih? Aku mau serius sama kamu."],
    milenial: ["{nama}, aku suka sama kamu. Mau jalanin bareng?", "Umur kita udah bukan buat main-main. Aku mau serius sama kamu."],
    ortu: ["Saya ingin serius. Apa kamu bersedia?"],
  },
  tembak_yes: { genz: ["Aku juga suka kamu kok.", "Akhirnya ngomong juga. Iya, mau.", "Kirain cuma aku yang baper."], milenial: ["Aku juga. Pelan-pelan kita jalanin ya.", "Iya, aku mau."], ortu: ["Iya, saya bersedia."] },
  tembak_no: { genz: ["Maaf, aku anggap kamu teman aja.", "Kamu baik banget, tapi aku belum bisa.", "Aku lagi pengen fokus sama diri sendiri dulu."], milenial: ["Maaf, aku belum siap.", "Kita temenan dulu ya."], ortu: ["Maaf, saya belum bisa."] },
  kencan: {
    genz: [["Fotoin aku dong.", "Udah dua puluh foto, masa belum ada yang bagus?"], ["Tempatnya enak ya. Nggak terlalu ramai.", "Iya, aku nemu di TikTok."], ["Jangan pulang dulu.", "Iya, tapi jangan kemalaman ya."]],
    milenial: [["Akhirnya bisa keluar berdua tanpa mikirin kerjaan.", "Iya. Nggak usah buka grup kantor dulu."], ["Kapan-kapan ke sini lagi ya.", "Boleh, tapi gantian kamu yang traktir."]],
    ortu: [["Sudah lama kita nggak jalan berdua begini.", "Iya, dulu waktu pacaran sering."]],
  },
  debat: {
    genz: [["Kenapa chat aku cuma di-read?", "Aku lagi kerja, nggak bisa pegang HP terus!"], ["Kamu tuh kalau ada masalah diam aja. Aku capek nebak-nebak.", "Ya kamu juga, tiap aku cerita selalu nyalahin!"]],
    milenial: [["Kamu tuh nggak pernah dengerin aku!", "Kamu juga sama aja!"], ["Uangnya ke mana lagi bulan ini?", "Kan buat kebutuhan rumah!"]],
    ortu: [["Kamu ini dikasih tahu kok ngeyel!", "Iya, iya, maaf."], ["Dari dulu nggak berubah!", "Sudahlah, capek ribut terus."]],
  },
  maaf: [["Aku minta maaf soal kemarin. Aku salah.", "Iya. Aku juga terlalu emosi."], ["Maafin aku ya. Aku nggak bermaksud nyakitin.", "Udah, kita baikan aja."], ["Soal kemarin, aku kebawa emosi. Maaf ya.", "Iya, nggak apa-apa. Aku juga."]],
};
const byReg = (bank, reg) => pick(R, bank[reg] ?? bank.milenial ?? Object.values(bank)[0]);

const PLACES = {
  rumah: ["di teras sore-sore", "di dapur sambil menunggu nasi matang", "di ruang tamu selepas magrib", "di depan TV"],
  luar: ["di angkringan dekat pasar", "di kedai kopi", "di warmindo langganan", "di bangku taman", "di tongkrongan biasa"],
  kantor: ["di pantry kantor", "di sela-sela rapat", "waktu makan siang di warteg depan kantor"],
  chat: ["lewat chat malam-malam", "lewat telepon"],
};
const where = (p) => (["ayah", "ibu", "anak", "pasangan", "saudara", "kakek", "nenek", "paman", "bibi"].includes(p.role) ? PLACES.rumah : ["atasan", "rekan"].includes(p.role) ? PLACES.kantor : PLACES.luar);

// ---------------------------------------------------------------------------------------------
/**
 * Builds a scene. `o` carries what happened: { ok, msg, relDelta }.
 * Returns { title, scene, lines: [{who, text}], result, delta, who }.
 */
export function storyFor(s, p, act, o) {
  const me = voice(s, p, "kamu");
  const them = voice(s, p, "dia");
  const ctx = {
    orang: pick(R, OTHERS.filter((n) => !s.name.includes(n) && !p.name.includes(n))), kota: pick(R, CITIES.filter((c) => c !== s.place)),
    ibu: parentCall(s.ethnic, "ibu"), ayah: parentCall(s.ethnic, "ayah"), kakek: grandCall(s.ethnic, "L").toLowerCase().startsWith("mbah") ? "Mbah" : grandCall(s.ethnic, "L"),
    om: (() => { const u = people(s, "paman", "bibi"); return u.length ? callOf(s, pick(R, u)) : "Om"; })(),
    kelas: s.age >= 6 ? String(Math.min(12, Math.max(1, s.age - 6))) : "1", jurusan: MAJORS.find((m) => m.id === (s.edu.current?.major ?? s.edu.major))?.label ?? "Manajemen", hariraya: HOLIDAY[s.ethnic] ?? "Lebaran", perlu: NEED(s), asal: s.place,
  };
  const nm = callOf(s, p) ?? (["ayah", "ibu"].includes(p.role) ? parentCall(s.ethnic, p.role) : p.role === "atasan" ? `${p.gender === "L" ? "Pak" : "Bu"} ${short(p.name)}` : short(p.name));
  const place = pick(R, where(p));
  const K = (t) => ({ who: "kamu", text: speak(me, t, ctx) });
  const D = (t) => ({ who: "dia", text: speak(them, t, ctx) });
  const play = (pairs) => pairs.map(([w, t]) => (w === "k" ? K(t) : D(t)));
  const parentLike = ["ayah", "ibu", "kakek", "nenek"].includes(p.role);
  const youngReg = regOf(Math.min(s.age, p.age));
  let title = "", scene = "", lines = [];
  switch (act) {
    case "puji":
      title = "Memuji";
      scene = `Kamu menyampaikan pujian ke ${nm}.`;
      lines = [K(pick(R, ["Kamu kelihatan beda hari ini. Cocok banget.", "Kerjaanmu kemarin rapi banget, lho.", "Masakanmu enak, serius.", "Aku salut sama caramu ngadepin masalah kemarin."])), D(o.relDelta > 0 ? pick(R, ["Ah, bisa aja. Makasih ya.", "Serius? Makasih, jadi semangat."]) : "Oh. Iya, makasih.")];
      break;
    case "hina":
      title = p.role === "musuh" ? "Saling sindir" : "Menyindir";
      scene = `Kata-katamu ke ${nm} keluar lebih tajam dari yang kamu niatkan.`;
      lines = [K(pick(R, ["Gitu doang bangga.", "Pantes aja nggak maju-maju.", "Kamu tuh dari dulu nggak berubah, ya."])), D(pick(R, ["Maksudmu apa ngomong gitu?", "Oke. Aku catat.", "Nggak nyangka kamu sekasar itu."]))];
      break;
    case "kunjungi":
      title = "Berkunjung";
      scene = o.msg ?? "";
      lines = [D(parentLike || ["mertua", "paman", "bibi"].includes(p.role) ? pick(R, ["Wah, tumben datang. Ayo masuk, sudah makan?", "Kok nggak bilang-bilang mau datang? Sini, sini."]) : pick(R, ["Akhirnya datang juga!", "Kangen tahu."])), K(pick(R, ["Iya, kebetulan lagi sempat.", "Kangen juga."]))];
      break;
    case "sahabat":
      title = "Sahabat";
      scene = `Kamu dan ${nm} sudah melewati banyak hal bersama.`;
      lines = [K("Kamu tuh udah kayak saudara sendiri, tahu nggak."), D("Sama. Apa pun yang terjadi, kabarin aku ya.")];
      break;
    case "damai":
      title = "Ajakan berdamai";
      scene = `Kamu menghampiri ${nm} dan mengulurkan tangan.`;
      lines = [K("Udah lah, capek musuhan terus."), D(o.relDelta > 0 ? "Ya udah. Kita mulai dari nol." : "Nggak semudah itu.")];
      break;
    case "putus_keluarga":
      title = "Putus hubungan";
      scene = `Setelah pertengkaran terakhir, kamu memutuskan untuk menjauh dari ${nm}.`;
      lines = [K("Aku nggak sanggup lagi. Mulai sekarang kita jalan masing-masing."), D("Kalau itu maumu.")];
      break;
    case "rekonsiliasi":
      title = "Rekonsiliasi";
      scene = `Kamu datang ke rumah ${nm} setelah bertahun-tahun tidak bertegur sapa.`;
      lines = o.relDelta > 0 ? [K("Aku minta maaf untuk semuanya."), D("Aku juga. Ayo masuk, kita mulai lagi.")] : [K("Aku cuma mau minta maaf."), D("Aku belum siap.")];
      break;
    case "video_call":
      title = "Video call";
      scene = `Malam-malam kamu dan ${nm} video call, beda kota.`;
      lines = [D("Di sini hujan terus. Di sana?"), K("Panas. Kangen."), D("Sabar ya. Sebentar lagi ketemu.")];
      break;
    case "buka_hubungan":
      title = "Obrolan serius";
      scene = `Kamu mengajak ${nm} bicara tentang hubungan kalian.`;
      lines = [K("Gimana kalau hubungan kita lebih... longgar?"), D(o.relDelta > -5 ? "Asal kita tetap jujur satu sama lain." : "Kamu serius ngomong gitu?")];
      break;
    case "belajar_bareng":
      title = "Belajar bareng";
      scene = `Kamu dan ${nm} belajar bareng ${pick(R, ["di perpustakaan sekolah", "lewat video call", "di teras rumahnya sambil makan gorengan", "di kafe dekat kampus"])}.`;
      lines = [D(pick(R, ["Bagian ini aku nggak ngerti sama sekali.", "Besok ujian, kita baru mulai belajar sekarang.", "Kamu ngerti nggak rumus yang ini?"])), K(pick(R, ["Sini, aku jelasin pelan-pelan.", "Kita kerjain bareng satu-satu.", "Aku juga bingung. Kita cari contoh soalnya."])), D(pick(R, ["Oh, ternyata gitu. Makasih ya.", "Untung belajar bareng kamu."]))];
      break;
    case "tanya_guru":
      title = s.edu.current?.stage === "kuliah" ? "Konsultasi ke dosen" : "Bertanya ke guru";
      scene = `Selesai ${s.edu.current?.stage === "kuliah" ? "kuliah" : "pelajaran"}, kamu menghampiri ${nm} di ruangannya.`;
      lines = [K("Permisi, {nama}. Saya mau tanya soal materi tadi."), D("Boleh. Bagian mana yang belum jelas?"), K("Yang ini, {kamu}."), D("Oh, ini memang sering bikin bingung. Begini...")];
      break;
    case "rekomendasi":
      title = "Surat rekomendasi";
      scene = `Kamu menemui ${nm} untuk minta surat rekomendasi.`;
      lines = o.ok ? [K("{nama}, saya mau minta tolong dibuatkan surat rekomendasi."), D("Untuk kamu? Tentu. Kamu salah satu murid yang paling rajin."), K("Terima kasih banyak, {kamu}.")] : [K("{nama}, saya mau minta tolong dibuatkan surat rekomendasi."), D("Maaf, saya belum terlalu kenal kamu. Coba lebih aktif di kelas dulu ya."), K("Baik, {kamu}.")];
      break;
    case "minta_referensi":
      title = "Minta info lowongan";
      scene = `Kamu mengirim chat ke ${nm}, setelah lama tidak menyapa.`;
      lines = o.ok ? [K(me.sopan ? "Selamat siang, {nama}. Kalau ada lowongan di tempat {kamu}, boleh saya dikabari?" : "{nama}, kalau di tempatmu ada lowongan, kabarin aku ya."), D("Kebetulan lagi ada. Kirim CV-mu, nanti aku titipkan ke HRD."), K("Wah, makasih banyak!")] : [K(me.sopan ? "Selamat siang, {nama}. Kalau ada lowongan di tempat {kamu}, boleh saya dikabari?" : "{nama}, kalau di tempatmu ada lowongan, kabarin aku ya."), D("Lagi nggak ada nih. Nanti kalau ada aku kabarin."), K("Oke, makasih ya.")];
      break;
    case "manja":
      title = s.age < 2 ? (p.age >= 12 ? "Digendong" : "Cilukba") : "Manja";
      scene = s.age < 2 ? (p.age >= 12 ? `${nm} menggendongmu keliling rumah sambil bersenandung pelan. Matamu mulai berat.` : `${nm} menutup muka pakai kedua tangan, lalu membukanya tiba-tiba.`) : `Kamu memeluk kaki ${nm} dan tidak mau lepas.`;
      lines = s.age < 2 ? (p.age >= 12 ? [D("Nina bobo, oh nina bobo..."), K("*menguap, lalu tertidur di pundak*")] : [D("Ciluuuk... ba!"), K("*tertawa terbahak-bahak*")]) : [K("{kamu}, gendong..."), D(p.age >= 14 ? "Ya ampun, berat juga kamu sekarang. Sini." : "Ih, manja banget.")];
      break;
    case "senyum":
      title = "Tawa bayi";
      scene = `${nm} membuat suara-suara lucu di depan mukamu.`;
      lines = [D(p.age >= 14 ? pick(R, ["Mana senyumnya? Mana?", "Ih, ketawa! Lucu banget."]) : "Hehe, adek ketawa!"), K("*tertawa sambil menendang-nendang kaki*")];
      break;
    case "timang":
      title = "Menimang si kecil";
      scene = `Kamu menggendong ${nm} dan mengajaknya bercanda.`;
      lines = [K(pick(R, ["Ciluuuk... ba!", "Mana hidungnya? Ini hidungnya!", "Siapa yang wangi? Siapa?"])), D(pick(R, ["*tertawa sampai cegukan*", "*menarik-narik rambutmu*", "*mengoceh: ba... ba... ba...*"]))];
      break;
    case "ngambek": {
      title = "Merengek";
      scene = `Di depan kasir minimarket, kamu menunjuk-nunjuk rak jajanan.`;
      lines = [K("Mau itu! Mauuu!"), D(o.ok ? "Ya sudah, satu saja. Tapi jangan nangis lagi." : "Nggak. Tadi kan sudah janji nggak minta jajan."), K(o.ok ? "Yeay!" : "*menangis sambil guling-guling*")];
      break;
    }
    case "ngobrol":
      title = s.prison ? "Jam besuk" : s.age < 5 || p.age < 5 ? "Ngoceh" : "Ngobrol";
      scene = s.prison ? `${nm} datang menjenguk. Kalian duduk berhadapan di ruang besuk.` : `Kamu dan ${nm} ngobrol ${place}.`;
      lines = s.prison
        ? [D(parentLike ? "Kamu sehat di dalam? Makannya cukup?" : "Gimana di dalam? Aman?"), K("Aman. Jangan khawatir."), D(parentLike ? "{aku} doakan terus. Yang sabar ya, {nama}." : "Kuat-kuat ya. Nanti {aku} datang lagi.")]
        : play(script(CHAT[chatGroup(p)], s, p));
      break;
    case "curhat": {
      title = "Curhat";
      scene = s.prison ? `Di jam besuk yang singkat, kamu cerita ke ${nm}.` : `Malam itu kamu cerita ke ${nm} ${place}.`;
      const kind = listenerKind(p);
      const pool = WORRIES.filter((w) => w.when(s) && (w[kind] || w.teman));
      const w = pick(R, pool.length ? pool : WORRIES.slice(-1));
      const reply = kind === "anak" && p.age < 15 ? "{kamu} jangan sedih. Sini aku peluk." : w[kind] ?? w.teman;
      lines = [K(w.me), D(reply), K(s.age < 12 ? "Iya." : me.sopan ? "Iya, {kamu}. Makasih ya." : pick(R, ["Makasih ya, udah dengerin.", "Iya. Lega juga udah cerita."]))];
      break;
    }
    case "ajak":
      title = "Makan bareng";
      scene = `Kamu ngajak ${nm} makan ${pick(R, ["mi pedas yang lagi ramai", "bakso urat di ujung gang", "nasi padang", "seblak", "pecel lele kaki lima", "ayam geprek", "sate padang dekat stasiun", "soto ayam langganan"])}. Kamu yang bayar.`;
      lines = parentLike || them.reg === "ortu"
        ? [D(pick(R, ["Wah, repot-repot. Kan bisa masak di rumah.", "Enak ini. Tapi jangan sering-sering jajan, mending ditabung.", "Makasih ya, {nama}."])), K(`Sekali-sekali, ${me.kamu}.`)]
        : them.reg === "genz" ? [D(pick(R, ["Wih, ditraktir. Makasih ya!", "Tumben. Lagi gajian?", "Makan dulu, dietnya besok aja."])), K(pick(R, ["Santai, sekali-sekali.", "Habisin. Lain kali gantian ya."]))]
        : [D(pick(R, ["Wah, makasih ya.", "Enak juga, pantas ramai.", "Lain kali gantian aku yang traktir."])), K("Santai aja.")];
      break;
    case "hadiah":
      title = "Memberi hadiah";
      scene = `Kamu menyerahkan bingkisan kecil ke ${nm}.`;
      lines = [D(parentLike || them.reg === "ortu" ? pick(R, ["Ya ampun, repot-repot amat.", "Kok pakai beli-beli segala."]) : pick(R, ["Hah, buat aku?", "Kok tahu aku lagi pengen ini?", "Wah, makasih banget!"])), K("Semoga suka ya."), D(pick(R, ["Suka. Makasih ya.", "Bagus. Nanti {aku} pakai."]))];
      break;
    case "kasih_uang":
      title = "Memberi uang";
      scene = `Kamu menyelipkan amplop ke tangan ${nm}.`;
      lines = [D(parentLike ? pick(R, ["Eh, nggak usah. Simpan buat kamu saja.", "Lho, ini buat apa?"]) : pick(R, ["Eh, serius? Jadi nggak enak.", "Aduh, nggak usah repot.", "Ini buat apa?"])), K(pick(R, ["Udah, pakai aja buat keperluan.", "Buat pegangan. Jangan ditolak."])), D(parentLike ? "Semoga rezekimu makin lancar, {nama}." : "Makasih banyak ya.")];
      break;
    case "minta_uang": {
      title = "Minta uang";
      scene = `Kamu mendekati ${nm}, berusaha kelihatan santai.`;
      const ask = s.age < 12 ? MONEY.ask_kid : me.sopan ? MONEY.ask_sopan : MONEY.ask_peer;
      const reply = o.ok ? (parentLike ? MONEY.yes_ortu : MONEY.yes_peer) : parentLike ? (s.age < 18 ? MONEY.no_ortu_kid : MONEY.no_ortu) : MONEY.no_peer;
      lines = [K(pick(R, ask)), D(pick(R, reply)), K(o.ok ? pick(R, ["Makasih banyak!", "Makasih. Nanti aku ganti kalau sudah ada."]) : pick(R, ["Iya, nggak apa-apa...", "Oke, paham kok."]))];
      break;
    }
    case "pinjam":
      title = "Pinjam uang";
      scene = `Dengan agak sungkan kamu chat ${nm}.`;
      lines = [K(pick(R, me.sopan ? MONEY.pinjam_sopan : MONEY.pinjam_peer)), D(pick(R, o.ok ? (parentLike ? MONEY.pinjam_yes_ortu : MONEY.pinjam_yes) : MONEY.pinjam_no)), K(o.ok ? "Pasti. Makasih ya." : "Oh, iya. Nggak apa-apa.")];
      break;
    case "bayar":
      title = "Melunasi utang";
      scene = `Kamu transfer ke ${nm}, lalu kirim bukti transfernya.`;
      lines = [K(me.sopan ? "{kamu}, uang yang kemarin sudah aku transfer ya. Makasih banyak." : "Udah {aku} transfer ya, lunas. Makasih banget waktu itu udah nolong."), D(pick(R, ["Wah, cepat juga. Makasih ya.", "Sudah masuk. Kamu memang bisa dipercaya."]))];
      break;
    case "pijat":
      title = ["kakek", "nenek"].includes(p.role) ? `Memijat ${p.role}` : "Memijat orang tua";
      scene = `${nm} mengeluh pundaknya pegal habis ${pick(R, ["mencuci", "dari sawah", "seharian di pasar", "kerja bakti"])}. Kamu ambil minyak kayu putih dan mulai memijat.`;
      lines = [D("Aduh, enak... Agak ke bawah sedikit."), K("Di sini?"), D("Nah, iya. Pintar kamu, {nama}."), K(`${me.kamu} jangan kerja terlalu berat.`)];
      break;
    case "liburan_bareng":
      title = "Liburan bersama";
      scene = `Kamu mengajak ${nm} liburan tiga hari ke ${(o.msg ?? "").match(/ke ([A-Z][a-z]+)/)?.[1] ?? "luar kota"}.`;
      lines = parentLike || them.reg === "ortu"
        ? [D(pick(R, ["Sudah lama nggak jalan-jalan begini.", "Udaranya segar ya. Beda sama di rumah."])), K(`Nanti kita ke sini lagi, ${me.kamu}.`), D("Makasih ya sudah ngajak.")]
        : [D(pick(R, ["Pemandangannya bagus banget. Fotoin aku dong.", "Akhirnya bisa liburan juga."])), K("Kita harus sering-sering begini."), D("Iya. Makasih ya.")];
      break;
    case "main":
      if (p.role === "anak") {
        title = "Main bareng anak";
        scene = `Kamu menemani ${nm} main ${pick(R, p.age < 5 ? ["balok di ruang tengah", "air di ember besar", "kejar-kejaran di halaman", "boneka dan mobil-mobilan"] : ["layangan di lapangan", "lego di ruang tengah", "sepeda keliling kompleks", "petak umpet", "gim di HP"])}.`;
        lines = p.age < 5 ? [D("Lagi! Lagi!"), K("Oke, sekali lagi ya.")] : [D("{kamu}, sekali lagi! Sekali lagi!"), K("Oke, tapi habis ini mandi ya."), D("Yeay!")];
      } else {
        title = "Main bareng";
        scene = s.age < 5 ? `${nm} mengajakmu ${pick(R, ["menyusun balok jadi menara", "main air di ember", "kejar-kejaran di halaman", "menyusun puzzle hewan"])}.` : `Kamu dan ${nm} ${pick(R, s.age < 13 ? ["main sepeda keliling kampung", "main bola di lapangan", "main gim di HP"] : ["mabar sampai lupa waktu", "nongkrong di angkringan", "nobar timnas", "keliling naik motor cari jajanan"])}.`;
        lines = s.age < 5 ? [D(pick(R, ["Wah, menaranya tinggi!", "Awas, nanti basah semua!", "Tangkap aku kalau bisa!"])), K("Lagi! Lagi!")]
          : s.age < 12 ? [D(pick(R, ["Sekali lagi! Kali ini aku yang jaga.", "Besok main lagi ya!"])), K(pick(R, ["Ayo!", "Janji ya!"]))]
          : [D(pick(R, ["Sekali lagi. Kali ini pasti menang.", "Seru juga ya, udah lama nggak gini.", "Kapan-kapan gini lagi ya."])), K(pick(R, ["Gas.", "Iya, harus sering-sering.", "Iya, kangen juga."]))];
      }
      break;
    case "dongeng": {
      const tale = pick(R, ["Malin Kundang", "Timun Mas", "Sangkuriang", "Bawang Merah Bawang Putih", "Si Kancil", "Keong Mas", "Danau Toba", "Roro Jonggrang"]);
      title = "Dongeng sebelum tidur";
      scene = `Lampu kamar diredupkan. Kamu membacakan kisah ${tale} untuk ${nm}.`;
      lines = [D("{kamu}, terus gimana? Terus gimana?"), K("Sssst, matanya merem dulu."), D("Besok cerita lagi ya..."), K(`Iya. Tidur yang nyenyak, ${nm}.`)];
      break;
    }
    case "ajari":
      title = "Mengajari PR";
      scene = `${nm} menyodorkan buku PR ${pick(R, ["matematika", "IPA", "bahasa Inggris", "IPS"])} dengan muka kusut.`;
      lines = [D("{kamu}, ini susah banget. Boleh lihat jawaban di internet aja nggak?"), K("Coba pahami dulu. Nah, langkah pertamanya begini."), D("Oh! Ternyata gitu doang.")];
      break;
    case "jajan":
      title = "Uang saku";
      scene = `Kamu memberi ${nm} uang saku.`;
      lines = [D(p.age >= 13 ? "Makasih! Bisa buat beli kuota." : "Makasih! Mau beli es krim!"), K("Jangan dihabiskan semua. Sisihkan buat nabung.")];
      break;
    case "nasihat":
      title = "Nasihat";
      scene = `Kamu mengajak ${nm} ngobrol serius.`;
      lines = [K(pick(R, ["Jangan gampang percaya sama yang viral di medsos. Cek dulu.", "Jauhi judi online sama pinjol, itu jebakan.", "Hormati orang yang lebih tua, ya.", "Sekolah yang benar. Itu bekal paling berharga.", "Pilih teman yang benar. Mereka ikut menentukan jalanmu."])), D(p.age >= 13 ? pick(R, ["Iya, iya, aku tahu.", "Hmm, oke.", "Tumben serius banget."]) : "Iya, aku ingat.")];
      break;
    case "cari_muka":
      title = "Mendekati atasan";
      scene = `Kamu mengetuk ruangan ${nm} sambil membawa oleh-oleh ${pick(R, ["bakpia", "dodol Garut", "bika ambon", "pempek", "lapis legit"])}.`;
      lines = [K("Ini ada sedikit oleh-oleh, {nama}."), D("Wah, repot-repot. Ngomong-ngomong, kerjaanmu belakangan bagus."), K("Terima kasih, {kamu}. Saya akan terus berusaha.")];
      break;
    case "minta_promosi":
      title = "Minta promosi";
      break;
    case "ngopi":
      title = "Ngopi bareng rekan";
      scene = `Sore itu kamu dan ${nm} turun ke warung kopi depan kantor.`;
      lines = [D(pick(R, ["Deadline minggu ini berat ya.", "Kayaknya bakal lembur lagi nih.", "Kerjaan numpuk, gaji segitu-gitu aja."])), K("Kita bagi tugas aja biar cepat."), D("Setuju. Untung ada {kamu}.")];
      break;
    case "gosip":
      title = "Gosip kantor";
      scene = `${nm} mendekat dan berbisik ${place}.`;
      lines = [D(pick(R, ["Udah dengar belum? Katanya bakal ada efisiensi.", "Bonus tahun ini katanya dipotong.", "Si itu katanya mau resign, udah dapat tawaran di tempat lain."])), K("Serius? Tahu dari mana?"), D("Rahasia ya. Jangan bilang siapa-siapa.")];
      break;
    case "pdkt": {
      title = "PDKT";
      scene = `Malam-malam kamu dan ${nm} saling balas chat.`;
      const pair = byReg(L.pdkt, youngReg);
      lines = [D(pair[0]), K(pair[1]), D(pick(R, ["Hehe. Besok chat lagi ya.", "Oke. Tidur sana, udah malam.", "Ya udah, kabari besok ya."]))];
      break;
    }
    case "tembak":
      title = "Menyatakan perasaan";
      scene = `Kamu mengajak ${nm} ketemu ${place}. Jantungmu deg-degan.`;
      lines = [K(byReg(L.tembak_ask, me.reg)), D(o.ok ? byReg(L.tembak_yes, them.reg) : byReg(L.tembak_no, them.reg)), K(o.ok ? pick(R, ["Serius? Lega banget.", "Makasih ya. Aku senang banget."]) : pick(R, ["Oh... iya, aku ngerti.", "Nggak apa-apa. Makasih udah jujur."]))];
      break;
    case "kencan": {
      title = "Kencan";
      scene = `Kamu dan ${nm} ${pick(R, ["makan malam di kafe", "nonton bioskop sambil berbagi popcorn", "jalan-jalan di alun-alun", "lihat matahari terbenam di pantai", "naik bianglala di pasar malam", "nyobain kafe baru"])}.`;
      const pair = byReg(L.kencan, youngReg);
      lines = [D(pair[0]), K(pair[1])];
      break;
    }
    case "bulan_madu":
      title = "Bulan madu";
      scene = `Kamu dan ${nm} pergi ke pulau impian. Ombak, pasir putih, dan HP yang jarang disentuh.`;
      lines = [D("Aku masih nggak percaya kita udah nikah."), K("Aku juga."), D("Makasih ya udah milih aku.")];
      break;
    case "anak":
      title = "Program punya anak";
      scene = `Kamu dan ${nm} ngobrol serius soal menambah anggota keluarga.`;
      lines = o.ok ? [D("{nama}... aku telat. Tadi aku tes, garisnya dua."), K("Serius? Ya ampun... kita mau jadi orang tua!")] : [D("Belum rezeki bulan ini."), K("Nggak apa-apa. Kita sabar, yang penting sehat dulu.")];
      break;
    case "maaf": {
      title = "Minta maaf";
      scene = `Kamu menemui ${nm}. Suasananya masih canggung.`;
      const pair = pick(R, L.maaf);
      lines = [K(pair[0]), D(pair[1])];
      break;
    }
    case "debat": {
      title = "Bertengkar";
      scene = `Obrolan dengan ${nm} memanas gara-gara ${pick(R, ["uang", "hal kecil yang menumpuk", "omongan orang", "janji yang nggak ditepati", "HP yang terus dipegang"])}.`;
      const pair = byReg(L.debat, regOf(Math.max(s.age, p.age)));
      lines = [D(pair[0]), K(pair[1]), D("...")];
      break;
    }
    case "putus":
      title = "Putus";
      scene = `Kamu mengajak ${nm} bicara. Kalian sama-sama tahu arah obrolan ini.`;
      lines = [K("Kayaknya kita udah nggak sejalan. Mending kita udahan."), D(pick(R, ["Oke. Semoga kamu ketemu yang lebih baik.", "Kalau itu maumu... ya sudah."]))];
      break;
    case "cerai":
      title = "Bercerai";
      scene = `Di ruang sidang pengadilan, kamu dan ${nm} duduk berjauhan.`;
      lines = [D(hasKids(s) ? "Aku harap kita tetap baik demi anak-anak." : "Aku harap kita bisa pisah baik-baik."), K("Iya. Maafin aku.")];
      break;
    case "lamar":
      title = o.ok ? "Lamaran diterima" : "Lamaran";
      scene = o.ok ? `Keluargamu datang ke rumah ${nm} membawa seserahan. Setelah basa-basi panjang soal macet dan cuaca, juru bicara keluarga menyampaikan maksud kedatangan.` : `Kamu dan keluarga datang melamar ${nm}.`;
      lines = o.ok ? [D("Iya, aku mau."), K("Makasih udah mau menua bareng aku.")] : [D("Keluarga kami minta waktu untuk berpikir dulu..."), K("Kami akan menunggu.")];
      break;
    case "main_pet": case "makan_pet": case "vet":
      title = act === "vet" ? "Ke dokter hewan" : act === "makan_pet" ? "Makanan spesial" : "Main sama peliharaan";
      scene = act === "vet" ? `${nm} diperiksa dokter hewan. Dia agak gemetar di meja periksa.` : act === "makan_pet" ? `${nm} langsung lari begitu dengar bunyi wadah makanan.` : `Kamu main sama ${nm} sampai dia kecapekan.`;
      lines = [D(pick(R, ["*mengibas-ngibaskan ekor*", "*mendengkur pelan*", "*melompat kegirangan*", "*menatapmu dengan mata berbinar*"]))];
      break;
    default:
      title = "Interaksi";
      scene = o.msg ?? "";
  }
  return { title, scene, lines, result: o.msg, delta: o.relDelta ?? 0, who: { name: p.name, role: p.role, label: relLabel(s, p)?.split(" · ")[0] ?? socialLabel(p), gender: p.gender, call: them.reg === "bocil" || p.role === "peliharaan" ? short(p.name) : nm } };
}
