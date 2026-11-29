// Random life events. Each event either runs automatically (`auto`) or asks the
// player to choose (`choices`). `prepare` builds serialisable context (names etc.).
import { chance, pick, rint, rupiah } from "./util.js";
import { ETHNIC, jodohWeton } from "./data.js";
import { addDebt, addPerson, bump, earn, hasAsset, log, parents, partner, pay, people, person, sweetheart } from "./core.js";

const salaryMonth = (s) => (s.job ? s.job.salary : 0);
const fmt = (n) => rupiah(n);

export const EVENTS = [
  // ---------------- Childhood ----------------
  {
    id: "jajan_cilok", minAge: 5, maxAge: 11, weight: 3,
    auto: (s, rng) => log(s, `Kamu ketagihan jajan ${pick(rng, ["cilok", "cimol", "telur gulung", "es kul-kul", "batagor"])} di depan sekolah. ${bump(s, { bahagia: 3 })}`, "good"),
  },
  {
    id: "jatuh_sepeda", minAge: 5, maxAge: 12, weight: 2,
    auto: (s) => log(s, `Kamu jatuh dari sepeda waktu belajar lepas tangan. Lutut berdarah, diobati pakai obat merah. ${bump(s, { sehat: -4 })}`, "bad"),
  },
  {
    id: "lomba_17an", minAge: 5, maxAge: 15, weight: 4,
    text: () => "Agustusan! RT-mu mengadakan lomba tujuh belasan. Kamu mau ikut lomba apa?",
    choices: [
      { label: "Panjat pinang", run: (s, rng) => chance(rng, 0.3 + s.stats.sehat / 300) ? log(s, `Bareng tim, kamu berhasil meraih hadiah di puncak pinang! ${bump(s, { bahagia: 8, nama: 4 })}`, "good") : log(s, `Tim kamu merosot terus, badan penuh oli. Tetap seru! ${bump(s, { bahagia: 4 })}`) },
      { label: "Balap karung", run: (s, rng) => chance(rng, 0.4) ? log(s, `Kamu juara 1 balap karung dan dapat buku tulis satu pak. ${bump(s, { bahagia: 6, nama: 2 })}`, "good") : log(s, `Kamu jatuh di garis start dan ditertawakan satu kampung. ${bump(s, { bahagia: -2 })}`) },
      { label: "Makan kerupuk", run: (s, rng) => chance(rng, 0.45) ? log(s, `Kerupuk habis paling cepat. Juara! ${bump(s, { bahagia: 6 })}`, "good") : log(s, `Kerupuknya terus bergoyang tertiup angin. Kalah tipis. ${bump(s, { bahagia: 2 })}`) },
      { label: "Nonton saja", run: (s) => log(s, `Kamu cuma nonton sambil makan es lilin. ${bump(s, { bahagia: 1 })}`) },
    ],
  },
  {
    id: "teman_baru", minAge: 6, maxAge: 22, weight: 3, when: (s) => people(s, "teman").length < 5,
    auto: (s, rng) => {
      const f = addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -1, 1), rel: rint(rng, 55, 75), ethnic: rng() < 0.7 ? s.ethnic : pick(rng, Object.keys(ETHNIC)) });
      return log(s, `Kamu berteman akrab dengan ${f.name}. ${bump(s, { bahagia: 3 })}`, "good");
    },
  },
  {
    id: "angpao", minAge: 4, maxAge: 16, weight: 3,
    auto: (s, rng) => {
      const n = rint(rng, 2, 12) * 50000;
      earn(s, n);
      return log(s, `Hari raya tiba. Kamu salam-salaman keliling dan dapat ${fmt(n)} dari om dan tante.`, "good");
    },
  },
  {
    id: "dbd", minAge: 3, maxAge: 70, weight: 1.2,
    text: () => "Badanmu panas tinggi tiga hari, muncul bintik merah. Sepertinya demam berdarah.",
    choices: [
      { label: "Ke puskesmas / rumah sakit (pakai BPJS)", run: (s) => { pay(s, 150000); return log(s, `Trombosit sempat turun, tapi kamu pulih setelah dirawat. ${bump(s, { sehat: -6 })}`); } },
      { label: "Minum jus jambu saja di rumah", run: (s, rng) => chance(rng, 0.55) ? log(s, `Untungnya kamu sembuh sendiri. ${bump(s, { sehat: -8 })}`) : log(s, `Kondisimu memburuk dan akhirnya tetap dibawa ke IGD. ${bump(s, { sehat: -22, bahagia: -5 })}`, "bad") },
    ],
  },
  {
    id: "sunat", minAge: 6, maxAge: 12, weight: 4, once: true, when: (s) => s.gender === "L",
    text: () => "Sudah waktunya kamu disunat. Bagaimana?",
    choices: [
      { label: "Ikut sunatan massal gratis", run: (s) => log(s, `Kamu disunat bareng 40 anak lain. Pulangnya naik delman hias! ${bump(s, { sehat: -2, bahagia: 3 })}`, "big") },
      { label: "Sunat di klinik + syukuran", run: (s, rng) => { const g = rint(rng, 3, 10) * 100000; earn(s, g); return log(s, `Sunat di klinik pakai metode modern. Tetangga datang, kamu dapat ${fmt(g)} uang salam tempel. ${bump(s, { bahagia: 5 })}`, "big"); } },
      { label: "Kabur ke kebun tetangga", run: (s) => { s.flags.retry = "sunat"; return log(s, `Kamu kabur dan sembunyi di pohon jambu. Ditunda tahun depan. ${bump(s, { bahagia: 2, nama: -1 })}`); } },
    ],
  },
  {
    id: "ranking", minAge: 8, maxAge: 17, weight: 3, when: (s) => !!s.edu.current,
    auto: (s) => {
      if (s.stats.ilmu >= 78) return log(s, `Kamu juara kelas! Orang tua pamer rapormu ke tetangga. ${bump(s, { bahagia: 5, nama: 3 })}`, "good");
      if (s.stats.ilmu < 35) return log(s, `Rapormu banyak merah, harus ikut remedial. ${bump(s, { bahagia: -5 })}`, "bad");
      return log(s, "Rapormu biasa saja, ranking tengah-tengah.");
    },
  },
  {
    id: "dibully", minAge: 8, maxAge: 16, weight: 1.5,
    text: () => "Ada kakak kelas yang terus memalakmu uang jajan.",
    choices: [
      { label: "Lapor ke guru BK", run: (s) => log(s, `Guru BK menegur mereka dan pemalakan berhenti. ${bump(s, { bahagia: 3, nama: 1 })}`, "good") },
      { label: "Lawan balik", run: (s, rng) => chance(rng, 0.4 + s.stats.sehat / 400) ? log(s, `Mereka kaget kamu melawan dan tidak berani lagi. ${bump(s, { bahagia: 4, sehat: -2 })}`) : log(s, `Kamu kalah berkelahi dan dipanggil ke ruang BK. ${bump(s, { sehat: -6, nama: -3 })}`, "bad") },
      { label: "Diam dan kasih uangnya", run: (s) => { pay(s, 50000); return log(s, `Uang jajanmu habis tiap minggu. ${bump(s, { bahagia: -6 })}`, "bad"); } },
    ],
  },
  // ---------------- Teen ----------------
  {
    id: "ekskul", minAge: 12, maxAge: 16, weight: 3, once: true,
    text: () => "Sekolah mewajibkan ikut satu ekstrakurikuler. Pilih yang mana?",
    choices: [
      { label: "Pramuka", run: (s) => { s.flags.ekskul = "Pramuka"; return log(s, `Kamu jago tali-temali dan ikut perkemahan Sabtu-Minggu. ${bump(s, { sehat: 3, nama: 3 })}`); } },
      { label: "Futsal", run: (s) => { s.flags.ekskul = "Futsal"; return log(s, `Kamu masuk tim futsal sekolah. ${bump(s, { sehat: 5, bahagia: 3 })}`); } },
      { label: "Paskibra", run: (s) => { s.flags.ekskul = "Paskibra"; return log(s, `Latihan baris-berbaris tiap sore di bawah terik matahari. ${bump(s, { sehat: 3, nama: 4 })}`); } },
      { label: "Band / musik", run: (s) => { s.flags.ekskul = "Band"; return log(s, `Kamu belajar gitar dan manggung di pensi. ${bump(s, { bahagia: 6 })}`); } },
      { label: "Olimpiade sains", run: (s) => { s.flags.ekskul = "Olimpiade"; return log(s, `Kamu ikut pembinaan olimpiade. ${bump(s, { ilmu: 6, bahagia: -1 })}`); } },
    ],
  },
  {
    id: "tawuran", minAge: 14, maxAge: 18, weight: 1.2,
    text: () => "Teman-teman mengajakmu ikut tawuran dengan sekolah sebelah sepulang sekolah.",
    choices: [
      { label: "Ikut", run: (s, rng) => chance(rng, 0.35) ? log(s, `Kamu kena lemparan batu dan dibawa ke klinik. Orang tuamu dipanggil sekolah. ${bump(s, { sehat: -14, nama: -8 })}`, "bad") : log(s, `Polisi datang, semua kabur. Kamu lolos tapi deg-degan. ${bump(s, { nama: -3, bahagia: 1 })}`) },
      { label: "Tolak, pulang saja", run: (s) => log(s, `Kamu memilih pulang. Besoknya kamu dengar ada yang luka. ${bump(s, { nama: 2 })}`) },
      { label: "Lapor ke guru", run: (s) => log(s, `Tawuran digagalkan. Ada yang menuduhmu cepu, tapi guru memujimu. ${bump(s, { nama: 4, bahagia: -2 })}`) },
    ],
  },
  {
    id: "naksir", minAge: 13, maxAge: 24, weight: 2.5, when: (s) => !sweetheart(s) && !partner(s),
    prepare: (s, rng) => {
      const g = s.gender === "L" ? "P" : "L";
      const p = addPerson(s, rng, { role: "gebetan", gender: g, age: s.age + rint(rng, -1, 2), rel: rint(rng, 30, 55), ethnic: rng() < 0.65 ? s.ethnic : pick(rng, Object.keys(ETHNIC)) });
      return { pid: p.id, name: p.name };
    },
    text: (s, c) => `Kamu naksir ${c.name}. Senyumnya bikin kamu salah tingkah. Apa yang kamu lakukan?`,
    choices: [
      { label: "Ungkapkan perasaan langsung", run: (s, rng, c) => { const p = person(s, c.pid); if (chance(rng, 0.25 + s.stats.bahagia / 400 + s.stats.nama / 400 + ((s.stats.penampilan ?? 50) - 50) / 250)) { p.role = "pacar"; p.rel = 70; return log(s, `${c.name} menerima! Kalian resmi pacaran. ${bump(s, { bahagia: 10 })}`, "big"); } p.role = "kenalan"; return log(s, `${c.name} bilang "kamu terlalu baik buat aku". ${bump(s, { bahagia: -8 })}`, "bad"); } },
      { label: "Titip salam lewat teman", run: (s, rng, c) => { const p = person(s, c.pid); p.rel += 10; return log(s, `Salammu sampai. ${c.name} kini sering membalas pesanmu.`); } },
      { label: "Pendam saja", run: (s, rng, c) => { person(s, c.pid).role = "kenalan"; return log(s, `Kamu memendam rasa dan menulis puisi di buku diary. ${bump(s, { bahagia: -2 })}`); } },
    ],
  },
  {
    id: "minta_hp", minAge: 11, maxAge: 16, weight: 2, once: true,
    text: () => "Semua temanmu sudah punya HP sendiri. Kamu juga ingin.",
    choices: [
      { label: "Rengek ke orang tua", run: (s, rng) => { const w = avgWealth(s); return chance(rng, 0.25 + w * 0.35) ? log(s, `Orang tuamu membelikan HP baru. ${bump(s, { bahagia: 8 })}`, "good") : log(s, `"Nanti kalau ranking satu," kata orang tuamu. ${bump(s, { bahagia: -4 })}`); } },
      { label: "Nabung sendiri", run: (s) => { s.flags.nabungHp = true; return log(s, `Kamu mulai menabung di celengan ayam. ${bump(s, { nama: 1 })}`); } },
    ],
  },
  {
    id: "ktp", minAge: 17, maxAge: 17, weight: 50, once: true,
    auto: (s) => log(s, `Kamu membuat e-KTP. Fotonya kurang bagus, tapi resmi jadi warga dewasa! ${bump(s, { bahagia: 2 })}`, "big"),
  },
  // ---------------- College ----------------
  {
    id: "ospek", minAge: 17, maxAge: 25, weight: 30, once: true, when: (s) => s.edu.current?.stage === "kuliah",
    auto: (s) => log(s, `Ospek kampus: disuruh bawa barang aneh dan dibentak senior. Tapi kamu dapat banyak teman. ${bump(s, { bahagia: -2, nama: 2 })}`),
  },
  {
    id: "kkn", minAge: 19, maxAge: 28, weight: 25, once: true, when: (s) => s.edu.current?.stage === "kuliah" && s.edu.current.yearsLeft <= 2,
    text: () => "Waktunya KKN. Kamu ditempatkan di desa terpencil selama 45 hari.",
    choices: [
      { label: "Bikin program air bersih", run: (s) => log(s, `Warga desa sangat terbantu. Kepala desa menangis saat perpisahan. ${bump(s, { nama: 8, bahagia: 5, sehat: -2 })}`, "good") },
      { label: "Ngajar anak-anak SD", run: (s) => log(s, `Kamu jadi "kakak KKN" favorit anak-anak. ${bump(s, { nama: 5, bahagia: 6 })}`, "good") },
      { label: "Cinta lokasi", run: (s, rng) => { if (!sweetheart(s) && !partner(s) && chance(rng, 0.6)) { const p = addPerson(s, rng, { role: "pacar", gender: s.gender === "L" ? "P" : "L", age: s.age, rel: 70, ethnic: pick(rng, Object.keys(ETHNIC)) }); return log(s, `Kamu jadian dengan ${p.name}, teman satu posko. ${bump(s, { bahagia: 8 })}`, "big"); } return log(s, `Cintamu bertepuk sebelah tangan, tapi programmu tetap jalan. ${bump(s, { bahagia: -2, nama: 2 })}`); } },
    ],
  },
  // ---------------- Adult ----------------
  {
    id: "mama_minta_pulsa", minAge: 16, maxAge: 90, weight: 1.5,
    text: () => "SMS masuk: \"Ma, ini aku. HP-ku hilang, tolong kirim pulsa 200 ribu ke nomor ini dulu ya.\"",
    choices: [
      { label: "Kirim saja, kasihan", run: (s) => { pay(s, 200000); return log(s, `Ternyata penipuan. Uang ${fmt(200000)} melayang. ${bump(s, { bahagia: -4 })}`, "bad"); } },
      { label: "Abaikan", run: (s) => log(s, "Kamu langsung menghapus pesan itu. Aman.") },
      { label: "Balas dengan pantun", run: (s) => log(s, `Kamu membalas "Jalan-jalan ke Kota Blitar, jangan lupa beli petis. Kalau mau nipu yang pintar, pulsaku saja tinggal tipis." ${bump(s, { bahagia: 3 })}`, "good") },
    ],
  },
  {
    id: "pinjol", minAge: 20, maxAge: 60, weight: 1.2, when: (s) => s.money < 3e6,
    text: () => "Iklan pinjaman online: \"Cair 5 juta dalam 5 menit, tanpa jaminan!\"",
    choices: [
      { label: "Ambil 5 juta", run: (s) => { earn(s, 5e6); addDebt(s, { type: "pinjol", label: "Pinjol (iklan)", amount: 5e6, rate: 0.5 }); return log(s, `Dana cair, tapi bunganya mencekik. Utangmu bertambah. ${bump(s, { bahagia: 2 })}`, "bad"); } },
      { label: "Tolak", run: (s) => log(s, `Kamu ingat cerita tetangga yang diteror debt collector. ${bump(s, { nama: 1 })}`) },
    ],
  },
  {
    id: "kondangan", minAge: 19, maxAge: 80, weight: 3,
    prepare: (s, rng) => ({ who: pick(rng, ["teman SMA", "rekan kerja", "sepupu", "tetangga", "teman kuliah"]) }),
    text: (s, c) => `Kamu diundang kondangan ${c.who}. Isi amplop berapa?`,
    choices: [
      { label: "Rp 50 ribu", run: (s) => { pay(s, 50000); return log(s, "Amplop tipis, tapi yang penting datang dan makan prasmanan."); } },
      { label: "Rp 200 ribu", run: (s) => { pay(s, 200000); return log(s, `Kamu datang rapi pakai batik terbaik. ${bump(s, { nama: 2, bahagia: 2 })}`); } },
      { label: "Rp 1 juta", run: (s) => { pay(s, 1e6); return log(s, `Amplopmu paling tebal. Tuan rumah sangat berterima kasih. ${bump(s, { nama: 5 })}`, "good"); } },
      { label: "Tidak datang", run: (s) => log(s, `Kamu cuma kirim ucapan lewat WhatsApp. ${bump(s, { nama: -2 })}`) },
    ],
  },
  {
    id: "kapan_nikah", minAge: 24, maxAge: 40, weight: 2.5, when: (s) => !partner(s),
    text: () => "Saat kumpul keluarga, budemu bertanya keras-keras: \"Kapan nikah?\"",
    choices: [
      { label: "Senyum: \"Doakan saja, Bude\"", run: (s) => log(s, `Jawaban aman. Bude mengangguk puas. ${bump(s, { nama: 1 })}`) },
      { label: "Balik tanya: \"Bude kapan diet?\"", run: (s) => log(s, `Sepupu-sepupu tertawa, tapi Bude ngambek sampai Lebaran depan. ${bump(s, { bahagia: 3, nama: -4 })}`) },
      { label: "Pura-pura angkat telepon", run: (s) => log(s, `Kamu kabur ke teras. ${bump(s, { bahagia: -1 })}`) },
    ],
  },
  {
    id: "thr", minAge: 18, maxAge: 70, weight: 5, when: (s) => !!s.job && !s.job.id.startsWith("kreator"),
    auto: (s) => { const n = salaryMonth(s); earn(s, n); return log(s, `THR cair sebesar ${fmt(n)}! Sebagian kamu bagikan ke keponakan. ${bump(s, { bahagia: 4 })}`, "good"); },
  },
  {
    id: "phk", minAge: 18, maxAge: 65, weight: 1.5, when: (s) => !!s.job && s.job.perf < 40 && !["asn", "asn_guru"].includes(s.job.id),
    auto: (s) => { const t = s.job.title; const pesangon = salaryMonth(s) * Math.min(9, 1 + s.job.years); earn(s, pesangon); s.job = null; return log(s, `Perusahaan melakukan PHK dan kamu termasuk yang terkena. Kamu kehilangan pekerjaan sebagai ${t}, dengan pesangon ${fmt(pesangon)}. ${bump(s, { bahagia: -12 })}`, "bad"); },
  },
  {
    id: "banjir", minAge: 1, maxAge: 100, weight: 1, when: (s) => ["Jakarta", "Semarang", "Bekasi", "Medan", "Pekalongan", "Tangerang", "Bandung"].includes(s.place),
    auto: (s, rng) => { const loss = hasAsset(s, "rumah") || s.age >= 22 ? rint(rng, 2, 15) * 1e6 : 0; pay(s, loss); return log(s, `Banjir setinggi lutut masuk rumah.${loss ? ` Kerugian ${fmt(loss)}.` : ""} ${bump(s, { bahagia: -5, sehat: -2 })}`, "bad"); },
  },
  {
    id: "gempa", minAge: 1, maxAge: 100, weight: 0.6, when: (s) => ["Padang", "Bukittinggi", "Pariaman", "Denpasar", "Karangasem", "Yogyakarta", "Klaten", "Palu"].includes(s.place),
    auto: (s) => log(s, `Gempa mengguncang kotamu. Rumah retak, warga bergotong royong memperbaiki. ${bump(s, { bahagia: -6, nama: 2 })}`, "bad"),
  },
  {
    id: "viral", minAge: 15, maxAge: 70, weight: 0.8,
    text: () => "Video kamu sedang beraktivitas sehari-hari tiba-tiba FYP dan ditonton jutaan orang.",
    choices: [
      { label: "Manfaatkan: bikin konten tiap hari", run: (s, rng) => { const n = rint(rng, 2, 25) * 1e6; earn(s, n); return log(s, `Endorse berdatangan, kamu dapat ${fmt(n)}. ${bump(s, { nama: 6, bahagia: 6, sehat: -3 })}`, "good"); } },
      { label: "Bikin video klarifikasi", run: (s) => log(s, `Netizen malah makin penasaran. ${bump(s, { nama: 2, bahagia: -2 })}`) },
      { label: "Hapus akun", run: (s) => log(s, `Hidupmu kembali tenang. ${bump(s, { bahagia: 2 })}`) },
    ],
  },
  {
    id: "nobar", minAge: 12, maxAge: 80, weight: 2,
    auto: (s) => log(s, `Nobar timnas di pos ronda bareng warga. Teriakan "Garuda di dadaku!" terdengar satu kampung. ${bump(s, { bahagia: 5 })}`, "good"),
  },
  {
    id: "mlm", minAge: 20, maxAge: 65, weight: 1,
    text: () => "Teman lama tiba-tiba ngajak ngopi, ternyata menawarkan \"peluang bisnis\" MLM. Modal 7,5 juta.",
    choices: [
      { label: "Ikut", run: (s, rng) => { pay(s, 7.5e6); return chance(rng, 0.12) ? (earn(s, 20e6), log(s, `Ajaibnya kamu berhasil dan untung ${fmt(12.5e6)}.`, "good")) : log(s, `Barangnya menumpuk di kamar, uangmu tidak kembali. ${bump(s, { bahagia: -6 })}`, "bad"); } },
      { label: "Tolak halus", run: (s) => log(s, "Kamu bilang mau diskusi dulu dengan keluarga. Selamat.") },
    ],
  },
  {
    id: "pinjam_uang", minAge: 22, maxAge: 80, weight: 1.5, when: (s) => s.money > 5e6,
    prepare: (s, rng) => ({ who: pick(rng, ["sepupumu", "tetangga sebelah", "teman SMA-mu", "adik iparmu"]), amount: rint(rng, 2, 10) * 1e6 }),
    text: (s, c) => `${c.who[0].toUpperCase() + c.who.slice(1)} datang meminjam uang ${fmt(c.amount)}, katanya untuk biaya sekolah anak.`,
    choices: [
      { label: "Pinjamkan", run: (s, rng, c) => { pay(s, c.amount); if (chance(rng, 0.5)) { s.flags.piutang = (s.flags.piutang ?? 0) + c.amount; return log(s, `Kamu meminjamkan ${fmt(c.amount)}. Semoga dikembalikan. ${bump(s, { nama: 4 })}`); } return log(s, `Kamu meminjamkan ${fmt(c.amount)}. Sejak itu dia jadi susah dihubungi. ${bump(s, { nama: 3, bahagia: -4 })}`); } },
      { label: "Kasih separuh, tidak usah kembali", run: (s, rng, c) => { pay(s, c.amount / 2); return log(s, `Kamu ikhlas memberi ${fmt(c.amount / 2)}. ${bump(s, { nama: 6, bahagia: 2 })}`, "good"); } },
      { label: "Tolak", run: (s) => log(s, `Kamu bilang uangnya sedang diputar. ${bump(s, { nama: -2 })}`) },
    ],
  },
  {
    id: "bansos", minAge: 18, maxAge: 100, weight: 2, when: (s) => s.money < 1e6 && !s.job,
    auto: (s) => { earn(s, 600000); return log(s, `Kamu menerima bantuan sosial ${fmt(600000)} dan sembako dari kelurahan.`, "good"); },
  },
  {
    id: "reuni", minAge: 25, maxAge: 70, weight: 1.5,
    text: () => "Grup WhatsApp alumni ramai: ada reuni akbar di hotel.",
    choices: [
      { label: "Datang", run: (s, rng) => { pay(s, 350000); if (!partner(s) && !sweetheart(s) && chance(rng, 0.3)) { const p = addPerson(s, rng, { role: "gebetan", gender: s.gender === "L" ? "P" : "L", age: s.age, rel: 55 }); return log(s, `Kamu bertemu lagi dengan ${p.name}. Ternyata masih sendiri juga... ${bump(s, { bahagia: 5 })}`, "good"); } return log(s, `Seru melihat teman lama, walau banyak yang pamer. ${bump(s, { bahagia: 3 })}`); } },
      { label: "Tidak datang", run: (s) => log(s, "Kamu cukup melihat fotonya di grup.") },
    ],
  },
  {
    id: "kapan_anak", minAge: 22, maxAge: 45, weight: 2, when: (s) => !!partner(s) && !people(s, "anak").length,
    auto: (s) => log(s, `Mertua mulai menanyakan kapan punya momongan. ${bump(s, { bahagia: -3 })}`),
  },
  {
    id: "ortu_sakit", minAge: 20, maxAge: 75, weight: 2, when: (s) => parents(s).some((p) => p.age >= 60),
    prepare: (s, rng) => { const p = pick(rng, parents(s).filter((x) => x.age >= 60)); return { pid: p.id, name: p.name, role: p.role, cost: rint(rng, 5, 30) * 1e6 }; },
    text: (s, c) => `${c.role === "ayah" ? "Ayahmu" : "Ibumu"} jatuh sakit dan perlu dirawat. Sebagian biaya tidak ditanggung BPJS (${fmt(c.cost)}).`,
    choices: [
      { label: "Tanggung semua biayanya", run: (s, rng, c) => { pay(s, c.cost); const p = person(s, c.pid); p.rel += 10; p.health = (p.health ?? 0) + 10; return log(s, `Kamu membiayai pengobatan. ${c.role === "ayah" ? "Ayah" : "Ibu"} pulih dan sangat bersyukur. ${bump(s, { nama: 5, bahagia: 2 })}`, "good"); } },
      { label: "Patungan dengan saudara", run: (s, rng, c) => { pay(s, c.cost / 3); return log(s, `Biaya ditanggung bersama saudara. ${bump(s, { nama: 2 })}`); } },
      { label: "Rawat di rumah saja", run: (s, rng, c) => { const p = person(s, c.pid); p.health = (p.health ?? 0) - 15; return log(s, `${c.role === "ayah" ? "Ayah" : "Ibu"} dirawat seadanya di rumah. ${bump(s, { bahagia: -4 })}`); } },
    ],
  },
  {
    id: "encok", minAge: 50, maxAge: 110, weight: 2,
    auto: (s) => log(s, `Encok dan pegal-pegal makin sering. Kamu rutin dikerok dan minum jamu. ${bump(s, { sehat: -3 })}`),
  },
  {
    id: "arisan_rt", minAge: 25, maxAge: 85, weight: 1.5,
    auto: (s) => { pay(s, 300000); return log(s, `Kamu jadi tuan rumah arisan RT. Ludes satu panci rendang dan dua toples nastar. ${bump(s, { nama: 4, bahagia: 2 })}`); },
  },
  {
    id: "anak_kirim", minAge: 45, maxAge: 110, weight: 3, when: (s) => people(s, "anak").some((k) => k.age >= 23),
    auto: (s, rng) => { const k = pick(rng, people(s, "anak").filter((x) => x.age >= 23)); const n = Math.round((k.rel / 100) * rint(rng, 2, 12) * 1e6); earn(s, n); return log(s, `${k.name} mengirim uang ${fmt(n)} untuk orang tuanya. ${bump(s, { bahagia: 5 })}`, "good"); },
  },
  {
    id: "cucu", minAge: 45, maxAge: 110, weight: 2, when: (s) => people(s, "anak").some((k) => k.age >= 24) && (s.flags.cucu ?? 0) < 6,
    auto: (s, rng) => { const k = pick(rng, people(s, "anak").filter((x) => x.age >= 24)); s.flags.cucu = (s.flags.cucu ?? 0) + 1; return log(s, `${k.name} punya anak! Kamu resmi jadi ${s.gender === "L" ? "kakek" : "nenek"} (cucu ke-${s.flags.cucu}). ${bump(s, { bahagia: 10 })}`, "big"); },
  },
  {
    id: "pensiun", minAge: 56, maxAge: 70, weight: 25, once: true, when: (s) => !!s.job,
    text: (s) => `Usiamu sudah ${s.age} tahun. Kantor menawarkan pensiun.`,
    choices: [
      { label: "Pensiun dan menikmati hidup", run: (s) => retire(s) },
      { label: "Lanjut bekerja", run: (s) => log(s, `Kamu masih semangat bekerja. ${bump(s, { sehat: -2 })}`) },
    ],
  },
  {
    id: "jodoh_weton", minAge: 20, maxAge: 45, weight: 2, when: (s) => !!sweetheart(s) && !s.flags.cekWeton,
    prepare: (s) => { const p = sweetheart(s); const j = jodohWeton(s.weton.neptu, p.neptu); return { name: p.name, j }; },
    text: (s, c) => `Nenekmu bersikeras menghitung weton kamu dan ${c.name} sebelum hubungan berlanjut. Hasilnya: "${c.j.name}", ${c.j.text}.`,
    choices: [
      { label: "Hormati, tapi tetap jalan", run: (s, rng, c) => { s.flags.cekWeton = true; return log(s, `Kamu berterima kasih pada nenek dan tetap menjalani hubungan. ${bump(s, { nama: 1 })}`); } },
      { label: "Ikuti saran nenek", run: (s, rng, c) => { s.flags.cekWeton = true; if (c.j.good) return log(s, `Nenek merestui! ${bump(s, { bahagia: 5 })}`, "good"); const p = sweetheart(s); p.role = "mantan"; return log(s, `Dengan berat hati kamu dan ${c.name} berpisah. ${bump(s, { bahagia: -10 })}`, "bad"); } },
    ],
  },
];

