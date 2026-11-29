// Static content: people, places, jobs, schooling, assets and customs.
// Names are generic, common names — not real public figures.

export const ETHNIC = {
  jawa: {
    label: "Jawa",
    places: ["Yogyakarta", "Solo", "Semarang", "Surabaya", "Malang", "Kediri", "Klaten"],
    male: ["Budi", "Agus", "Joko", "Bambang", "Slamet", "Wahyu", "Teguh", "Dimas", "Bayu", "Rizky", "Galih", "Anto"],
    female: ["Siti", "Sri", "Dewi", "Ayu", "Wulan", "Ratna", "Endang", "Putri", "Lestari", "Rahayu", "Sekar", "Nanik"],
    family: ["Santoso", "Wibowo", "Prasetyo", "Nugroho", "Susanto", "Hartono", "Setiawan", "Kusuma", "Wicaksono"],
    wedding: { name: "seserahan & resepsi Jawa", cost: 35e6, note: "lengkap dengan siraman dan midodareni" },
    coastal: false,
  },
  sunda: {
    label: "Sunda",
    places: ["Bandung", "Bogor", "Garut", "Tasikmalaya", "Sumedang", "Cianjur", "Sukabumi"],
    male: ["Asep", "Ujang", "Dadang", "Cecep", "Deden", "Iwan", "Rudi", "Yayan", "Dede", "Ade"],
    female: ["Euis", "Neneng", "Imas", "Lilis", "Rina", "Yanti", "Nining", "Cucu", "Tati", "Siti"],
    family: ["Sudrajat", "Hidayat", "Permana", "Supriatna", "Kurniawan", "Gunawan", "Rusmana", "Sukmana"],
    wedding: { name: "seserahan & sawer Sunda", cost: 30e6, note: "lengkap dengan acara sawer dan nincak endog" },
    coastal: false,
  },
  batak: {
    label: "Batak",
    places: ["Medan", "Pematangsiantar", "Balige", "Tarutung", "Sibolga"],
    male: ["Togar", "Martin", "Poltak", "Tigor", "Hotman", "Jonathan", "Rudolf", "Parlin", "Bonar"],
    female: ["Rosmawati", "Tiur", "Nurhayati", "Lamria", "Uli", "Romauli", "Debora", "Sondang"],
    family: ["Simanjuntak", "Siregar", "Nasution", "Harahap", "Sitompul", "Hutapea", "Panjaitan", "Sinaga", "Situmorang"],
    wedding: { name: "sinamot & pesta adat Batak", cost: 60e6, note: "dengan ulos dari keluarga besar" },
    coastal: false,
  },
  minang: {
    label: "Minang",
    places: ["Padang", "Bukittinggi", "Payakumbuh", "Pariaman", "Solok"],
    male: ["Rizal", "Fadli", "Andi", "Hendra", "Yusuf", "Arif", "Fauzi", "Irwan", "Zulkifli"],
    female: ["Nurul", "Rahmi", "Fitri", "Yulia", "Mega", "Rosna", "Delvi", "Nelly", "Zahara"],
    family: ["Chaniago", "Piliang", "Tanjung", "Koto", "Sikumbang", "Jambak", "Caniago", "Melayu"],
    wedding: { name: "baralek Minang", cost: 40e6, note: "pihak perempuan yang meminang, sesuai adat matrilineal" },
    coastal: true,
  },
  bugis: {
    label: "Bugis",
    places: ["Makassar", "Bone", "Parepare", "Sengkang", "Sinjai"],
    male: ["Ilham", "Syahrul", "Ridwan", "Arman", "Fadil", "Rahmat", "Haris", "Akbar"],
    female: ["Nurhaliza", "Indah", "Sitti", "Hasnah", "Fitriani", "Ainun", "Rahmawati", "Nurul"],
    family: ["Ramli", "Tahir", "Bakri", "Hamzah", "Rauf", "Saleh", "Jafar", "Nasir"],
    wedding: { name: "uang panai Bugis", cost: 90e6, note: "uang panai yang tinggi adalah simbol penghormatan" },
    coastal: true,
  },
  bali: {
    label: "Bali",
    places: ["Denpasar", "Gianyar", "Singaraja", "Tabanan", "Karangasem", "Klungkung"],
    // Balinese names start with a birth-order name; handled in makeName().
    male: ["Arya", "Dharma", "Agus", "Adi", "Surya", "Bagus", "Wira", "Krisna"],
    female: ["Ayu", "Sari", "Dewi", "Puspa", "Ratih", "Wulan", "Indra", "Kusuma"],
    family: [],
    wedding: { name: "upacara pawiwahan Bali", cost: 45e6, note: "dipimpin pemangku adat di banjar" },
    coastal: true,
  },
  betawi: {
    label: "Betawi",
    places: ["Jakarta", "Depok", "Bekasi", "Tangerang"],
    male: ["Rojali", "Mansur", "Juki", "Mamat", "Sabeni", "Udin", "Jaenal", "Bahrudin"],
    female: ["Ipeh", "Romlah", "Mumun", "Saodah", "Zubaidah", "Juleha", "Munaroh", "Hindun"],
    family: [],
    wedding: { name: "palang pintu & akad Betawi", cost: 35e6, note: "dengan adu pantun dan silat palang pintu" },
    coastal: true,
  },
  tionghoa: {
    label: "Tionghoa-Indonesia",
    places: ["Jakarta", "Medan", "Pontianak", "Semarang", "Singkawang", "Surabaya"],
    male: ["Hendra", "Kevin", "Steven", "Willy", "Felix", "Andreas", "Yohanes", "Rudy"],
    female: ["Lily", "Mei", "Jessica", "Cindy", "Linda", "Fransiska", "Melinda", "Vivian"],
    family: ["Wijaya", "Halim", "Kusnadi", "Gunadi", "Tanuwijaya", "Hartanto", "Lukito", "Sugiarto"],
    wedding: { name: "sangjit & resepsi", cost: 70e6, note: "dengan teapai untuk menghormati orang tua" },
    coastal: false,
  },
};

