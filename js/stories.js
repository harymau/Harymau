// Short scenes for person interactions: setting + dialogue + outcome.
// Dialogue follows how people actually talk in Indonesia today: register depends on the
// speaker's age (bocil / Gen Z / milenial / orang tua), the relationship (sopan to elders and
// bosses, santai with peers), the city (gue–lo in Jabodetabek) and a light regional accent.
import { pick } from "./util.js";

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

/** Speech register by age. */
const regOf = (age) => (age < 12 ? "bocil" : age <= 27 ? "genz" : age <= 44 ? "milenial" : "ortu");

// Light regional accent: an opening interjection, mostly from older speakers.
const INTERJ = {
  sunda: ["Euleuh, ", "Aduh, ", "Ari kamu, "], jawa: ["Walah, ", "Lho, ", "Wis, "], minang: ["Ondeh, ", "Alah, "], batak: ["Bah, ", "Aih, "],
  betawi: ["Yaelah, ", "Busyet, "], bugis: ["Iye', ", "Astaga, "], bali: ["Beh, ", "Aduh, "], tionghoa: ["Aiya, ", "Haiya, "],
};
// Sentence-final particles that sound natural when tacked on.
const TAIL = { sunda: [" atuh.", " euy."], jawa: [" to.", " lho."], bugis: [" ji.", " mi."], betawi: [" dah.", " deh."], batak: [" kau.", ""], minang: [" yo.", ""] };

/**
 * Who says what to whom. Builds the pronouns and address terms for a speaker.
 * side: "kamu" (the player) or "dia" (the other person).
 */
function voice(s, p, side) {
  const meAge = s.age, themAge = p.age;
  const playerSpeaks = side === "kamu";
  const age = playerSpeaks ? meAge : themAge;
  // Parents keep a parental register toward their children; everyone else talks their age.
  const reg = !playerSpeaks && ["ayah", "ibu"].includes(p.role) && age >= 38 ? "ortu" : playerSpeaks && p.role === "anak" && age >= 38 ? "ortu" : regOf(age);
  const ethnic = playerSpeaks ? s.ethnic : p.ethnic ?? s.ethnic;
  const urban = URBAN.includes(s.place) || ethnic === "betawi";
  const casualRoles = ["teman", "rekan", "saudara", "gebetan", "kenalan"];
  const v = { reg, ethnic, aku: "aku", kamu: "kamu", nama: "", sopan: false };
  const role = p.role;

  if (["ayah", "ibu"].includes(role)) {
    if (playerSpeaks) Object.assign(v, { aku: "aku", kamu: parentCall(s.ethnic, role), nama: parentCall(s.ethnic, role), sopan: true });
    else Object.assign(v, { aku: parentCall(s.ethnic, role), kamu: "kamu", nama: pick(R, ["Nak", short(s.name)]) });
  } else if (role === "anak") {
    if (playerSpeaks) Object.assign(v, { aku: parentCall(s.ethnic, s.gender === "L" ? "ayah" : "ibu"), kamu: "kamu", nama: pick(R, ["Nak", short(p.name), "Dek"]) });
    else Object.assign(v, { aku: "aku", kamu: parentCall(s.ethnic, s.gender === "L" ? "ayah" : "ibu"), nama: parentCall(s.ethnic, s.gender === "L" ? "ayah" : "ibu") });
  } else if (role === "atasan") {
    if (playerSpeaks) Object.assign(v, { aku: "saya", kamu: p.gender === "L" ? "Bapak" : "Ibu", nama: `${p.gender === "L" ? "Pak" : "Bu"} ${short(p.name)}`, sopan: true });
    else Object.assign(v, { aku: "saya", kamu: "kamu", nama: short(s.name) });
  } else if (["pasangan", "pacar", "selingkuhan"].includes(role)) {
    const pet = reg === "genz" ? pick(R, ["Yang", "Ayang", "Beb", "Sayang"]) : reg === "milenial" ? pick(R, ["Sayang", "Yang", "Beb"]) : pick(R, playerSpeaks ? (s.gender === "L" ? ["Dik", "Bu"] : ["Mas", "Pak"]) : p.gender === "L" ? ["Dik", "Bu"] : ["Mas", "Pak"]);
    Object.assign(v, { aku: "aku", kamu: reg === "genz" && chance(0.3) ? "ayang" : "kamu", nama: pet });
  } else if (role === "saudara") {
    const iAmOlder = playerSpeaks ? meAge > themAge : themAge > meAge;
    const listenerGender = playerSpeaks ? p.gender : s.gender;
    const gueLo = urban && ["genz", "milenial"].includes(reg);
    Object.assign(v, { aku: gueLo ? "gue" : "aku", kamu: gueLo ? "lo" : "kamu", nama: iAmOlder ? "Dek" : elderTitle(ethnic, listenerGender) });
  } else if (casualRoles.includes(role)) {
    const gueLo = urban && ["genz", "milenial"].includes(reg);
    const listenerName = short(playerSpeaks ? p.name : s.name);
    const nick = reg === "genz" ? pick(R, [listenerName, "bestie", "bro", "cuy", "guys"].slice(0, role === "teman" ? 5 : 1)) : reg === "milenial" ? pick(R, [listenerName, "bro", "sis"]) : listenerName;
    Object.assign(v, { aku: gueLo ? "gue" : "aku", kamu: gueLo ? "lo" : "kamu", nama: ethnic === "batak" && reg !== "genz" && (playerSpeaks ? p.gender : s.gender) === "L" ? "lae" : nick });
  } else Object.assign(v, { nama: short(playerSpeaks ? p.name : s.name) });
  return v;
}

