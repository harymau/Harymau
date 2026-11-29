// Legacy and meta-progression: character profile & status, will and inheritance, family tree,
// lifetime statistics, achievements, life challenges and the epithet ("julukan") a life earns.
// Everything here reads the game state; cross-life progress is stored by the UI.
import { EDU_LABEL, EDU_RANK } from "./data.js";
import { netWorth, people, totalDebt, TRAIT_LABEL } from "./core.js";
import { rupiah } from "./util.js";

const fmt = rupiah;
const worth = (s) => netWorth(s);
const kidsOf = (s) => s.people.filter((p) => p.role === "anak");
const L = (s) => s.lifeStats ?? {};
const F = (s) => s.flags ?? {};

// ============================ Status ============================
export function socialClass(s) {
  const w = worth(s);
  const n = s.stats.nama;
  if (w >= 50e9 || (w >= 10e9 && n >= 70)) return "Elite / konglomerat";
  if (w >= 5e9) return "Kelas atas";
  if (w >= 500e6) return "Menengah ke atas";
  if (w >= 50e6) return "Menengah";
  if (w >= -20e6) return "Menengah ke bawah";
  return "Terlilit utang";
}

export function mentalState(s) {
  const b = s.stats.bahagia;
  if (s.mental?.name) return s.mental.name;
  return b >= 80 ? "Sangat bahagia" : b >= 60 ? "Stabil" : b >= 40 ? "Sering cemas" : b >= 20 ? "Stres berat" : "Butuh pertolongan";
}

/** All the status lines of the profile page. */
export function statusLines(s) {
  const sp = people(s, "pasangan")[0];
  const pc = people(s, "pacar")[0];
  const exes = s.people.filter((p) => p.role === "mantan").length;
  const habits = Object.entries(s.habits ?? {}).filter(([, v]) => v >= 30).map(([k, v]) => `${k === "rokok" ? "rokok" : k === "miras" ? "alkohol" : k} ${v}/100`);
  const kids = kidsOf(s).filter((k) => k.alive);
  const crime = s.prison ? `Sedang di lapas (${s.prison.lapas})` : s.flags?.buron ? "Buron" : (s.records ?? []).length ? `${s.records.length} catatan kriminal` : "Bersih (SKCK aman)";
  return [
    ["Kesehatan", s.sick ? `Sakit: ${s.sick.name}` : (s.chronic ?? []).length ? `Penyakit kronis: ${s.chronic.join(", ")}` : s.stats.sehat >= 70 ? "Bugar" : s.stats.sehat >= 40 ? "Kurang fit" : "Lemah"],
    ["Kondisi mental", mentalState(s)],
    ["Kecanduan", habits.length ? habits.join(", ") : "Tidak ada"],
    ["Status hukum", crime],
    ["Kelas sosial", socialClass(s)],
    ["Kekayaan bersih", fmt(worth(s))],
    ["Pekerjaan", s.job ? `${s.job.title} (${fmt(s.job.salary)}/bln)` : s.pension ? "Pensiunan" : s.edu.current ? "Pelajar/mahasiswa" : (s.businesses ?? []).length ? "Pengusaha" : "Tidak bekerja"],
    ["Pendidikan", EDU_LABEL[s.edu.level] ?? "-"],
    ["Hubungan", sp ? `Menikah dengan ${sp.name}` : pc ? `Pacaran dengan ${pc.name}` : exes ? `Lajang (${exes} mantan)` : "Lajang"],
    ["Keluarga", `${kids.length} anak, ${people(s, "saudara").length} saudara kandung, orang tua ${people(s, "ayah", "ibu").length ? "masih ada" : "sudah tiada"}`],
    ["Kewarganegaraan", s.citizenship ?? "WNI"],
  ];
}

export function traitLines(s) {
  return Object.entries(TRAIT_LABEL).map(([k, l]) => [k, l, s.traits?.[k] ?? 50]);
}

// ============================ Lifetime statistics ============================
export function lifeStatLines(s) {
  const l = L(s);
  return [
    ["Total penghasilan seumur hidup", fmt(l.earned ?? 0)],
    ["Kekayaan tertinggi", fmt(l.maxWorth ?? 0)],
    ["Pekerjaan yang pernah dijalani", l.jobs ?? 0],
    ["Promosi", l.promotions ?? 0],
    ["Pacar / pasangan", l.partners ?? 0],
    ["Pernikahan", l.marriages ?? 0],
    ["Anak", kidsOf(s).length],
    ["Liburan", l.trips ?? 0],
    ["Kejahatan dilakukan", l.crimes ?? 0],
    ["Masuk penjara", l.jailed ?? 0],
    ["Pengikut medsos tertinggi", (l.maxFollowers ?? 0).toLocaleString("id-ID")],
    ["Bisnis yang pernah dibuka", l.businesses ?? 0],
    ["Barang dibeli", l.items ?? 0],
    ["Prestasi sekolah", s.school?.achievements?.length ?? 0],
  ];
}