const BALI_ORDER = [["Wayan", "Putu", "Gede"], ["Made", "Kadek"], ["Nyoman", "Komang"], ["Ketut"]];

/** Builds a culturally plausible name. Balinese names follow birth order (Wayan, Made, Nyoman, Ketut). */
export function makeName(rng, ethnic, gender, birthOrder = 0) {
  const e = ETHNIC[ethnic];
  const first = e[gender === "L" ? "male" : "female"];
  const r = (a) => a[Math.floor(rng() * a.length)];
  if (ethnic === "bali") {
    const order = r(BALI_ORDER[birthOrder % 4]);
    return `${gender === "L" ? "I" : "Ni"} ${order} ${r(first)}`;
  }
  if (ethnic === "betawi") return gender === "L" ? `Muhammad ${r(first)}` : `Siti ${r(first)}`;
  if (ethnic === "bugis" && rng() < 0.25) return `${gender === "L" ? "Andi" : "Andi"} ${r(first)} ${r(e.family)}`;
  return e.family.length ? `${r(first)} ${r(e.family)}` : r(first);
}

/** Family name for children: Batak & Tionghoa pass the surname down. */
export function familyNameOf(fullName, ethnic) {
  if (!["batak", "tionghoa", "minang"].includes(ethnic)) return null;
  const parts = fullName.split(" ");
  return parts.length > 1 ? parts[parts.length - 1] : null;
}

export const PARENT_JOBS = [
  { title: "petani", wealth: 0.6 }, { title: "pedagang pasar", wealth: 0.9 }, { title: "guru", wealth: 1.0 },
  { title: "buruh pabrik", wealth: 0.8 }, { title: "PNS", wealth: 1.3 }, { title: "sopir angkot", wealth: 0.7 },
  { title: "pemilik toko kelontong", wealth: 1.4 }, { title: "nelayan", wealth: 0.6 }, { title: "karyawan swasta", wealth: 1.3 },
  { title: "tukang bangunan", wealth: 0.7 }, { title: "bidan", wealth: 1.2 }, { title: "pengusaha katering", wealth: 1.6 },
  { title: "ibu rumah tangga", wealth: 0.5 }, { title: "penjahit", wealth: 0.8 },
];