/** Fills {aku} {kamu} {nama} {topik} and adds a light regional accent for older/regional speakers. */
function speak(v, text, ctx) {
  ctx.accents ??= 0;
  let t = text.replace(/\{aku\}/g, v.aku).replace(/\{kamu\}/g, v.kamu).replace(/\{nama\}/g, v.nama).replace(/\{topik\}/g, ctx.topic);
  t = t.replace(/(^|[.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const accent = ctx.accents >= 1 ? 0 : v.reg === "ortu" ? 0.45 : v.reg === "milenial" ? 0.15 : 0.05;
  const first = t.split(/[ ,]/)[0];
  const keepCase = [v.nama, v.aku, v.kamu].some((w) => w && w[0] === w[0].toUpperCase() && first === w);
  if (!v.sopan && INTERJ[v.ethnic] && chance(accent)) { t = pick(R, INTERJ[v.ethnic]) + (keepCase ? t : t.charAt(0).toLowerCase() + t.slice(1)); ctx.accents++; }
  else if (!v.sopan && TAIL[v.ethnic] && chance(accent * 0.6) && /\.$/.test(t)) { t = t.replace(/\.$/, pick(R, TAIL[v.ethnic])); ctx.accents++; }
  return t;
}

/** Picks a line from a bank keyed by register, falling back to "umum". */
const line = (bank, reg) => pick(R, bank[reg] ?? bank.umum ?? Object.values(bank)[0]);

// ---------------------------------------------------------------------------------------------
// What people actually talk about (2020s Indonesia)
const TOPICS = {
  ayah: ["harga beras yang naik terus", "timnas yang makin sering menang", "berita PHK di pabrik sebelah", "rencana benerin atap yang bocor", "teman SMA-nya yang sudah jadi kepala dinas"],
  ibu: ["harga cabai yang lagi gila-gilaan", "info di grup WA keluarga yang belum tentu benar", "arisan dan pengajian RT", "anak tetangga yang baru nikah", "kolesterol dan asam urat"],
  saudara: ["cicilan yang belum lunas", "ortu yang makin sering sakit", "kantor yang lagi PHK", "mantannya yang tiba-tiba nge-chat", "rencana mudik bareng"],
  anak: ["Roblox dan Minecraft", "teman sekelasnya yang ulang tahun", "YouTuber idolanya", "PR matematika yang bikin pusing", "minta HP baru"],
  pasangan: ["cicilan KPR", "biaya sekolah anak yang makin mahal", "rencana liburan akhir tahun", "drama di kantor", "kapan beli mobil"],
  rekan: ["isu PHK dan efisiensi", "atasan yang suka rapat dadakan", "bonus akhir tahun", "WFH atau WFO", "kerjaan yang numpuk sebelum cuti bersama"],
  genz: ["war tiket konser yang langsung habis", "UKT yang naik lagi", "drama di TikTok", "kopi susu gula aren kekinian", "side hustle jualan online", "lowongan kerja yang minta pengalaman 5 tahun", "temannya yang kejebak judol", "mau healing ke Bali"],
  milenial: ["harga rumah yang makin nggak masuk akal", "jadi sandwich generation", "investasi reksa dana", "anak yang susah lepas dari gadget", "dana darurat", "kantor yang mau pindah ke kawasan industri"],
  ortu: ["harga kebutuhan pokok", "kesehatan di usia segini", "cucu yang makin pintar", "berita di TV", "pensiun nanti"],
};
const topicFor = (p, s) => pick(R, TOPICS[p.role] ?? TOPICS[regOf(Math.min(p.age, s.age + 5))] ?? TOPICS.milenial);

const PLACES = {
  rumah: ["di teras rumah sore-sore", "di dapur sambil nunggu nasi matang", "di ruang tamu selepas magrib", "di depan TV yang lagi nayangin sinetron"],
  luar: ["di angkringan dekat pasar", "di coffee shop kekinian", "di warmindo langganan", "di bangku taman kota", "di tongkrongan biasa"],
  kantor: ["di pantry kantor", "di ruang rapat yang sepi", "di sela-sela meeting", "saat makan siang di warteg depan kantor"],
};
const where = (p) => (["ayah", "ibu", "anak", "pasangan", "saudara"].includes(p.role) ? PLACES.rumah : ["atasan", "rekan"].includes(p.role) ? PLACES.kantor : PLACES.luar);

// ---------------------------------------------------------------------------------------------
// Dialogue banks. Keys: bocil, genz, milenial, ortu, umum (fallback).
const B = {
  ngobrol_open: {
    ortu: ["{nama}, kamu sudah dengar soal {topik}?", "{nama}, sini duduk. {aku} mau cerita soal {topik}.", "Tadi {aku} kepikiran soal {topik}, {nama}."],
    milenial: ["Eh {nama}, soal {topik} itu gimana menurut {kamu}?", "Jujur aku lagi kepikiran soal {topik} nih.", "{nama}, ngomongin {topik} yuk. Penasaran pendapat {kamu}."],
    genz: ["{nama}, {kamu} udah liat belum soal {topik}?", "Jujurly {aku} lagi overthinking soal {topik}.", "Spill dong pendapat {kamu} soal {topik}.", "Btw soal {topik}, {aku} jadi kepikiran deh."],
    bocil: ["{nama}! {nama}! Aku mau cerita soal {topik}!", "{nama}, tau nggak, temen aku katanya {topik}..."],
  },
  ngobrol_reply: {
    sopan: ["Iya, {nama}.", "Masa sih, {nama}?", "Wah, aku baru tahu.", "Iya, aku ngerti.", "Hmm, iya juga ya."],
    ortu: ["Iya, makanya harus hati-hati.", "Zaman memang sudah beda.", "Yang penting jaga kesehatan."],
    milenial: ["Iya, relate banget.", "Hadeh, sama.", "Bener, harus mulai mikir dari sekarang."],
    genz: ["Wkwk real.", "Asli, relate parah.", "Valid sih.", "Anjir, kok bisa?", "No debat."],
    bocil: ["Terus terus?", "Iya, aku juga mau!"],
  },
  ngobrol_close: {
    ortu: ["Senang {aku} bisa ngobrol begini. Sering-sering pulang ya.", "Sudah, jangan begadang. Besok kerja.", "Jangan lupa makan dan istirahat, {nama}."],
    milenial: ["Kapan-kapan ngopi lagi ya.", "Seru juga ngobrol gini, lama nggak.", "Nanti lanjut di chat ya."],
    genz: ["Gas mabar kapan-kapan.", "Seru banget sih, next ngobrol lagi ya.", "Oke deh, nanti {aku} spill lagi."],
    bocil: ["Besok main lagi ya!", "Janji ya!"],
  },
  curhat_me: {
    ortu: ["{aku} sudah tua, kadang suka kepikiran banyak hal.", "Badan sudah nggak sekuat dulu."],
    milenial: ["Jujur, aku capek. Kerja, cicilan, keluarga, semuanya numpuk.", "Rasanya hidup cuma kerja buat bayar tagihan.", "Aku ngerasa jadi sandwich generation banget."],
    genz: ["Jujurly {aku} lagi burnout parah.", "Rasanya semua orang udah sukses, {aku} masih gini-gini aja.", "{aku} overthinking terus soal masa depan.", "Lagi capek mental banget, butuh healing."],
    bocil: ["Aku dimarahin guru tadi...", "Temen aku nggak mau main sama aku."],
  },
  curhat_reply: {
    ortu: ["Pelan-pelan, {nama}. Rezeki nggak akan tertukar.", "Yang sabar ya. Banyak-banyak berdoa.", "{aku} di sini, cerita saja semuanya."],
    milenial: ["Wajar kok capek. Istirahat dulu, jangan dipaksain.", "Kamu nggak sendirian, banyak yang ngerasain hal yang sama.", "Satu-satu aja, nggak usah buru-buru."],
    genz: ["Valid banget perasaan {kamu}. Pelan-pelan aja ya.", "Jangan bandingin hidup {kamu} sama orang lain di medsos.", "Gapapa capek, yang penting jangan nyerah.", "Peluk virtual dulu."],
    bocil: ["Nanti aku bilangin ke temen aku!"],
  },
  curhat_close: { umum: ["Makasih ya, jadi lebih lega.", "Makasih udah dengerin.", "Lega banget rasanya."] },
  minta_ask: {
    sopan: ["{nama}, maaf, boleh minta sedikit uang? Lagi butuh buat keperluan.", "{nama}, {aku} lagi agak seret nih. Boleh minta sedikit?"],
    genz: ["{nama}, lagi bokek parah nih. Bantu dikit dong.", "{nama}, tanggal tua, boleh minta transferan nggak? Hehe.", "Spill rezeki dong, {nama}. Lagi kere nih."],
    milenial: ["{nama}, boleh bantu sedikit? Lagi butuh banget.", "{nama}, lagi kepepet nih, ada sedikit buat aku?"],
    bocil: ["{nama}, minta uang jajan dong!", "{nama}, aku mau beli mainan..."],
  },
  minta_yes: {
    ortu: ["Buat apa? Ya sudah, ini. Jangan boros.", "Nih. Jangan bilang-bilang kakakmu ya.", "Pakai baik-baik. Uang dicari susah."],
    milenial: ["Nih, aku transfer. Kabarin kalau udah masuk.", "Oke, tapi jangan sering-sering ya."],
    genz: ["Nih, udah {aku} TF. Jangan buat checkout yang aneh-aneh.", "Oke, udah dikirim. Lunas utang budi ya wkwk."],
    bocil: ["Nih, aku kasih uang celengan aku."],
  },
  minta_no: {
    ortu: ["Kemarin kan sudah. Belajar hemat dulu.", "Lagi nggak ada, {nama}. {aku} juga lagi pas-pasan.", "Kerja dulu yang bener."],
    milenial: ["Waduh, tanggal tua nih. Maaf ya.", "Lagi bokek juga, cicilan baru kepotong."],
    genz: ["Sorry banget, {aku} juga lagi kere.", "Duh, gajian masih lama. Maaf ya.", "{kamu} kira {aku} ATM berjalan? Wkwk. Maaf, beneran lagi nggak ada."],
    bocil: ["Nggak mau, uangku buat beli robux!"],
  },
  pinjam_ask: {
    sopan: ["{nama}, maaf sebelumnya. Boleh {aku} pinjam uang dulu? Nanti {aku} kembalikan.", "{nama}, {aku} lagi kepepet. Boleh pinjam dulu?"],
    umum: ["{nama}, boleh pinjem duit dulu? Gajian nanti langsung {aku} balikin.", "{nama}, lagi butuh banget nih. Pinjem dulu ya, janji dibalikin."],
  },
  pinjam_yes: {
    umum: ["Boleh. Tapi jangan lupa dibalikin ya, {aku} juga butuh.", "Oke, {aku} transfer. Jangan sampai kayak orang-orang yang pas ditagih malah galak ya.", "Nih. Catat ya biar nggak lupa."],
  },
  pinjam_no: {
    umum: ["Waduh, {aku} juga lagi seret.", "Maaf banget, uangku lagi diputer.", "Yang kemarin aja belum dibalikin..."],
    genz: ["Sorry banget, {aku} juga lagi kere.", "Duh, {aku} lagi nabung buat war tiket. Maaf ya."],
  },
  pdkt: {
    genz: [["Belum tidur?", "Belum, lagi mikirin seseorang."], ["Lagi apa?", "Lagi gabut. Kamu?"], ["Kok bales chatnya lama?", "Hehe, maaf tadi mager pegang HP."], ["Besok free nggak?", "Free sih. Mau ngajak ke mana?"]],
    milenial: [["Udah makan?", "Belum, kamu?"], ["Lagi sibuk?", "Nggak terlalu. Kenapa?"]],
    ortu: [["Sudah di rumah?", "Sudah. Kamu hati-hati di jalan ya."]],
  },
  tembak_ask: {
    genz: ["{nama}, jujur aku salting tiap deket kamu. Mau nggak jadi pacar aku?", "Aku nggak mau digantung terus. Kita jadian yuk?", "Jadi kita ini apa sih? Aku mau serius sama kamu."],
    milenial: ["{nama}, aku suka sama kamu. Mau jalanin bareng?", "Aku udah nggak muda lagi, aku mau serius sama kamu."],
    ortu: ["Saya ingin serius. Apa kamu bersedia?"],
  },
  tembak_yes: {
    genz: ["Aku juga suka kamu kok. Gas!", "Aaa, akhirnya nembak juga. Iya, mau!", "Kirain cuma aku yang baper."],
    milenial: ["Aku juga. Pelan-pelan kita jalanin ya.", "Iya, aku mau."],
    ortu: ["Insyaallah, saya bersedia."],
  },
  tembak_no: {
    genz: ["Maaf, aku nganggep kamu temen aja.", "Kamu terlalu baik buat aku...", "Aku lagi pengin fokus sama diri sendiri dulu."],
    milenial: ["Maaf, aku belum siap.", "Kita temenan dulu ya."],
    ortu: ["Maaf, saya belum bisa."],
  },
  kencan: {
    genz: [["Fotoin aku dong, buat story.", "Udah 20 foto, masa belum ada yang bagus?"], ["Tempatnya aesthetic banget.", "Iya, sengaja nyari yang viral di TikTok."], ["Jangan pulang dulu ya.", "Iya, mumpung belum jam malam kos."]],
    milenial: [["Akhirnya bisa keluar berdua tanpa mikirin kerjaan.", "Iya, quality time dulu."], ["Kapan-kapan ke sini lagi ya.", "Boleh, tapi gantian kamu yang traktir."]],
    ortu: [["Sudah lama kita nggak jalan berdua begini.", "Iya, dulu waktu masih pacaran sering."]],
  },
  debat: {
    genz: [["Kamu tuh red flag banget sih!", "Kamu juga toxic, ngaca dong!"], ["Kenapa sih chat aku cuma diread?", "Aku lagi sibuk, jangan overthinking terus!"]],
    milenial: [["Kamu tuh nggak pernah dengerin aku!", "Kamu juga sama aja!"], ["Uangnya ke mana lagi bulan ini?", "Kan buat kebutuhan rumah!"]],
    ortu: [["Kamu ini dikasih tahu kok ngeyel!", "Iya, iya, maaf."], ["Dari dulu nggak berubah!", "Sudahlah, capek ribut terus."]],
  },
  maaf: {
    umum: [["Aku minta maaf soal yang kemarin. Aku salah.", "Iya, aku juga terlalu emosi."], ["Maafin aku ya. Aku nggak bermaksud nyakitin.", "Udah, kita baikan aja."]],
    genz: [["Sorry banget soal kemarin, aku kebawa emosi.", "Iya gapapa, aku juga lebay kemarin."]],
  },
};

// ---------------------------------------------------------------------------------------------
/**
 * Builds a scene. `o` carries what happened: { ok, msg, relDelta }.
 * Returns { title, scene, lines: [{who, text}], result, delta, who }.
 */
export function storyFor(s, p, act, o) {
  const me = voice(s, p, "kamu");
  const them = voice(s, p, "dia");
  const ctx = { topic: topicFor(p, s) };
  const nm = ["ayah", "ibu"].includes(p.role) ? parentCall(s.ethnic, p.role) : p.role === "atasan" ? `${p.gender === "L" ? "Pak" : "Bu"} ${short(p.name)}` : short(p.name);
  const place = pick(R, where(p));
  const K = (t) => ({ who: "kamu", text: speak(me, t, ctx) });
  const D = (t) => ({ who: "dia", text: speak(them, t, ctx) });
  const askReg = me.sopan ? "sopan" : me.reg;
  let title = "", scene = "", lines = [];
  switch (act) {
    case "ngobrol":
      title = "Ngobrol santai";
      scene = `Kamu dan ${nm} ngobrol ${place}. Obrolan nyambung ke soal ${ctx.topic}.`;
      lines = [D(line(B.ngobrol_open, them.reg)), K(line(B.ngobrol_reply, me.sopan ? "sopan" : me.reg)), D(line(B.ngobrol_close, them.reg))];
      break;
    case "curhat":
      title = "Curhat";
      scene = `Malam itu kamu cerita panjang ke ${nm} ${place}.`;
      lines = [K(line(B.curhat_me, me.reg)), D(line(B.curhat_reply, them.reg)), K(line(B.curhat_close, me.reg))];
      break;
    case "ajak":
      title = "Makan bareng";
      scene = `Kamu ngajak ${nm} makan ${pick(R, ["mie gacoan level 3", "bakso urat di ujung gang", "nasi padang lauk rendang", "seblak ceker", "pecel lele kaki lima", "ayam geprek sambal bawang", "sate padang dekat stasiun"])}. Kamu yang bayar.`;
      lines = them.reg === "genz" ? [D(pick(R, ["Anjir, ditraktir! Makasih bestie.", "Wah, tumben banget. Lagi gajian ya?", "Makan dulu, diet besok aja."])), K(pick(R, ["Santuy, sekali-sekali.", "Gas, habisin.", "Next gantian ya wkwk."]))]
        : them.reg === "ortu" ? [D(pick(R, ["Wah, repot-repot. Kan bisa masak di rumah.", "Enak ini. Tapi jangan sering-sering jajan, mending ditabung.", "Makasih ya, {nama}."])), K("Sekali-sekali, " + me.kamu + ".")]
        : [D(pick(R, ["Wah, makasih ya.", "Enak banget, pantes rame.", "Lain kali gantian aku yang traktir."])), K("Santai aja.")];
      break;
    case "hadiah":
      title = "Memberi hadiah";
      scene = `Kamu nyerahin bingkisan ke ${nm}${them.reg === "genz" ? ", dibungkus rapi kayak paket unboxing" : ""}.`;
      lines = [D(line({ genz: ["Hah, buat aku? Sumpah?", "Kok tau sih aku lagi pengen ini!", "Aaa, terharu."], ortu: ["Ya ampun, repot-repot amat.", "Kok pakai beli-beli segala."], umum: ["Wah, makasih banget!", "Repot-repot amat."] }, them.reg)), K("Semoga suka ya."), D(them.reg === "genz" ? "Suka banget! Nanti aku upload di story." : "Suka. Makasih ya.")];
      break;
    case "kasih_uang":
      title = "Memberi uang";
      scene = `Kamu nyelipin amplop ke tangan ${nm}.`;
      lines = [D(line({ ortu: ["Eh, nggak usah, simpan buat kamu saja.", "Lho, ini buat apa?"], genz: ["Eh serius? Jadi nggak enak.", "Buat apaan nih?"], umum: ["Aduh, nggak usah repot.", "Ini buat apa?"] }, them.reg)), K(pick(R, ["Udah, pakai aja buat keperluan.", "Buat jajan. Jangan ditolak."])), D(them.reg === "ortu" ? "Semoga rezekimu makin lancar, {nama}." : "Makasih banyak ya. Semoga rezekinya lancar.")];
      break;
    case "minta_uang":
      title = "Minta uang";
      scene = `Kamu mendekati ${nm}, berusaha kelihatan santai.`;
      lines = [K(line(B.minta_ask, askReg)), o.ok ? D(line(B.minta_yes, them.reg)) : D(line(B.minta_no, them.reg)), K(o.ok ? pick(R, ["Makasih banyak!", "Nanti aku ganti kalau udah ada rezeki."]) : pick(R, ["Iya, nggak apa-apa...", "Oke deh, paham kok."]))];
      break;
    case "pinjam":
      title = "Pinjam uang";
      scene = `Dengan agak sungkan kamu chat ${nm}.`;
      lines = [K(line(B.pinjam_ask, askReg)), o.ok ? D(line(B.pinjam_yes, them.reg)) : D(line(B.pinjam_no, them.reg)), K(o.ok ? "Pasti. Janji." : "Oh iya, nggak apa-apa.")];
      break;
    case "bayar":
      title = "Melunasi utang";
      scene = `Kamu transfer ke ${nm} lalu kirim bukti transfernya.`;
      lines = [K("Udah aku transfer ya, lunas. Makasih banget udah nolong waktu itu."), D(them.reg === "genz" ? "Wih, nggak nyangka secepet ini. Respect!" : "Wah, makasih. Kamu memang bisa dipercaya.")];
      break;
    case "pijat":
      title = "Memijat orang tua";
      scene = `${nm} ngeluh pundaknya pegal habis ${pick(R, ["nyuci", "dari sawah", "seharian di pasar", "kerja bakti"])}. Kamu ambil minyak kayu putih dan mulai mijit.`;
      lines = [D("Aduh, enak... pinter kamu, {nama}."), K(`${me.kamu} jangan kerja terlalu berat.`), D("Namanya orang tua. Lihat kamu sehat saja sudah senang.")];
      break;
    case "liburan_bareng":
      title = "Liburan bersama";
      scene = `Kamu ngajak ${nm} liburan. Tiga hari tanpa notifikasi grup kantor.`;
      lines = [D(line({ genz: ["Spot fotonya bagus banget, wajib upload.", "Akhirnya healing juga!"], ortu: ["Sudah lama nggak jalan-jalan begini.", "Pemandangannya bagus, kayak di kalender."], umum: ["Seru banget, makasih udah ngajak.", "Kita harus sering-sering kayak gini."] }, them.reg)), K("Kita harus sering-sering begini."), D("Iya. Makasih ya.")];
      break;
    case "main":
      if (p.role === "anak") {
        title = "Main bareng anak";
        scene = `Kamu nemenin ${nm} main ${pick(R, ["Roblox bareng", "layangan di lapangan", "lego di ruang tengah", "sepeda keliling kompleks", "petak umpet"])}.`;
        lines = [D(`${them.nama}, sekali lagi! Sekali lagiii!`), K("Oke, tapi habis ini mandi ya."), D("Yeay!")];
      } else {
        title = "Nongkrong bareng";
        scene = `Kamu dan ${nm} ${pick(R, ["mabar Mobile Legends sampai lupa waktu", "nongkrong di angkringan", "nobar timnas", "keliling naik motor cari jajanan"])}.`;
        lines = [D(line({ genz: ["Gas sekali lagi, kali ini pasti menang.", "Anjay, seru banget sih.", "Kapan-kapan kita gini lagi ya."], umum: ["Kayak zaman dulu ya.", "Seru juga, udah lama nggak gini."] }, them.reg)), K(line({ genz: ["Gas!", "Real, harus sering-sering."], umum: ["Iya, kangen juga."] }, me.reg))];
      }
      break;
    case "dongeng": {
      const tale = pick(R, ["Malin Kundang", "Timun Mas", "Sangkuriang", "Bawang Merah Bawang Putih", "Si Kancil", "Keong Mas", "Danau Toba", "Roro Jonggrang"]);
      title = "Dongeng sebelum tidur";
      scene = `Lampu kamar diredupin. Kamu bacain kisah ${tale} buat ${nm}.`;
      lines = [D(`${them.nama}, terus gimana? Terus gimana?`), K("Sssst, matanya merem dulu."), D("Besok cerita lagi ya..."), K(`Iya. Bobo yang nyenyak, ${nm}.`)];
      break;
    }
    case "ajari":
      title = "Ngajarin PR";
      scene = `${nm} nyodorin buku PR ${pick(R, ["matematika", "IPA", "bahasa Inggris", "IPS"])} dengan muka kusut.`;
      lines = [D(`${them.nama}, ini susah bangeet. Boleh liat jawaban di Google aja nggak?`), K("Jangan, coba pahami dulu. Nah, langkah pertamanya begini."), D("Oooh! Ternyata gitu doang!")];
      break;
    case "jajan":
      title = "Uang saku";
      scene = `Kamu ngasih ${nm} uang saku.`;
      lines = [D(p.age >= 13 ? "Makasih! Bisa buat top up game." : "Makasih! Mau beli es krim!"), K("Jangan dihabisin semua. Sisihin buat nabung.")];
      break;
    case "nasihat":
      title = "Nasihat";
      scene = `Kamu ngajak ${nm} ngobrol serius.`;
      lines = [K(pick(R, ["Jangan gampang percaya sama yang viral di medsos, cek dulu.", "Jauhin judol sama pinjol, itu jebakan.", "Hormati orang yang lebih tua, ya.", "Sekolah yang bener, itu bekal paling berharga.", "Pilih temen yang bener, mereka nentuin jalanmu."])), D(p.age >= 13 ? pick(R, ["Iya, iya, aku tau.", "Hmm, oke.", "Tumben serius banget."]) : "Iya, aku inget.")];
      break;
    case "cari_muka":
      title = "Dekati atasan";
      scene = `Kamu ngetok ruangan ${nm} sambil bawa oleh-oleh ${pick(R, ["bakpia Pathok", "dodol Garut", "bika ambon", "pempek Palembang", "lapis legit"])}.`;
      lines = [K("Ini ada sedikit oleh-oleh, {nama}."), D("Wah, repot-repot. Ngomong-ngomong, kerjaanmu belakangan bagus."), K("Terima kasih, saya akan terus berusaha.")];
      break;
    case "minta_promosi":
      title = "Minta promosi";
      break;
    case "ngopi":
      title = "Ngopi bareng rekan";
      scene = `Sore itu kamu dan ${nm} turun ke warung kopi depan kantor.`;
      lines = [D(line({ genz: ["Deadline minggu ini gila sih, {aku} mau resign rasanya wkwk.", "Kerjaan numpuk, gaji segitu-gitu aja."], umum: ["Deadline minggu ini berat ya.", "Kayaknya bakal lembur lagi nih."] }, them.reg)), K("Kita bagi tugas aja biar cepet."), D("Setuju. Untung ada {kamu}.")];
      break;
    case "gosip":
      title = "Gosip kantor";
      scene = `${nm} mendekat dan berbisik ${place}.`;
      lines = [D(pick(R, ["Udah denger belum? Katanya bakal ada efisiensi.", "Bonus tahun ini katanya dipotong.", "Si itu katanya mau resign, udah dapet offering."])), K("Serius? Tau dari mana?"), D("Rahasia ya. Jangan bilang siapa-siapa.")];
      break;
    case "pdkt": {
      title = "PDKT";
      scene = `Malam-malam kamu dan ${nm} saling bales chat.`;
      const pair = line(B.pdkt, regOf(Math.min(s.age, p.age)));
      lines = [D(pair[0]), K(pair[1]), D(them.reg === "genz" ? "Hehe, oke. Jangan ghosting ya." : "Oke, besok kabarin ya.")];
      break;
    }
    case "tembak":
      title = "Nembak";
      scene = `Kamu ngajak ${nm} ketemu ${place}. Jantungmu deg-degan parah.`;
      lines = [K(line(B.tembak_ask, me.reg)), D(o.ok ? line(B.tembak_yes, them.reg) : line(B.tembak_no, them.reg)), K(o.ok ? pick(R, ["Serius? Ya ampun, lega banget.", "Mulai hari ini kita official ya."]) : pick(R, ["Oh... iya, aku ngerti.", "Gapapa, makasih udah jujur."]))];
      break;
    case "kencan": {
      title = "Kencan";
      scene = `Kamu dan ${nm} ${pick(R, ["dinner di kafe rooftop", "nonton bioskop sambil berbagi popcorn", "jalan-jalan di alun-alun", "lihat sunset di pantai", "naik bianglala pasar malam", "nyobain kafe yang lagi viral"])}.`;
      const pair = line(B.kencan, regOf(Math.min(s.age, p.age)));
      lines = [D(pair[0]), K(pair[1])];
      break;
    }
    case "bulan_madu":
      title = "Bulan madu";
      scene = `Kamu dan ${nm} terbang ke pulau impian. Ombak, pasir putih, dan HP dimatikan.`;
      lines = [D("Aku masih nggak percaya kita udah nikah."), K("Ini baru awal cerita kita."), D("Selamanya ya.")];
      break;
    case "anak":
      title = "Program punya anak";
      scene = `Kamu dan ${nm} ngobrol serius soal nambah anggota keluarga.`;
      lines = o.ok ? [D("{nama}... aku telat. Tadi aku cek, garisnya dua."), K("Serius? Ya ampun... kita mau jadi orang tua!")] : [D("Belum rezeki bulan ini."), K("Gapapa. Kita sabar, yang penting sehat dulu.")];
      break;
    case "maaf": {
      title = "Minta maaf";
      scene = `Kamu nemuin ${nm}. Suasananya masih canggung.`;
      const pair = line(B.maaf, me.reg);
      lines = [K(pair[0]), D(pair[1])];
      break;
    }
    case "debat": {
      title = "Bertengkar";
      scene = `Obrolan sama ${nm} memanas gara-gara ${pick(R, ["uang", "hal sepele yang numpuk", "omongan orang", "janji yang nggak ditepati", "HP yang terus dipegang"])}.`;
      const pair = line(B.debat, regOf(Math.max(s.age, p.age)));
      lines = [D(pair[0]), K(pair[1]), D("...")];
      break;
    }
    case "putus":
      title = "Putus";
      scene = `Kamu ngajak ${nm} ngomong. Kalian sama-sama tahu arah obrolan ini.`;
      lines = [K(me.reg === "genz" ? "Kayaknya kita udah nggak sefrekuensi. Mending kita udahan." : "Kayaknya kita lebih baik jalan masing-masing."), D(them.reg === "genz" ? "Oke. Semoga kamu nemu yang lebih baik. Jangan chat aku lagi." : "Kalau itu maumu... semoga kamu bahagia.")];
      break;
    case "cerai":
      title = "Bercerai";
      scene = `Di ruang sidang pengadilan, kamu dan ${nm} duduk berjauhan.`;
      lines = [D("Aku harap kita tetap baik demi anak-anak."), K("Iya. Maafin aku.")];
      break;
    case "lamar":
      title = o.ok ? "Lamaran diterima" : "Lamaran";
      scene = o.ok ? `Keluargamu datang ke rumah ${nm} bawa seserahan. Setelah basa-basi panjang soal macet dan cuaca, juru bicara keluarga menyampaikan maksud kedatangan.` : `Kamu dan keluarga datang melamar ${nm}.`;
      lines = o.ok ? [D("Bismillah, aku mau."), K("Makasih udah mau menua bareng aku.")] : [D("Keluarga kami minta waktu buat mikir dulu..."), K("Kami akan menunggu.")];
      break;
    case "main_pet": case "makan_pet": case "vet":
      title = act === "vet" ? "Ke dokter hewan" : act === "makan_pet" ? "Makanan spesial" : "Main sama peliharaan";
      scene = act === "vet" ? `${nm} diperiksa dokter hewan. Dia agak gemetar di meja periksa.` : act === "makan_pet" ? `${nm} langsung lari begitu dengar bunyi wadah makanan.` : `Kamu main sama ${nm} sampai dia kecapekan.`;
      lines = [D(pick(R, ["*ngibas-ngibasin ekor*", "*mendengkur pelan*", "*lompat kegirangan*", "*natap kamu dengan mata berbinar*"]))];
      break;
    default:
      title = "Interaksi";
      scene = o.msg ?? "";
  }
  return { title, scene, lines, result: o.msg, delta: o.relDelta ?? 0, who: { name: p.name, role: p.role, gender: p.gender, call: them.reg === "bocil" || p.role === "peliharaan" ? short(p.name) : nm } };
}