// ============================ Will & inheritance ============================
export const WILL_OPTIONS = [
  ["rata", "Dibagi rata ke semua anak (pasangan dapat seperempat)"],
  ["sulung", "Sebagian besar untuk anak sulung"],
  ["amal", "30% disumbangkan, sisanya dibagi rata"],
];

/** Splits the estate according to the will. Returns [{ id, name, share }]. */
export function estateShares(s) {
  const kids = kidsOf(s).filter((k) => k.alive).sort((a, b) => b.age - a.age);
  const sp = people(s, "pasangan")[0];
  let total = Math.max(0, worth(s));
  const will = s.will?.type ?? "rata";
  const out = [];
  if (will === "amal") total = Math.round(total * 0.7);
  if (sp && kids.length) { out.push({ id: sp.id, name: sp.name, share: Math.round(total / 4) }); total -= Math.round(total / 4); }
  else if (sp) { out.push({ id: sp.id, name: sp.name, share: total }); return out; }
  if (!kids.length) return out;
  if (will === "sulung" && kids.length > 1) {
    out.push({ id: kids[0].id, name: kids[0].name, share: Math.round(total * 0.6) });
    const rest = Math.round((total * 0.4) / (kids.length - 1));
    kids.slice(1).forEach((k) => out.push({ id: k.id, name: k.name, share: rest }));
  } else kids.forEach((k) => out.push({ id: k.id, name: k.name, share: Math.round(total / kids.length) }));
  return out;
}

// ============================ Family tree ============================
export function familyTree(s) {
  const alive = (p) => (p.alive ? "" : " (alm.)");
  const row = (roles) => s.people.filter((p) => roles.includes(p.role)).map((p) => ({ id: p.id, name: p.name + alive(p), role: p.role, age: p.age, gender: p.gender }));
  return {
    ancestors: s.dynasty?.lineage ?? [],
    grand: row(["kakek", "nenek"]),
    parents: row(["ayah", "ibu"]),
    uncles: row(["paman", "bibi"]),
    self: { name: s.name, age: s.age, gender: s.gender },
    siblings: row(["saudara"]),
    cousins: row(["sepupu"]),
    spouse: row(["pasangan"]),
    kids: row(["anak"]),
    grandkids: row(["cucu"]),
  };
}

// ============================ Epithet (julukan) ============================
const EPITHETS = [
  ["sultan", "Sultan", "Meninggal dengan kekayaan di atas Rp 50 miliar", (s) => worth(s) >= 50e9],
  ["miliarder", "Miliarder", "Kekayaan di atas Rp 1 miliar", (s) => worth(s) >= 1e9],
  ["presiden", "Bapak/Ibu Bangsa", "Pernah menjabat presiden", (s) => F(s).office === "presiden"],
  ["pejabat", "Pejabat", "Pernah menjabat kepala daerah atau anggota dewan", (s) => !!F(s).office],
  ["bintang", "Bintang Terkenal", "Ketenaran di atas 80", (s) => (s.traits?.ketenaran ?? 0) >= 80],
  ["penjahat", "Penjahat Kambuhan", "Masuk penjara tiga kali atau lebih", (s) => (L(s).jailed ?? 0) >= 3],
  ["bos", "Raja Bisnis", "Punya tiga bisnis atau lebih sekaligus", (s) => (s.businesses ?? []).length >= 3],
  ["profesor", "Profesor", "Lulus S3", (s) => s.edu.level === "s3"],
  ["dokter", "Pak/Bu Dokter", "Bekerja sebagai dokter", (s) => /dokter/i.test(s.job?.title ?? F(s).lastJob ?? "")],
  ["keluarga", "Orang Tua Teladan", "Punya 4 anak atau lebih dan dekat dengan semuanya", (s) => kidsOf(s).length >= 4 && kidsOf(s).every((k) => k.rel >= 70)],
  ["playboy", "Si Hati Rapuh", "Lima mantan atau lebih", (s) => s.people.filter((p) => p.role === "mantan").length >= 5],
  ["perantau", "Anak Rantau", "Merantau dan sukses (kekayaan > Rp 500 juta)", (s) => !!F(s).rantau && worth(s) >= 500e6],
  ["panjang_umur", "Sesepuh", "Hidup sampai 95 tahun", (s) => s.age >= 95],
  ["muda", "Pergi Terlalu Cepat", "Meninggal sebelum 30 tahun", (s) => s.age < 30],
  ["dermawan", "Si Dermawan", "Karma di atas 85", (s) => (s.traits?.karma ?? 50) >= 85],
  ["licik", "Si Licik", "Karma di bawah 15", (s) => (s.traits?.karma ?? 50) <= 15],
  ["sarjana", "Sarjana", "Lulus S1", (s) => (EDU_RANK[s.edu.level] ?? 0) >= 4],
  ["kembang", "Kembang Desa", "Penampilan di atas 90", (s) => s.stats.penampilan >= 90],
  ["utang", "Raja Utang", "Meninggal dengan utang lebih dari Rp 100 juta", (s) => totalDebt(s) > 100e6],
  ["sederhana", "Hidup Sederhana", "Kehidupan yang biasa saja, dan itu cukup", () => true],
];
export const EPITHET_LIST = EPITHETS.map(([id, label, desc]) => ({ id, label, desc }));
export function epithet(s) {
  const e = EPITHETS.find(([, , , ok]) => ok(s));
  return { id: e[0], label: e[1], desc: e[2] };
}