/** Javanese weton: 7-day week + 5-day market week. 17 Aug 1945 was Jumat Legi. */
export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const HARI_NEPTU = [5, 4, 3, 7, 8, 6, 9];
export const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
export const PASARAN_NEPTU = [5, 9, 7, 4, 8];

export function weton(date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const anchor = Math.floor(Date.UTC(1945, 7, 17) / 864e5);
  const p = (((day - anchor) % 5) + 5) % 5;
  const h = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).getUTCDay();
  return { name: `${HARI[h]} ${PASARAN[p]}`, neptu: HARI_NEPTU[h] + PASARAN_NEPTU[p] };
}

/** Folk pairing of two weton by remainder of combined neptu (one common Primbon reading). */
export function jodohWeton(n1, n2) {
  const r = (n1 + n2) % 8;
  return [
    { name: "Pegat", good: false, text: "katanya rawan perselisihan" },
    { name: "Ratu", good: true, text: "katanya pasangan yang disegani" },
    { name: "Jodoh", good: true, text: "katanya cocok dan saling menerima" },
    { name: "Topo", good: true, text: "katanya susah di awal, bahagia di akhir" },
    { name: "Tinari", good: true, text: "katanya mudah rezeki" },
    { name: "Padu", good: false, text: "katanya sering cekcok kecil" },
    { name: "Sujanan", good: false, text: "katanya rawan cemburu" },
    { name: "Pesthi", good: true, text: "katanya rukun dan tenteram" },
  ][r];
}

// ---- Education ----------------------------------------------------------------
export const SCHOOL = {
  sd: { label: "SD", from: 7, years: 6 },
  smp: { label: "SMP", from: 13, years: 3 },
  sma: { label: "SMA/SMK", from: 16, years: 3 },
};

export const MAJORS = [
  { id: "informatika", label: "Teknik Informatika", minIlmu: 62 },
  { id: "kedokteran", label: "Kedokteran", minIlmu: 82, years: 6 },
  { id: "keperawatan", label: "Keperawatan", minIlmu: 50 },
  { id: "pendidikan", label: "Pendidikan Guru", minIlmu: 45 },
  { id: "ekonomi", label: "Ekonomi & Bisnis", minIlmu: 55 },
  { id: "hukum", label: "Hukum", minIlmu: 58 },
  { id: "pertanian", label: "Agroteknologi", minIlmu: 42 },
  { id: "dkv", label: "Desain Komunikasi Visual", minIlmu: 48 },
  { id: "sipil", label: "Teknik Sipil & Arsitektur", minIlmu: 60 },
  { id: "komunikasi", label: "Ilmu Komunikasi", minIlmu: 50 },
  { id: "farmasi", label: "Farmasi", minIlmu: 65 },
  { id: "psikologi", label: "Psikologi", minIlmu: 58 },
];

export const EDU_RANK = { none: 0, sd: 1, smp: 2, sma: 3, s1: 4, s2: 5, s3: 6 };
export const EDU_LABEL = { none: "Belum sekolah", sd: "Lulus SD", smp: "Lulus SMP", sma: "Lulus SMA/SMK", s1: "Sarjana (S1)", s2: "Magister (S2)", s3: "Doktor (S3)" };