EVENTS.push({
  id: "rampok", minAge: 18, maxAge: 110, weight: 1.5, when: (s) => s.money > 30e6,
  auto: (s, rng) => {
    const guard = (s.staff ?? []).find((x) => ["pengawal", "satpam"].includes(x.type));
    if (guard) return log(s, `Sekelompok orang mencoba merampok rumahmu malam hari, tapi ${guard.name} (${guard.label.toLowerCase()}) sigap menghalau mereka. ${bump(s, { bahagia: 2 })}`, "good");
    const loss = Math.min(60e6, Math.round(s.money * (0.02 + rng() * 0.08)));
    pay(s, loss);
    return log(s, `Rumahmu dibobol maling saat kalian mudik. Kerugian ${fmt(loss)}. Pertimbangkan satpam atau pengawal. ${bump(s, { bahagia: -6, sehat: -2 })}`, "bad");
  },
});

export function avgWealth(s) {
  const ps = parents(s);
  return ps.length ? ps.reduce((t, p) => t + (p.wealth ?? 1), 0) / ps.length : 0.6;
}

export function retire(s) {
  if (!s.job) return "";
  const pension = ["asn", "asn_guru"].includes(s.job.id) ? s.job.salary * 0.6 : 0;
  const jht = Math.round(s.jht ?? s.job.salary * Math.min(30, s.job.years) * 0.6);
  s.jht = 0;
  earn(s, jht);
  s.pension = pension;
  const t = s.job.title;
  s.job = null;
  return log(s, `Kamu pensiun dari pekerjaan sebagai ${t}. Dana JHT ${fmt(jht)} cair${pension ? `, plus uang pensiun ${fmt(pension)}/bulan` : ""}. ${bump(s, { bahagia: 6 })}`, "big");
}

export const getEvent = (id) => EVENTS.find((e) => e.id === id);