// ============================ Achievements ============================
/** [id, category, label, description, check(state), hidden?] — checked every year and at death. */
const ACH = [
  ["lahir", "Kehidupan", "Halo Dunia", "Memulai kehidupan pertama", () => true],
  ["umur70", "Kehidupan", "Panjang Umur", "Mencapai usia 70", (s) => s.age >= 70],
  ["umur100", "Kehidupan", "Satu Abad", "Mencapai usia 100", (s) => s.age >= 100],
  ["sehat", "Kehidupan", "Badan Baja", "Kesehatan 100 di atas usia 40", (s) => s.age >= 40 && s.stats.sehat >= 100],
  ["bahagia", "Kehidupan", "Hidup Tenang", "Kebahagiaan 100", (s) => s.stats.bahagia >= 100],
  ["generasi2", "Kehidupan", "Penerus", "Melanjutkan hidup sebagai anakmu", (s) => (s.dynasty?.generation ?? 1) >= 2],
  ["generasi4", "Kehidupan", "Dinasti", "Mencapai generasi ke-4", (s) => (s.dynasty?.generation ?? 1) >= 4],
  ["sarjana", "Pendidikan", "Wisuda!", "Lulus S1", (s) => (EDU_RANK[s.edu.level] ?? 0) >= 4],
  ["magister", "Pendidikan", "Magister", "Lulus S2", (s) => (EDU_RANK[s.edu.level] ?? 0) >= 5],
  ["doktor", "Pendidikan", "Doktor", "Lulus S3", (s) => s.edu.level === "s3"],
  ["beasiswa", "Pendidikan", "Penerima Beasiswa", "Kuliah gratis lewat beasiswa", (s) => !!F(s).beasiswa],
  ["juara", "Pendidikan", "Juara Sekolah", "Punya 3 prestasi sekolah", (s) => (s.school?.achievements?.length ?? 0) >= 3],
  ["kerja", "Karier", "Gajian Pertama", "Mendapat pekerjaan", (s) => (L(s).jobs ?? 0) >= 1],
  ["manajer", "Karier", "Naik Pangkat", "Mendapat promosi tiga kali", (s) => (L(s).promotions ?? 0) >= 3],
  ["ceo", "Karier", "Kursi Puncak", "Menjadi direktur utama / CEO", (s) => /CEO|direktur utama/i.test(s.job?.title ?? "")],
  ["bintang_film", "Karier", "Bintang Layar Lebar", "Membintangi film", (s) => (L(s).films ?? 0) >= 1],
  ["album", "Karier", "Rilis Album", "Merilis album musik", (s) => (L(s).albums ?? 0) >= 1],
  ["juta_rp", "Kekayaan", "Tabungan Pertama", "Punya kekayaan Rp 100 juta", (s) => worth(s) >= 100e6],
  ["miliar", "Kekayaan", "Miliarder", "Punya kekayaan Rp 1 miliar", (s) => worth(s) >= 1e9],
  ["triliun", "Kekayaan", "Triliuner", "Punya kekayaan Rp 1 triliun", (s) => worth(s) >= 1e12],
  ["landlord", "Kekayaan", "Juragan Kos", "Menyewakan tiga properti", (s) => (s.properties ?? []).filter((p) => p.tenant).length >= 3],
  ["nikah", "Hubungan", "Sah!", "Menikah", (s) => (L(s).marriages ?? 0) >= 1],
  ["setia", "Hubungan", "Sehidup Semati", "Menikah 40 tahun dengan orang yang sama", (s) => (people(s, "pasangan")[0]?.married ?? 0) >= 40],
  ["mantan5", "Hubungan", "Banyak Kisah", "Punya 5 mantan", (s) => s.people.filter((p) => p.role === "mantan").length >= 5],
  ["sahabat", "Sosial", "Sahabat Sejati", "Punya sahabat", (s) => s.people.some((p) => p.bestie && p.alive)],
  ["populer", "Sosial", "Idola Sekolah", "Popularitas sekolah 85+", (s) => (s.school?.fame ?? 0) >= 85],
  ["seleb", "Sosial", "Selebritas", "Ketenaran 80+", (s) => (s.traits?.ketenaran ?? 0) >= 80],
  ["sejutaa", "Sosial", "Sejuta Pengikut", "1 juta pengikut medsos", (s) => (s.social?.followers ?? 0) >= 1e6],
  ["anak3", "Keluarga", "Rumah Ramai", "Punya 3 anak", (s) => kidsOf(s).length >= 3],
  ["cucu", "Keluarga", "Momong Cucu", "Punya cucu", (s) => s.people.some((p) => p.role === "cucu") || (F(s).cucu ?? 0) >= 1],
  ["adopsi", "Keluarga", "Hati Seluas Samudra", "Mengadopsi anak", (s) => kidsOf(s).some((k) => k.adopted)],
  ["napi", "Kriminal", "Masuk Bui", "Pernah dipenjara", (s) => (L(s).jailed ?? 0) >= 1],
  ["kabur", "Kriminal", "Lolos dari Lapas", "Berhasil kabur dari penjara", (s) => !!F(s).escaped],
  ["bos_geng", "Kriminal", "Bos Besar", "Memimpin organisasi kriminal", (s) => s.gang?.rank === "bos", true],
  ["koleksi_mobil", "Koleksi", "Kolektor Mobil", "Punya 3 kendaraan", (s) => (s.vehicles ?? []).length >= 3],
  ["koleksi_seni", "Koleksi", "Kurator", "Punya 3 karya seni atau barang antik", (s) => (s.collection ?? []).length >= 3],
  ["jet", "Koleksi", "Langit Milikku", "Punya jet pribadi", (s) => (s.vehicles ?? []).some((v) => v.id === "jet")],
  ["presiden", "Kehidupan", "RI 1", "Menjadi presiden", (s) => F(s).office === "presiden", true],
  ["astronot", "Karier", "Menembus Langit", "Pergi ke luar angkasa", (s) => !!F(s).space, true],
  ["sutradara", "Karier", "Di Balik Layar", "Menyutradarai film laris", (s) => (L(s).hitFilms ?? 0) >= 1, true],
];
export const ACHIEVEMENTS = ACH.map(([id, cat, label, desc, , hidden]) => ({ id, cat, label, desc, hidden: !!hidden }));
/** Ids of achievements this life satisfies right now (lives edited in Director mode don't count). */
export function checkAchievements(s) {
  if (s.flags?.sutradara) return [];
  return ACH.filter(([, , , , ok]) => { try { return ok(s); } catch { return false; } }).map(([id]) => id);
}