// ---- Jobs (monthly salary in Rupiah) --------------------------------------------
export const JOBS = [
  { id: "buruh_tani", title: "Buruh tani", salary: 1.6e6, edu: "none", minAge: 15, ilmu: 0, sehatCost: 3 , informal: true },
  { id: "nelayan", title: "Nelayan", salary: 2.6e6, edu: "none", minAge: 15, ilmu: 0, sehatCost: 4, coastal: true , informal: true },
  { id: "pkl", title: "Pedagang kaki lima", salary: 3e6, edu: "none", minAge: 15, ilmu: 0, sehatCost: 2, volatile: 0.4 , informal: true },
  { id: "kuli", title: "Kuli bangunan", salary: 3.2e6, edu: "none", minAge: 17, ilmu: 0, sehatCost: 5 , informal: true },
  { id: "ojol", title: "Driver ojek online", salary: 3.8e6, edu: "smp", minAge: 17, ilmu: 0, sehatCost: 3, needs: "motor", volatile: 0.3 , informal: true },
  { id: "kurir", title: "Kurir paket", salary: 3.9e6, edu: "sma", minAge: 18, ilmu: 0, sehatCost: 3 },
  { id: "satpam", title: "Satpam", salary: 4.1e6, edu: "sma", minAge: 19, ilmu: 0, sehatCost: 1 },
  { id: "pabrik", title: "Operator pabrik", salary: 4.6e6, edu: "sma", minAge: 18, ilmu: 20, sehatCost: 3 },
  { id: "kasir", title: "Kasir minimarket", salary: 3.6e6, edu: "sma", minAge: 18, ilmu: 15, sehatCost: 1 },
  { id: "tki", title: "Pekerja migran di Taiwan", salary: 9e6, edu: "smp", minAge: 21, ilmu: 15, sehatCost: 3, abroad: true, noPromo: true },
  { id: "honorer", title: "Guru honorer", salary: 1.3e6, edu: "s1", minAge: 21, ilmu: 40, major: "pendidikan", nama: 4 },
  { id: "asn_guru", title: "Guru ASN (PPPK)", salary: 5.8e6, edu: "s1", minAge: 22, ilmu: 55, major: "pendidikan", test: true, nama: 4 , skck: true },
  { id: "perawat", title: "Perawat", salary: 5.5e6, edu: "s1", minAge: 22, ilmu: 45, major: "keperawatan", sehatCost: 2, nama: 3 , skck: true },
  { id: "dokter", title: "Dokter umum", salary: 18e6, edu: "s1", minAge: 24, ilmu: 75, major: "kedokteran", cert: "dokter", sehatCost: 2, nama: 5 , skck: true },
  { id: "dokter_spesialis", title: "Dokter spesialis", salary: 48e6, edu: "s1", minAge: 30, ilmu: 80, major: "kedokteran", cert: "spesialis", sehatCost: 2, nama: 7, skck: true },
  { id: "insinyur", title: "Insinyur sipil", salary: 11.5e6, edu: "s1", minAge: 22, ilmu: 62, major: "sipil", nama: 2 },
  { id: "staf", title: "Staf administrasi", salary: 6.2e6, edu: "s1", minAge: 21, ilmu: 40 },
  { id: "bank", title: "Pegawai bank", salary: 8e6, edu: "s1", minAge: 22, ilmu: 55, major: "ekonomi" , skck: true },
  { id: "programmer", title: "Programmer", salary: 12e6, edu: "s1", minAge: 21, ilmu: 65, major: "informatika" },
  { id: "desainer", title: "Desainer grafis", salary: 7e6, edu: "s1", minAge: 21, ilmu: 45, major: "dkv" },
  { id: "pengacara", title: "Pengacara", salary: 14e6, edu: "s1", minAge: 24, ilmu: 65, major: "hukum", cert: "advokat", nama: 2 , skck: true },
  { id: "penyuluh", title: "Penyuluh pertanian", salary: 5e6, edu: "s1", minAge: 22, ilmu: 40, major: "pertanian", nama: 3 },
  { id: "asn", title: "ASN pemda", salary: 6.5e6, edu: "s1", minAge: 21, ilmu: 58, test: true, nama: 3 , skck: true },
  // Selection-based & talent-based careers
  { id: "polisi", title: "Polisi (Bintara Polri)", salary: 5.4e6, edu: "sma", minAge: 18, maxAge: 23, ilmu: 45, minSehat: 70, test: true, sehatCost: 2, nama: 3 , skck: true },
  { id: "tni", title: "Prajurit TNI", salary: 5.1e6, edu: "sma", minAge: 18, maxAge: 23, ilmu: 40, minSehat: 75, test: true, sehatCost: 3, nama: 3 , skck: true },
  { id: "barista", title: "Barista kedai kopi", salary: 3.7e6, edu: "sma", minAge: 17, ilmu: 10, sehatCost: 1 },
  { id: "montir", title: "Montir bengkel", salary: 4.2e6, edu: "sma", minAge: 17, ilmu: 15, sehatCost: 2 },
  { id: "sopir_truk", title: "Sopir truk ekspedisi", salary: 5e6, edu: "smp", minAge: 21, ilmu: 0, sehatCost: 4, needs: "sim" },
  { id: "chef", title: "Chef restoran", salary: 5.8e6, edu: "sma", minAge: 18, ilmu: 20, skill: ["masak", 50], sehatCost: 2 },
  { id: "pembatik", title: "Perajin batik", salary: 3.4e6, edu: "none", minAge: 16, ilmu: 0, skill: ["seni", 45], nama: 2 , informal: true },
  { id: "penyanyi", title: "Penyanyi dangdut", salary: 5e6, edu: "none", minAge: 16, ilmu: 0, skill: ["musik", 60], volatile: 0.9, nama: 3 , informal: true },
  { id: "atlet", title: "Pemain sepak bola Liga", salary: 18e6, edu: "none", minAge: 17, maxAge: 30, ilmu: 0, skill: ["bola", 65], minSehat: 75, test: true, volatile: 0.3, sehatCost: 4, nama: 4 },
  { id: "wartawan", title: "Wartawan", salary: 6e6, edu: "s1", minAge: 21, ilmu: 50, nama: 2 },
  { id: "humas", title: "Staf humas & media sosial", salary: 7e6, edu: "s1", minAge: 21, ilmu: 45, major: "komunikasi" },
  { id: "akuntan", title: "Akuntan", salary: 9e6, edu: "s1", minAge: 22, ilmu: 60, major: "ekonomi" },
  { id: "arsitek", title: "Arsitek", salary: 11e6, edu: "s1", minAge: 22, ilmu: 62, major: "sipil" },
  { id: "dosen", title: "Dosen", salary: 9.5e6, edu: "s2", minAge: 24, ilmu: 70, test: true, nama: 5 , skck: true },
  { id: "peneliti", title: "Peneliti lembaga riset", salary: 11e6, edu: "s2", minAge: 24, ilmu: 78, test: true, nama: 4 , skck: true },
  { id: "dprd", title: "Anggota DPRD", salary: 25e6, edu: "sma", minAge: 25, ilmu: 40, minNama: 75, minStat: { karisma: 60 , skck: true }, campaign: 250e6, nama: 6, term: 5 },
  // Looks & charisma careers
  { id: "sales", title: "Sales / marketing lapangan", salary: 4.4e6, edu: "sma", minAge: 18, ilmu: 20, minStat: { karisma: 55 }, volatile: 0.5 },
  { id: "pramugari", title: "Pramugari / pramugara", salary: 9e6, edu: "sma", minAge: 18, maxAge: 27, ilmu: 40, minStat: { penampilan: 65, karisma: 45 , skck: true }, minSehat: 70, test: true },
  { id: "model", title: "Model & talent iklan", salary: 6e6, edu: "none", minAge: 16, maxAge: 35, ilmu: 0, minStat: { penampilan: 78 , informal: true }, volatile: 0.8, nama: 2 },
  { id: "presenter", title: "Presenter TV", salary: 14e6, edu: "s1", minAge: 21, ilmu: 50, minStat: { karisma: 72, penampilan: 60 }, test: true, nama: 4 },
  // ---- More formal careers ----
  { id: "guru_swasta", title: "Guru sekolah swasta", salary: 3.6e6, edu: "s1", minAge: 21, ilmu: 45, major: "pendidikan", nama: 3 },
  { id: "admin_gudang", title: "Admin gudang", salary: 4.3e6, edu: "sma", minAge: 18, ilmu: 30 },
  { id: "teller", title: "Teller bank", salary: 5.2e6, edu: "sma", minAge: 19, maxAge: 26, ilmu: 45, minStat: { penampilan: 50 }, skck: true },
  { id: "cs_bank", title: "Customer service bank", salary: 6e6, edu: "s1", minAge: 21, maxAge: 28, ilmu: 45, minStat: { penampilan: 55, karisma: 55 }, skck: true },
  { id: "hrd", title: "Staf HRD", salary: 7.5e6, edu: "s1", minAge: 22, ilmu: 50, major: "psikologi" },
  { id: "psikolog", title: "Psikolog klinis", salary: 9e6, edu: "s2", minAge: 24, ilmu: 65, major: "psikologi", nama: 4 },
  { id: "apoteker", title: "Apoteker", salary: 8.5e6, edu: "s1", minAge: 22, ilmu: 62, major: "farmasi", skck: true },
  { id: "bidan", title: "Bidan", salary: 5e6, edu: "s1", minAge: 21, ilmu: 45, major: "keperawatan", nama: 4 },
  { id: "data_analyst", title: "Data analyst", salary: 13e6, edu: "s1", minAge: 22, ilmu: 68, major: "informatika" },
  { id: "pajak", title: "Pegawai pajak (DJP)", salary: 12e6, edu: "s1", minAge: 22, maxAge: 30, ilmu: 65, major: "ekonomi", test: true, skck: true },
  { id: "jaksa", title: "Jaksa", salary: 12e6, edu: "s1", minAge: 23, maxAge: 30, ilmu: 68, major: "hukum", test: true, skck: true, nama: 4 },
  { id: "hakim", title: "Hakim", salary: 18e6, edu: "s1", minAge: 25, maxAge: 35, ilmu: 75, major: "hukum", test: true, skck: true, nama: 5 },
  { id: "notaris", title: "Notaris", salary: 20e6, edu: "s2", minAge: 27, ilmu: 70, major: "hukum", skck: true, nama: 3 },
  { id: "pilot", title: "Pilot maskapai", salary: 45e6, edu: "sma", minAge: 20, maxAge: 30, ilmu: 72, minSehat: 80, test: true, skck: true, training: 800e6, nama: 4 },
  // ---- More informal work ----
  { id: "tukang_cukur", title: "Tukang cukur", salary: 3e6, edu: "none", minAge: 16, ilmu: 0, skill: ["seni", 25], informal: true },
  { id: "penjahit", title: "Penjahit", salary: 2.8e6, edu: "none", minAge: 16, ilmu: 0, skill: ["seni", 20], informal: true },
  { id: "servis_hp", title: "Tukang servis HP", salary: 3.5e6, edu: "smp", minAge: 16, ilmu: 20, skill: ["kode", 15], informal: true },
  { id: "parkir", title: "Juru parkir", salary: 2.2e6, edu: "none", minAge: 16, ilmu: 0, informal: true, sehatCost: 1 },
  { id: "pemulung", title: "Pemulung", salary: 1.4e6, edu: "none", minAge: 12, ilmu: 0, informal: true, sehatCost: 3 },
  { id: "art_kerja", title: "Asisten rumah tangga", salary: 2.5e6, edu: "none", minAge: 16, ilmu: 0, informal: true, sehatCost: 2 },
  { id: "pijat", title: "Tukang pijat tradisional", salary: 2.6e6, edu: "none", minAge: 18, ilmu: 0, informal: true },
  { id: "mua", title: "Makeup artist (MUA)", salary: 5e6, edu: "none", minAge: 17, ilmu: 0, skill: ["seni", 40], minStat: { penampilan: 50 }, volatile: 0.5, informal: true },
  { id: "fotografer", title: "Fotografer lepas", salary: 4.5e6, edu: "none", minAge: 17, ilmu: 20, skill: ["seni", 45], volatile: 0.6, informal: true },
  { id: "sayur", title: "Pedagang sayur keliling", salary: 2.7e6, edu: "none", minAge: 16, ilmu: 0, informal: true, sehatCost: 2 },
  { id: "bakso", title: "Tukang bakso gerobak", salary: 3.3e6, edu: "none", minAge: 17, ilmu: 0, skill: ["masak", 25], informal: true, volatile: 0.3 },
  { id: "angkot", title: "Sopir angkot", salary: 3.2e6, edu: "smp", minAge: 21, ilmu: 0, needs: "sim", informal: true, sehatCost: 2 },
  { id: "las", title: "Tukang las", salary: 3.6e6, edu: "smp", minAge: 17, ilmu: 10, informal: true, sehatCost: 3 },
  { id: "kreator", title: "Kreator konten", salary: 1.5e6, edu: "none", minAge: 17, ilmu: 0, volatile: 1.0, viral: true , informal: true },
];

/** Promotion ladder titles, appended to the base title. */
export const RANKS = ["", " senior", " kepala", " manajer"];

// ---- Assets ---------------------------------------------------------------------
export const ASSETS = [
  { id: "motor", label: "Motor matic", price: 19e6, minAge: 17, upkeep: 1.2e6, depreciate: 0.12, bahagia: 4 },
  { id: "mobil", label: "Mobil keluarga (MPV)", price: 260e6, minAge: 18, upkeep: 9e6, depreciate: 0.1, bahagia: 8, nama: 3 },
  { id: "emas", label: "Emas 10 gram", price: 13e6, minAge: 17, upkeep: 0, depreciate: -0.08 },
  { id: "tanah", label: "Tanah kavling 100 m²", price: 120e6, minAge: 18, upkeep: 0.4e6, depreciate: -0.07 },
  { id: "rumah", label: "Rumah tipe 36", price: 450e6, minAge: 21, upkeep: 3e6, depreciate: -0.05, bahagia: 12, nama: 5 },
  { id: "warung", label: "Warung kopi kecil", price: 35e6, minAge: 18, upkeep: 0, depreciate: 0.05, business: { income: 2.2e6, volatile: 0.6 } },
  { id: "kos", label: "Kos-kosan 8 kamar", price: 900e6, minAge: 21, upkeep: 8e6, depreciate: -0.04, business: { income: 7e6, volatile: 0.15 } },
];