// ============================ Challenges ============================
/** Each challenge has several goals; all must hold at some point in one life. */
export const CHALLENGES = [
  { id: "dari_nol", label: "Dari Nol", desc: "Lahir dari keluarga sederhana, lalu jadi miliarder lewat bisnis sendiri.", goals: [["Orang tua berpenghasilan kecil", (s) => (F(s).poorStart ?? false)], ["Punya bisnis", (s) => (s.businesses ?? []).length > 0], ["Kekayaan Rp 1 miliar", (s) => worth(s) >= 1e9]] },
  { id: "anak_rantau", label: "Anak Rantau", desc: "Merantau, kerja kantoran, dan pulang kampung membangun rumah.", goals: [["Merantau", (s) => !!F(s).rantau], ["Punya pekerjaan formal", (s) => !!s.job && !s.job.informal], ["Punya rumah", (s) => (s.assets ?? []).some((a) => a.id === "rumah") || (s.properties ?? []).length > 0]] },
  { id: "keluarga_cemara", label: "Keluarga Cemara", desc: "Menikah, punya 3 anak, dan tidak pernah bercerai.", goals: [["Menikah", (s) => !!people(s, "pasangan")[0]], ["3 anak", (s) => kidsOf(s).length >= 3], ["Tidak pernah cerai", (s) => !F(s).divorced]] },
  { id: "pns_teladan", label: "Abdi Negara", desc: "Jadi ASN, naik pangkat dua kali, dan pensiun dengan tenang.", goals: [["Jadi ASN/aparat", (s) => /ASN|Polri|TNI|PPPK|pajak/i.test(s.job?.title ?? F(s).lastJob ?? "")], ["Dua kali promosi", (s) => (L(s).promotions ?? 0) >= 2], ["Pensiun", (s) => !!s.pension || !!F(s).retired]] },
  { id: "seleb", label: "Mimpi Jadi Artis", desc: "Membintangi film, merilis album, dan punya sejuta pengikut.", goals: [["Main film", (s) => (L(s).films ?? 0) >= 1], ["Rilis album", (s) => (L(s).albums ?? 0) >= 1], ["Sejuta pengikut", (s) => (s.social?.followers ?? 0) >= 1e6]] },
  { id: "pejabat", label: "Jalan Politik", desc: "Masuk partai, menang pemilu, dan menjabat kepala daerah.", goals: [["Anggota partai", (s) => !!s.politics?.party], ["Menang pemilu", (s) => (L(s).wins ?? 0) >= 1], ["Kepala daerah", (s) => ["bupati", "gubernur", "presiden"].includes(F(s).office)]] },
  { id: "tobat", label: "Jalan Pulang", desc: "Pernah dipenjara, lalu bebas dan hidup lurus dengan karma tinggi.", goals: [["Pernah dipenjara", (s) => (L(s).jailed ?? 0) >= 1], ["Sudah bebas", (s) => (L(s).jailed ?? 0) >= 1 && !s.prison], ["Karma 75+", (s) => (s.traits?.karma ?? 50) >= 75]] },
  { id: "sultan_properti", label: "Juragan Properti", desc: "Punya 5 properti, 3 di antaranya disewakan.", goals: [["5 properti", (s) => (s.properties ?? []).length >= 5], ["3 disewakan", (s) => (s.properties ?? []).filter((p) => p.tenant).length >= 3]] },
  { id: "cendekia", label: "Cendekia", desc: "Juara di sekolah, dapat beasiswa, lalu lulus S3.", goals: [["Prestasi sekolah", (s) => (s.school?.achievements?.length ?? 0) >= 1], ["Beasiswa", (s) => !!F(s).beasiswa], ["Lulus S3", (s) => s.edu.level === "s3"]] },
  { id: "dinasti", label: "Dinasti", desc: "Lanjutkan keluarga sampai generasi ketiga dengan kekayaan Rp 5 miliar.", goals: [["Generasi ke-3", (s) => (s.dynasty?.generation ?? 1) >= 3], ["Kekayaan Rp 5 miliar", (s) => worth(s) >= 5e9]] },
  { id: "sehat_100", label: "Sehat Sampai Tua", desc: "Hidup sampai 90 tanpa merokok dan minum.", goals: [["Usia 90", (s) => s.age >= 90], ["Tanpa kecanduan", (s) => !Object.values(s.habits ?? {}).some((v) => v >= 30)]] },
  { id: "astronot", label: "Ke Bintang", desc: "Lulus S1, jadi pilot atau peneliti, lalu terbang ke luar angkasa.", goals: [["Lulus S1", (s) => (EDU_RANK[s.edu.level] ?? 0) >= 4], ["Pilot/peneliti", (s) => /pilot|peneliti|astronot/i.test(s.job?.title ?? F(s).lastJob ?? "")], ["Ke luar angkasa", (s) => !!F(s).space]] },
];

/** A different challenge each real-world week. */
export function weeklyChallenge(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.floor((date - start) / (7 * 864e5));
  return CHALLENGES[(week + date.getUTCFullYear()) % CHALLENGES.length];
}

/** Updates s.challenge progress (goals already met stay met). Returns true when just completed. */
export function trackChallenge(s) {
  const c = s.challenge && CHALLENGES.find((x) => x.id === s.challenge.id);
  if (!c || s.challenge.done) return false;
  s.challenge.met ??= [];
  c.goals.forEach(([, ok], i) => { try { if (!s.challenge.met[i] && ok(s)) s.challenge.met[i] = true; } catch { /* ignore */ } });
  if (c.goals.every((_, i) => s.challenge.met[i])) { s.challenge.done = true; return true; }
  return false;
}

export function yearlyLegacy(s) {
  s.lifeStats ??= {};
  s.lifeStats.maxWorth = Math.max(s.lifeStats.maxWorth ?? 0, worth(s));
  s.lifeStats.maxFollowers = Math.max(s.lifeStats.maxFollowers ?? 0, s.social?.followers ?? 0);
}