export const SAVINGS_RATE = 0.01; // savings-account interest; deposits and SBN pay more (see economy.js)

// ---- Skills (talents trained through activities) -----------------------------------
export const SKILLS = { musik: "Musik", bola: "Sepak bola", masak: "Memasak", seni: "Seni & batik", kode: "Coding", akting: "Akting", beladiri: "Bela diri" };

// ---- Pets --------------------------------------------------------------------------------
export const PETS = [
  { id: "kucing", label: "Kucing kampung", price: 0, upkeep: 0.6e6, life: [12, 17], names: ["Oyen", "Belang", "Mochi", "Kitty", "Bule"] },
  { id: "anggora", label: "Kucing anggora", price: 2.5e6, upkeep: 1.5e6, life: [12, 16], names: ["Snowy", "Luna", "Cimol", "Kapas"] },
  { id: "ayam", label: "Ayam jago", price: 0.6e6, upkeep: 0.3e6, life: [6, 10], names: ["Jalu", "Si Jambul", "Bangkok", "Kukuruyuk"] },
  { id: "lovebird", label: "Burung lovebird", price: 0.8e6, upkeep: 0.4e6, life: [10, 15], names: ["Cuit", "Kenari", "Pipit", "Lolo"] },
  { id: "cupang", label: "Ikan cupang", price: 75000, upkeep: 50000, life: [2, 4], names: ["Nemo", "Merah", "Halfmoon", "Si Gagah"] },
  { id: "arwana", label: "Ikan arwana super red", price: 12e6, upkeep: 2e6, life: [10, 20], exotic: true, names: ["Naga", "Merah", "Hoki"] },
  { id: "sugar_glider", label: "Sugar glider", price: 1.2e6, upkeep: 0.8e6, life: [10, 14], exotic: true, names: ["Gliding", "Mungil", "Kiki"] },
  { id: "iguana", label: "Iguana", price: 1.5e6, upkeep: 1e6, life: [12, 18], exotic: true, names: ["Godzilla", "Hijau", "Iggy"] },
  { id: "kakatua", label: "Burung kakatua (berizin)", price: 25e6, upkeep: 2.5e6, life: [30, 50], exotic: true, names: ["Jambul", "Koko", "Putih"] },
  { id: "kuda", label: "Kuda tunggang", price: 60e6, upkeep: 24e6, life: [25, 30], exotic: true, names: ["Bayu", "Gagah", "Lintang"] },
  { id: "anjing", label: "Anjing", price: 1.5e6, upkeep: 2e6, life: [10, 15], names: ["Bruno", "Blacky", "Doggy", "Moli"] },
];
