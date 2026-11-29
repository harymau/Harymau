// More everyday life events, spread over every stage of life, so each age has things that
// actually happen at that age: babies get vaccinated and say their first word, kids lose teeth
// and get lost at the market, teenagers get acne and phones confiscated, adults get ticketed
// and invited to dodgy investments, grandparents learn video calls.
import { chance, pick, rint, rupiah } from "./util.js";
import { EDU_RANK, JOBS } from "./data.js";
import { network } from "./social.js";
import { addPerson, bump, earn, hasAsset, log, parents, partner, pay, people, sweetheart } from "./core.js";
import { parentCall } from "./stories.js";

const fmt = rupiah;
const ibu = (s) => parentCall(s.ethnic, "ibu");
const ayah = (s) => parentCall(s.ethnic, "ayah");
const inCollege = (s) => ["kuliah", "s2"].includes(s.edu.current?.stage);
const vehicle = (s) => hasAsset(s, "motor") || hasAsset(s, "mobil");
const kids = (s) => people(s, "anak");
const parentsPay = (s) => { for (const p of parents(s)) p.rel = Math.min(100, p.rel + 1); };

/** Birth customs by culture. */
const BIRTH = {
  jawa: "selapanan, selamatan 35 hari dengan bubur merah putih", sunda: "cukuran, potong rambut pertama sambil dibacakan doa", minang: "turun mandi, bayi dibawa ke sungai untuk pertama kali",
  bali: "nelubulanin, upacara tiga bulanan saat kakimu pertama kali menyentuh tanah", betawi: "cukuran bayi diiringi rebana", tionghoa: "perayaan satu bulan dengan telur merah dan nasi kuning",
  batak: "syukuran kelahiran dengan arsik ikan mas dari keluarga ibu", bugis: "syukuran kelahiran dengan kue tradisional dan doa bersama",
};

export const MORE_EVENTS = [
  // ---------------- Bayi (0–1) ----------------
  { id: "lahir_adat", icon: "🍼", minAge: 1, maxAge: 1, weight: 40, once: true,
    auto: (s) => log(s, `Waktu kamu masih bayi merah, keluargamu mengadakan ${BIRTH[s.ethnic] ?? "syukuran kelahiran"}. Tetangga berdatangan menjengukmu. ${bump(s, { nama: 2 })}`, "good") },
  { id: "imunisasi", icon: "💉", minAge: 0, maxAge: 1, weight: 10, once: true,
    auto: (s) => log(s, `${ibu(s)} membawamu imunisasi ke posyandu. Kamu menangis kencang, tapi tubuhmu jadi lebih kebal. ${bump(s, { sehat: 3 })}`) },
  { id: "tumbuh_gigi", icon: "🦷", minAge: 0, maxAge: 1, weight: 6, once: true,
    auto: (s) => log(s, `Gigi pertamamu tumbuh. Kamu rewel berhari-hari dan menggigit apa saja yang ada di dekatmu. ${bump(s, { bahagia: -2 })}`) },
  { id: "kata_pertama", icon: "🗣️", minAge: 1, maxAge: 1, weight: 30, once: true,
    text: (s) => "Semua orang di rumah menunggu kata pertamamu. Kamu membuka mulut dan berkata...",
    choices: [
      { label: "\"Ma... ma!\"", run: (s) => { parents(s).filter((p) => p.role === "ibu").forEach((p) => (p.rel = Math.min(100, p.rel + 8))); return log(s, `Kata pertamamu "mama". ${ibu(s)} terharu sampai menangis. ${bump(s, { bahagia: 3 })}`, "good"); } },
      { label: "\"Pa... pa!\"", run: (s) => { parents(s).filter((p) => p.role === "ayah").forEach((p) => (p.rel = Math.min(100, p.rel + 8))); return log(s, `Kata pertamamu "papa". ${ayah(s)} langsung merekamnya dan mengirim ke grup keluarga. ${bump(s, { bahagia: 3 })}`, "good"); } },
      { label: "\"Mamam!\"", run: (s) => log(s, `Kata pertamamu "mamam". Semua tertawa: anak ini jelas suka makan. ${bump(s, { bahagia: 2 })}`) },
      { label: "\"Ndak!\"", run: (s) => log(s, `Kata pertamamu "ndak". Keluargamu bilang kamu bakal jadi anak yang keras kepala. ${bump(s, { karisma: 1 })}`) },
    ] },
  { id: "langkah_pertama", icon: "👣", minAge: 1, maxAge: 1, weight: 25, once: true,
    auto: (s) => log(s, `Kamu berjalan tiga langkah sendiri, lalu jatuh terduduk. Semua orang bertepuk tangan. ${bump(s, { bahagia: 3, sehat: 1 })}`, "good") },
  { id: "demam_bayi", icon: "🌡️", minAge: 0, maxAge: 3, weight: 2,
    auto: (s) => log(s, `Tengah malam badanmu panas tinggi. Orang tuamu panik dan membawamu ke IGD. Setelah dikompres dan diberi obat, demamnya turun. ${bump(s, { sehat: -3 })}`, "bad") },

  // ---------------- Balita (2–5) ----------------
  { id: "toilet", icon: "🚽", minAge: 2, maxAge: 3, weight: 10, once: true,
    auto: (s) => log(s, `Kamu belajar pipis di toilet. Siang sudah lancar, tapi malam masih sering ngompol. ${bump(s, { bahagia: -1 })}`) },
  { id: "susah_makan", icon: "🍚", minAge: 2, maxAge: 5, weight: 2,
    auto: (s, rng) => log(s, `Kamu cuma mau makan ${pick(rng, ["nasi kecap", "nasi pakai kuah sayur saja", "nugget", "mi instan"])}. ${ibu(s)} sampai pusing membujukmu. ${bump(s, { sehat: -1 })}`) },
  { id: "benjol", icon: "🤕", minAge: 1, maxAge: 5, weight: 2,
    auto: (s, rng) => log(s, `Kamu lari-lari di rumah dan kepentok ${pick(rng, ["ujung meja", "pintu", "kaki kursi"])}. Jidatmu benjol, dioles minyak tawon. ${bump(s, { sehat: -1, bahagia: -1 })}`, "bad") },
  { id: "takut_gelap", icon: "🌙", minAge: 3, maxAge: 6, weight: 4, once: true,
    text: () => "Kamu mulai takut gelap. Tiap malam kamu yakin ada sesuatu di bawah kasur.",
    choices: [
      { label: "Tidur bareng orang tua", run: (s) => log(s, `Kamu menyelinap ke kamar orang tua tiap malam. Aman, tapi kasur mereka jadi sempit. ${bump(s, { bahagia: 2 })}`) },
      { label: "Minta lampu tidur", run: (s) => log(s, `Lampu tidur bentuk bulan menemanimu tiap malam. ${bump(s, { bahagia: 2 })}`) },
      { label: "Berani tidur sendiri", run: (s) => log(s, `Kamu memeluk guling erat-erat dan berhasil tidur sendiri. ${bump(s, { karisma: 2, bahagia: -1 })}`, "good") },
    ] },
  { id: "hilang_pasar", icon: "📢", minAge: 3, maxAge: 7, weight: 1.5,
    auto: (s) => log(s, `Kamu terlepas dari gandengan ${ibu(s)} di pasar. Setengah jam kemudian namamu diumumkan lewat pengeras suara, dan kamu ditemukan sedang makan kerupuk di lapak orang. ${bump(s, { bahagia: -3 })}`, "bad") },
  { id: "masuk_tk", icon: "🎒", minAge: 4, maxAge: 5, weight: 20, once: true, when: (s) => parents(s).length > 0,
    text: () => "Hari pertama masuk TK. Di depan kelas, orang tuamu bersiap pulang.",
    choices: [
      { label: "Menangis, nggak mau ditinggal", run: (s) => log(s, `Kamu menangis memeluk kaki orang tuamu. Seminggu penuh mereka harus menunggu di luar kelas. ${bump(s, { bahagia: -2 })}`) },
      { label: "Langsung main sama teman baru", run: (s, rng) => { const f = addPerson(s, rng, { role: "teman", age: s.age, rel: 60 }); return log(s, `Kamu langsung main perosotan dengan ${f.name}. Orang tuamu malah yang sedih karena dilupakan. ${bump(s, { bahagia: 4, karisma: 1 })}`, "good"); } },
    ] },

  // ---------------- Anak-anak (6–11) ----------------
  { id: "gigi_copot", icon: "🦷", minAge: 6, maxAge: 8, weight: 10, once: true,
    auto: (s) => log(s, `Gigi susumu copot waktu makan apel. Kata ${ibu(s)}, giginya dilempar ke atas genteng supaya gigi barunya tumbuh rapi. ${bump(s, { bahagia: 1 })}`) },
  { id: "cacar", icon: "🔴", minAge: 5, maxAge: 12, weight: 2, once: true,
    auto: (s) => log(s, `Kamu kena cacar air. Seminggu tidak sekolah, badan gatal, dan dilarang menggaruk. ${bump(s, { sehat: -4, bahagia: -2 })}`, "bad") },
  { id: "lomba_mewarnai", icon: "🖍️", minAge: 5, maxAge: 10, weight: 2,
    auto: (s, rng) => chance(rng, 0.25 + (s.skills?.seni ?? 0) / 150) ? log(s, `Kamu juara lomba mewarnai di mal. Hadiahnya satu set krayon besar dan piala plastik. ${bump(s, { bahagia: 5, nama: 2 })}`, "good") : log(s, `Kamu ikut lomba mewarnai. Belum juara, tapi dapat snack dan balon. ${bump(s, { bahagia: 2 })}`) },
  { id: "pentas_seni", icon: "🎭", minAge: 6, maxAge: 12, weight: 2.5,
    text: () => "Sekolahmu mengadakan pentas seni akhir tahun. Kamu kebagian peran apa?",
    choices: [
      { label: "Nari tarian daerah", run: (s) => log(s, `Kamu menari dengan kostum daerah. ${ibu(s)} merekam dari barisan depan. ${bump(s, { bahagia: 4, karisma: 2 })}`, "good") },
      { label: "Nyanyi solo", run: (s, rng) => chance(rng, 0.4 + (s.skills?.musik ?? 0) / 150) ? log(s, `Suaramu bikin satu aula tepuk tangan. ${bump(s, { karisma: 4, nama: 2 })}`, "good") : log(s, `Kamu lupa lirik di tengah lagu dan berdiri mematung. ${bump(s, { bahagia: -3 })}`, "bad") },
      { label: "Jadi pohon di drama", run: (s) => log(s, `Kamu jadi pohon. Tidak ada dialog, tapi kamu berdiri dengan sangat meyakinkan. ${bump(s, { bahagia: 2 })}`) },
    ] },
  { id: "dijemput_telat", icon: "⏰", minAge: 6, maxAge: 10, weight: 1.5,
    auto: (s) => log(s, `Kamu menunggu dijemput sampai sekolah sepi. Penjaga sekolah menemanimu sambil memberi permen. ${bump(s, { bahagia: -2 })}`) },
  { id: "ultah_sekolah", icon: "🎂", minAge: 6, maxAge: 10, weight: 3, once: true,
    text: () => "Ulang tahunmu sebentar lagi. Teman-teman sekelas biasanya merayakan di sekolah dengan bagi-bagi nasi kotak.",
    choices: [
      { label: "Rayakan di sekolah", run: (s, rng) => { parentsPay(s); const f = addPerson(s, rng, { role: "teman", age: s.age, rel: 60 }); return log(s, `Satu kelas menyanyikan lagu ulang tahun untukmu dan kamu makin akrab dengan ${f.name}. ${bump(s, { bahagia: 6, karisma: 1 })}`, "good"); } },
      { label: "Cukup tiup lilin di rumah", run: (s) => log(s, `Kamu tiup lilin di rumah bersama keluarga. Sederhana tapi hangat. ${bump(s, { bahagia: 3 })}`) },
    ] },
  { id: "layangan", icon: "🪁", minAge: 7, maxAge: 12, weight: 2,
    text: () => "Layangan putus melayang rendah di atas kampungmu. Anak-anak lain sudah berlari mengejarnya.",
    choices: [
      { label: "Kejar!", run: (s, rng) => chance(rng, 0.35) ? log(s, `Kamu yang berhasil menangkap layangan itu! ${bump(s, { bahagia: 5, sehat: 1 })}`, "good") : chance(rng, 0.2) ? log(s, `Kamu kesandung got waktu mengejar. Lutut lecet dan layangannya didapat anak lain. ${bump(s, { sehat: -3, bahagia: -1 })}`, "bad") : log(s, `Layangannya nyangkut di pohon. Semua pulang dengan tangan kosong. ${bump(s, { bahagia: 1 })}`) },
      { label: "Lihat saja dari teras", run: (s) => log(s, "Kamu menonton anak-anak berlarian sambil makan es lilin.") },
    ] },
  { id: "celengan", icon: "🐷", minAge: 6, maxAge: 12, weight: 2, once: true,
    text: () => "Celengan ayam-ayamanmu sudah berat. Kamu tergoda memecahkannya.",
    choices: [
      { label: "Pecahkan, beli mainan", run: (s, rng) => { const n = rint(rng, 2, 6) * 50000; return log(s, `Isinya ${fmt(n)} dalam bentuk koin dan uang kertas lecek. Semuanya habis buat mainan. ${bump(s, { bahagia: 4 })}`); } },
      { label: "Terus nabung", run: (s, rng) => { const n = rint(rng, 3, 8) * 50000; earn(s, n); return log(s, `Kamu terus menabung. Setahun kemudian ${ayah(s)} membantumu membuka tabungan pelajar berisi ${fmt(n)}. ${bump(s, { ilmu: 1 })}`, "good"); } },
    ] },
  { id: "kucing_tetangga", icon: "🐈", minAge: 5, maxAge: 12, weight: 1.5,
    auto: (s) => log(s, `Kucing tetangga melahirkan di gudang rumahmu. Tiap pulang sekolah kamu menengok anak-anaknya. ${bump(s, { bahagia: 3 })}`) },
  { id: "nyontek", icon: "📝", minAge: 8, maxAge: 17, weight: 1.5, when: (s) => !!s.edu.current,
    text: () => "Waktu ulangan, temanmu menyodorkan kertas contekan di bawah meja.",
    choices: [
      { label: "Lihat contekannya", run: (s, rng) => chance(rng, 0.3) ? log(s, `Ketahuan guru! Kertas ulanganmu dirobek dan orang tuamu dipanggil ke sekolah. ${bump(s, { nama: -4, ilmu: -1, bahagia: -3 })}`, "bad") : log(s, `Nilaimu bagus, tapi kamu tahu itu bukan hasilmu sendiri. ${bump(s, { bahagia: 1 })}`) },
      { label: "Tolak, kerjakan sendiri", run: (s) => log(s, `Kamu mengerjakan sebisanya. Temanmu cemberut, tapi kamu tenang. ${bump(s, { ilmu: 1, nama: 1 })}`) },
    ] },

  // ---------------- Remaja (12–17) ----------------
  { id: "puber", icon: "🌱", minAge: 12, maxAge: 14, weight: 8, once: true,
    auto: (s) => log(s, s.gender === "L" ? `Suaramu mulai pecah dan kumis tipis tumbuh. Teman-teman menertawakan suaramu waktu menyanyi di kelas. ${bump(s, { bahagia: -1 })}` : `Kamu mendapat haid pertama. ${ibu(s)} duduk bersamamu dan menjelaskan cara merawat diri. ${bump(s, { bahagia: -1 })}`) },
  { id: "jerawat", icon: "😖", minAge: 13, maxAge: 18, weight: 5, once: true,
    text: () => "Jerawat besar muncul tepat di tengah dahimu, sehari sebelum foto kelas.",
    choices: [
      { label: "Beli obat jerawat (Rp 75 rb)", run: (s) => { pay(s, 75000); return log(s, `Jerawatnya mengempis pelan-pelan. ${bump(s, { penampilan: 2 })}`); } },
      { label: "Pencet saja", run: (s) => log(s, `Jerawatnya malah meradang dan meninggalkan bekas. ${bump(s, { penampilan: -3, bahagia: -2 })}`, "bad") },
      { label: "Tutupi pakai poni / topi", run: (s) => log(s, `Di foto kelas kamu satu-satunya yang pakai poni miring menutupi dahi. ${bump(s, { bahagia: -1 })}`) },
    ] },
  { id: "hp_disita", icon: "📵", minAge: 12, maxAge: 17, weight: 2, when: (s) => !!s.edu.current,
    auto: (s) => log(s, `HP-mu disita guru karena ketahuan main game waktu pelajaran. Baru dikembalikan seminggu kemudian, setelah orang tuamu datang ke sekolah. ${bump(s, { bahagia: -3, nama: -1 })}`, "bad") },
  { id: "kerja_kelompok", icon: "👥", minAge: 12, maxAge: 22, weight: 2, when: (s) => !!s.edu.current,
    auto: (s, rng) => log(s, pick(rng, [`Kerja kelompok lagi, dan yang benar-benar kerja cuma kamu. Yang lain sibuk "nyari referensi" di TikTok. ${bump(s, { ilmu: 2, bahagia: -2 })}`, `Kerja kelompok di rumah teman berakhir jadi nonton film bareng. Tugasnya dikebut jam dua pagi. ${bump(s, { bahagia: 2, sehat: -1 })}`])) },
  { id: "tryout", icon: "📊", minAge: 15, maxAge: 17, weight: 3, when: (s) => !!s.edu.current,
    auto: (s, rng) => { const ok = chance(rng, s.stats.ilmu / 110); return log(s, ok ? `Nilai tryout-mu masuk sepuluh besar satu sekolah. Guru BK mulai menyarankan kampus negeri. ${bump(s, { bahagia: 4, ilmu: 1 })}` : `Nilai tryout-mu jeblok. Kamu mulai ikut bimbel tiap sore. ${bump(s, { bahagia: -3, ilmu: 2 })}`, ok ? "good" : "neutral"); } },
  { id: "motor_sekolah", icon: "🛵", minAge: 14, maxAge: 16, weight: 1.5,
    text: () => "Teman-temanmu ke sekolah naik motor sendiri, padahal belum punya SIM. Kamu ditawari pinjam motor kakak temanmu.",
    choices: [
      { label: "Ikut bawa motor", run: (s, rng) => chance(rng, 0.25) ? log(s, `Kamu kena razia di perempatan. Motor ditahan dan orang tuamu harus mengurus ke kantor polisi. ${bump(s, { nama: -3, bahagia: -4 })}`, "bad") : log(s, `Kamu merasa keren naik motor ke sekolah, walau deg-degan tiap lihat polisi. ${bump(s, { bahagia: 3 })}`) },
      { label: "Tetap naik angkot / diantar", run: (s) => log(s, `Kamu tetap naik angkot. Lebih lama, tapi aman. ${bump(s, { sehat: 1 })}`) },
    ] },
  { id: "pulang_malam", icon: "🌃", minAge: 14, maxAge: 17, weight: 2,
    text: () => "Kamu pulang jam sebelas malam dari nongkrong. Orang tuamu menunggu di ruang tamu dengan lampu menyala.",
    choices: [
      { label: "Minta maaf", run: (s) => { parents(s).forEach((p) => (p.rel = Math.min(100, p.rel + 2))); return log(s, `Kamu minta maaf dan berjanji kabar-kabar kalau pulang telat. Suasananya mencair. ${bump(s, { nama: 1 })}`); } },
      { label: "Ngeyel, kan cuma nongkrong", run: (s) => { parents(s).forEach((p) => (p.rel = Math.max(0, p.rel - 8))); return log(s, `Kalian bertengkar. Uang jajanmu dipotong sebulan. ${bump(s, { bahagia: -4 })}`, "bad"); } },
    ] },
  { id: "pensi", icon: "🎸", minAge: 14, maxAge: 17, weight: 2,
    text: () => "OSIS mengadakan pensi dan mengundang band lokal. Kelasmu ditantang mengisi satu penampilan.",
    choices: [
      { label: "Ikut tampil", run: (s, rng) => chance(rng, 0.5 + s.stats.karisma / 300) ? log(s, `Penampilan kelasmu pecah! Videonya diunggah akun sekolah. ${bump(s, { karisma: 3, bahagia: 5, nama: 2 })}`, "good") : log(s, `Mikrofonnya mati di tengah lagu. Tetap seru, walau malu. ${bump(s, { bahagia: 1 })}`) },
      { label: "Nonton dari depan panggung", run: (s) => log(s, `Kamu berdesakan di depan panggung sampai suara serak. ${bump(s, { bahagia: 4 })}`) },
    ] },
  { id: "study_tour", icon: "🚌", minAge: 11, maxAge: 17, weight: 4, once: true, when: (s) => !!s.edu.current,
    text: () => "Sekolah mengadakan study tour ke Jogja dan Bali. Biayanya Rp 2,5 juta.",
    choices: [
      { label: "Ikut (orang tua yang bayar)", run: (s, rng) => { const f = addPerson(s, rng, { role: "teman", age: s.age, rel: 62 }); return log(s, `Tiga hari di bus, beli kaos oleh-oleh, dan foto di depan candi. Kamu jadi akrab dengan ${f.name}. ${bump(s, { bahagia: 6 })}`, "good"); } },
      { label: "Nggak ikut, kasihan orang tua", run: (s) => { parents(s).forEach((p) => (p.rel = Math.min(100, p.rel + 4))); return log(s, `Kamu memilih di rumah. Teman-teman pulang membawakan bakpia. ${bump(s, { bahagia: -2, nama: 1 })}`); } },
    ] },
  { id: "putus_cinta", icon: "💔", minAge: 14, maxAge: 30, weight: 1.5, when: (s) => !!sweetheart(s) && !s.queue.length,
    auto: (s) => { const p = sweetheart(s); p.role = "mantan"; return log(s, `${p.name} memutuskanmu lewat chat. Alasannya: "aku mau fokus dulu." Kamu dengar lagu galau berhari-hari. ${bump(s, { bahagia: -8 })}`, "bad"); } },

  // ---------------- Dewasa muda (18–25) ----------------
  { id: "ngekos", icon: "🏠", minAge: 17, maxAge: 25, weight: 6, once: true, when: (s) => inCollege(s) || !!s.job,
    text: () => "Kamu harus ngekos untuk pertama kalinya. Ada dua pilihan dekat kampus/kantor.",
    choices: [
      { label: "Kos murah, kipas angin, kamar mandi luar", run: (s) => log(s, `Kamarnya sempit dan panas, tapi uang makanmu aman. Kamu belajar masak mi instan dengan 7 variasi. ${bump(s, { bahagia: -1, sehat: -1 })}`) },
      { label: "Kos AC, kamar mandi dalam (+Rp 6 jt/th)", run: (s) => { pay(s, 6e6); return log(s, `Kamarnya nyaman. Kamu jadi betah di kamar. ${bump(s, { bahagia: 3, sehat: 1 })}`); } },
    ] },
  { id: "magang", icon: "🗂️", minAge: 19, maxAge: 23, weight: 8, once: true, when: inCollege,
    text: () => "Semester ini kamu wajib magang. Tawaran yang ada:",
    choices: [
      { label: "Startup (tidak dibayar, ilmunya banyak)", run: (s) => log(s, `Kamu magang di startup. Kerjanya seperti karyawan tetap, bayarannya "pengalaman". ${bump(s, { ilmu: 4, bahagia: -2, karisma: 1 })}`) },
      { label: "BUMN / kantor pemerintah", run: (s) => { earn(s, 1.5e6); return log(s, `Kamu magang di kantor besar dan dapat uang saku ${fmt(1.5e6)}. Kerjaannya kebanyakan fotokopi dan input data. ${bump(s, { ilmu: 2, nama: 2 })}`); } },
      { label: "Bantu usaha keluarga", run: (s) => log(s, `Kamu magang di usaha keluarga. Laporan magangnya dikarang sedikit. ${bump(s, { ilmu: 1, bahagia: 1 })}`) },
    ] },
  { id: "loker_scam", icon: "🎣", minAge: 18, maxAge: 40, weight: 1.2, when: (s) => !s.job,
    text: () => "Ada tawaran kerja di luar negeri lewat WhatsApp: gaji Rp 20 juta per bulan, tanpa pengalaman, cukup bayar biaya proses Rp 5 juta.",
    choices: [
      { label: "Bayar, kesempatan langka", run: (s) => { pay(s, 5e6); return log(s, `Setelah transfer, nomornya tidak bisa dihubungi lagi. Itu penipuan. ${bump(s, { bahagia: -8 })}`, "bad"); } },
      { label: "Cek dulu ke BP2MI / Disnaker", run: (s) => log(s, `Perusahaannya tidak terdaftar. Kamu melaporkan nomor itu dan memperingatkan teman-teman. ${bump(s, { ilmu: 1, nama: 2 })}`, "good") },
    ] },
  { id: "kos_berisik", icon: "🔊", minAge: 17, maxAge: 30, weight: 1.5, when: (s) => inCollege(s) || !!s.job,
    auto: (s) => log(s, `Tetangga kosmu karaoke sampai jam dua pagi tiap malam Minggu. ${bump(s, { sehat: -1, bahagia: -2 })}`) },
  { id: "nemu_dompet", icon: "👛", minAge: 10, maxAge: 85, weight: 1,
    text: () => "Kamu menemukan dompet di jalan. Isinya KTP, kartu ATM, dan uang Rp 800 ribu.",
    choices: [
      { label: "Kembalikan ke alamat di KTP", run: (s, rng) => { const reward = chance(rng, 0.5) ? 200000 : 0; if (reward) earn(s, reward); return log(s, `Pemiliknya menangis lega${reward ? ` dan memaksamu menerima ${fmt(reward)}` : ""}. Ceritanya sampai ke grup WA RT. ${bump(s, { nama: 6, bahagia: 3 })}`, "good"); } },
      { label: "Ambil uangnya, buang dompetnya", run: (s) => { earn(s, 800000); return log(s, `Uangnya kamu ambil. Malamnya kamu susah tidur. ${bump(s, { bahagia: -2 })}`); } },
    ] },
  { id: "hp_hilang", icon: "📱", minAge: 13, maxAge: 75, weight: 1,
    auto: (s, rng) => { s.items = (s.items ?? []).filter((i) => !i.id.startsWith("hp_") || chance(rng, 0.5)); return log(s, `HP-mu hilang di ${pick(rng, ["angkot", "kamar mandi umum", "warung makan", "masjid", "konser"])}. Repotnya bukan HP-nya, tapi mengurus ulang semua akun. ${bump(s, { bahagia: -4 })}`, "bad"); } },
  { id: "tilang", icon: "👮", minAge: 17, maxAge: 75, weight: 1.3, when: vehicle,
    text: () => "Kamu diberhentikan polisi karena lampu sein mati dan pajak kendaraan telat.",
    choices: [
      { label: "Terima tilang, bayar denda resmi", run: (s) => { pay(s, 250000); return log(s, `Kamu bayar denda ${fmt(250000)} lewat bank dan mengurus pajak yang telat. Ribet, tapi beres. ${bump(s, { nama: 1 })}`); } },
      { label: "\"Damai di tempat\"", run: (s, rng) => { pay(s, 150000); return chance(rng, 0.15) ? log(s, `Ternyata ada operasi pengawasan internal. Kamu ikut diperiksa sebagai pemberi suap. ${bump(s, { nama: -6, bahagia: -4 })}`, "bad") : log(s, `Kamu menyelipkan ${fmt(150000)}. Urusan selesai, tapi rasanya tidak enak. ${bump(s, { nama: -1 })}`); } },
    ] },
  { id: "mati_lampu", icon: "🕯️", minAge: 3, maxAge: 100, weight: 1.2,
    auto: (s, rng) => log(s, `Listrik padam ${pick(rng, ["semalaman", "enam jam", "pas lagi masak nasi"])}. ${s.age < 13 ? "Kamu main bayangan tangan pakai senter." : "Satu rumah ngobrol di teras pakai lilin, karena HP juga habis baterai."} ${bump(s, { bahagia: s.age < 13 ? 1 : -1 })}`) },

  // ---------------- Dewasa (26–55) ----------------
  { id: "outing_kantor", icon: "🚍", minAge: 20, maxAge: 58, weight: 2, when: (s) => !!s.job && !s.job.informal,
    auto: (s, rng) => { people(s, "rekan", "atasan").forEach((p) => (p.rel = Math.min(100, p.rel + 4))); return log(s, `Kantor mengadakan outing ke ${pick(rng, ["Puncak", "Anyer", "Bandung", "Batu"])}. Ada games tarik tambang dan kamu kebagian joget di api unggun. ${bump(s, { bahagia: 3, karisma: 1 })}`); } },
  { id: "rapat_rt", icon: "🏘️", minAge: 25, maxAge: 80, weight: 1.5, once: true,
    text: () => "Di rapat warga, Pak RT bertanya siapa yang mau jadi bendahara RT periode berikutnya. Semua menunduk.",
    choices: [
      { label: "Bersedia", run: (s) => log(s, `Kamu jadi bendahara RT. Sekarang tiap bulan menagih iuran sampah dari rumah ke rumah. ${bump(s, { nama: 6, bahagia: -1, karisma: 2 })}`, "good") },
      { label: "Pura-pura sibuk lihat HP", run: (s) => log(s, "Akhirnya Pak Darto yang ditunjuk. Kamu selamat untuk tahun ini.") },
    ] },
  { id: "mogok", icon: "🔧", minAge: 18, maxAge: 80, weight: 1.5, when: vehicle,
    auto: (s, rng) => { const n = rint(rng, 3, 15) * 100000; pay(s, n); return log(s, `Kendaraanmu mogok di tengah jalan ${pick(rng, ["pas hujan deras", "pas mau berangkat kerja", "di tanjakan"])}. Bengkel menagih ${fmt(n)}. ${bump(s, { bahagia: -2 })}`, "bad"); } },
  { id: "investasi_bodong", icon: "📈", minAge: 25, maxAge: 70, weight: 1, when: (s) => s.money > 20e6,
    text: () => "Teman lama mengajak investasi \"trading robot\" dengan untung 10% per bulan. Katanya sudah banyak yang balik modal.",
    choices: [
      { label: "Ikut Rp 20 jt", run: (s, rng) => { pay(s, 20e6); if (chance(rng, 0.15)) { earn(s, 26e6); return log(s, `Kamu sempat menarik ${fmt(26e6)} sebelum aplikasinya hilang. Beruntung, banyak yang tidak. ${bump(s, { bahagia: 2 })}`); } return log(s, `Tiga bulan kemudian aplikasinya tidak bisa dibuka. Uang ${fmt(20e6)} lenyap, dan pemiliknya dikabarkan kabur ke luar negeri. ${bump(s, { bahagia: -10 })}`, "bad"); } },
      { label: "Tolak, cek izin OJK dulu", run: (s) => log(s, `Tidak terdaftar di OJK. Kamu menolak dengan sopan. Setahun kemudian kasusnya masuk berita. ${bump(s, { ilmu: 1, nama: 1 })}`, "good") },
    ] },
  { id: "uang_pangkal", icon: "🏫", minAge: 25, maxAge: 65, weight: 4, when: (s) => kids(s).some((k) => [6, 12, 15].includes(k.age)),
    auto: (s, rng) => { const k = kids(s).find((x) => [6, 12, 15].includes(x.age)); const lvl = k.age === 6 ? "SD" : k.age === 12 ? "SMP" : "SMA"; const n = rint(rng, 3, 15) * 1e6 * (k.age === 6 ? 1 : 1.3); pay(s, n); return log(s, `${k.name} masuk ${lvl}. Uang pangkal, seragam, dan buku totalnya ${fmt(n)}. ${bump(s, { bahagia: 1 })}`); } },
  { id: "anak_sakit", icon: "🤒", minAge: 20, maxAge: 60, weight: 2, when: (s) => kids(s).some((k) => k.age < 8),
    auto: (s, rng) => { const k = pick(rng, kids(s).filter((x) => x.age < 8)); pay(s, 400000); return log(s, `${k.name} demam tinggi semalaman. Kamu begadang mengompres dan paginya membawanya ke dokter anak. ${bump(s, { sehat: -1, bahagia: -2 })}`, "bad"); } },
  { id: "mertua_nginap", icon: "🧳", minAge: 24, maxAge: 60, weight: 1.2, when: (s) => !!partner(s),
    auto: (s, rng) => log(s, `Mertuamu menginap dua minggu. ${pick(rng, ["Rumah jadi rapi, tapi semua bumbu dapur pindah tempat.", "Tiap pagi ada nasi goreng, tapi juga pertanyaan kapan tambah anak.", "Kulkas penuh masakan, dan cara kamu mengasuh anak dikomentari."])} ${bump(s, { bahagia: -1 })}`) },
  { id: "telepon_penipu", icon: "☎️", minAge: 45, maxAge: 100, weight: 1.2, when: (s) => kids(s).some((k) => k.age >= 14),
    text: (s) => "Ada telepon dari nomor tak dikenal: \"Bu/Pak, anak Anda kecelakaan dan butuh operasi segera. Transfer Rp 10 juta sekarang!\"",
    choices: [
      { label: "Panik, langsung transfer", run: (s) => { pay(s, 10e6); return log(s, `Setelah transfer, kamu menelepon anakmu. Dia sedang santai di kantor. Uangmu hilang. ${bump(s, { bahagia: -9 })}`, "bad"); } },
      { label: "Tutup, telepon anak sendiri", run: (s) => log(s, `Anakmu baik-baik saja dan malah menertawakan modus lama itu. ${bump(s, { ilmu: 1 })}`, "good") },
    ] },
  { id: "kolesterol", icon: "🩸", minAge: 40, maxAge: 95, weight: 1.5,
    auto: (s) => log(s, `Hasil cek darah: kolesterol dan asam urat tinggi. Dokter melarang jeroan, santan, dan gorengan. ${bump(s, { sehat: -2, bahagia: -2 })}`, "bad") },

  // ---------------- Lansia (56+) ----------------
  { id: "senam_lansia", icon: "🤸", minAge: 55, maxAge: 95, weight: 2,
    auto: (s, rng) => { let t = `Tiap Minggu pagi kamu ikut senam di lapangan kelurahan.`; if (chance(rng, 0.4) && people(s, "teman").length < 10) { const f = addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -5, 5), rel: 55 }); t += ` Kamu jadi akrab dengan ${f.name}.`; } return log(s, `${t} ${bump(s, { sehat: 3, bahagia: 2 })}`); } },
  { id: "cucu_libur", icon: "🧒", minAge: 50, maxAge: 105, weight: 2.5, when: (s) => kids(s).some((k) => k.age >= 25),
    auto: (s, rng) => log(s, `Cucu-cucu menginap waktu libur sekolah. Rumah berantakan, ${pick(rng, ["kue di toples ludes", "TV dikuasai kartun seharian", "kamu diajari main game di HP"])}, tapi kamu tertawa terus. ${bump(s, { bahagia: 6 })}`, "good") },
  { id: "teman_wafat", icon: "🕊️", minAge: 60, maxAge: 110, weight: 1.5,
    auto: (s, rng) => { const old = people(s, "teman").filter((p) => p.age >= 58); const f = old.length ? pick(rng, old) : null; if (f) f.alive = false; return log(s, `${f ? `Kabar duka: ${f.name}, sahabatmu, meninggal dunia.` : "Kabar duka datang dari grup WA alumni: satu lagi teman seangkatanmu berpulang."} Kamu datang melayat dan lama termenung. ${bump(s, { bahagia: -5 })}`, "bad"); } },
  { id: "kacamata", icon: "👓", minAge: 60, maxAge: 110, weight: 2,
    auto: (s) => log(s, `Kamu mencari kacamata ke seluruh rumah selama setengah jam. Ternyata ada di atas kepalamu sendiri.`) },
  { id: "video_call", icon: "📹", minAge: 60, maxAge: 110, weight: 2, when: (s) => kids(s).some((k) => k.age >= 20),
    auto: (s) => { kids(s).forEach((k) => (k.rel = Math.min(100, k.rel + 3))); return log(s, `Anakmu mengajarimu video call. Separuh waktu yang kelihatan cuma jidatmu, tapi kalian tertawa bareng. ${bump(s, { bahagia: 3 })}`); } },
  { id: "ultah_70", icon: "🎂", minAge: 70, maxAge: 70, weight: 40, once: true,
    auto: (s) => { const n = kids(s).length; return log(s, n ? `Anak dan cucu berkumpul merayakan ulang tahunmu yang ke-70. Ada tumpeng, foto keluarga, dan pidato yang bikin semua menangis. ${bump(s, { bahagia: 8 })}` : `Kamu merayakan ulang tahun ke-70 dengan makan bersama tetangga. ${bump(s, { bahagia: 4 })}`, "good"); } },

  // ---------------- Relasi yang berbuah di masa depan ----------------
  { id: "tawaran_teman", icon: "🤝", minAge: 21, maxAge: 55, weight: 3, when: (s) => !s.job && !s.edu.current && network(s, 65).some((p) => p.salary || p.contact),
    prepare: (s, rng) => { const p = pick(rng, network(s, 65).filter((x) => x.salary || x.contact)); const j = JOBS.find((x) => x.id === (EDU_RANK[s.edu.level] >= 4 ? "staf" : "admin_gudang")); return { pid: p.id, name: p.name, who: p.role === "sekelas" ? `teman ${p.stage === "kuliah" ? "kuliah" : "sekolah"}mu` : p.role === "mantan_rekan" ? "mantan rekan kerjamu" : "kenalanmu", job: j.id, title: j.title, salary: j.salary }; },
    text: (s, c) => `${c.name}, ${c.who}, menghubungimu: "Di kantorku lagi butuh ${c.title.toLowerCase()}. Mau aku rekomendasikan? Gajinya sekitar ${fmt(c.salary)}."`,
    choices: [
      { label: "Mau, makasih banget!", run: (s, rng, c) => { s.job = { id: c.job, title: c.title, salary: Math.round(c.salary * (0.95 + rng() * 0.1)), years: 0, perf: 58, rank: 0, rep: 55 }; const p = s.people.find((x) => x.id === c.pid); if (p) p.rel = Math.min(100, p.rel + 6); return log(s, `Berkat rekomendasi ${c.name}, kamu langsung diterima sebagai ${c.title}. Relasi yang kamu jaga selama ini terbayar. ${bump(s, { bahagia: 8 })}`, "big"); } },
      { label: "Tolak dengan sopan", run: (s, rng, c) => log(s, `Kamu berterima kasih ke ${c.name}, tapi memilih mencari jalan sendiri.`) },
    ] },
  { id: "ajak_bisnis", icon: "💼", minAge: 24, maxAge: 60, weight: 1.5, when: (s) => s.money > 15e6 && network(s, 70).length > 0,
    prepare: (s, rng) => { const p = pick(rng, network(s, 70)); return { pid: p.id, name: p.name, biz: pick(rng, ["kedai kopi", "jasa katering", "toko online", "laundry kiloan", "bengkel motor"]) }; },
    text: (s, c) => `${c.name} mengajakmu patungan membuka ${c.biz}. Kamu diminta setor Rp 10 juta sebagai modal.`,
    choices: [
      { label: "Ikut patungan", run: (s, rng, c) => { pay(s, 10e6); const p = s.people.find((x) => x.id === c.pid); const good = chance(rng, 0.35 + (p?.rel ?? 60) / 300); if (good) { const n = rint(rng, 14, 30) * 1e6; earn(s, n); return log(s, `Usaha ${c.biz} bareng ${c.name} jalan. Tahun ini bagi hasilmu ${fmt(n)}. ${bump(s, { bahagia: 6 })}`, "good"); } if (p) p.rel = Math.max(0, p.rel - 15); return log(s, `Usaha ${c.biz} sepi pembeli dan tutup dalam setahun. Modalmu hilang, dan hubunganmu dengan ${c.name} jadi canggung. ${bump(s, { bahagia: -6 })}`, "bad"); } },
      { label: "Tolak, modalnya buat yang lain", run: (s) => log(s, "Kamu menolak dengan halus. Bisnis bareng teman memang berisiko.") },
    ] },
  { id: "headhunter", icon: "🎯", minAge: 26, maxAge: 55, weight: 2, when: (s) => !!s.job && (s.job.rep ?? 50) >= 72 && !s.job.term,
    text: (s) => `Reputasimu di kantor sampai ke perusahaan lain. Seorang headhunter menawarimu posisi ${s.job.title} di tempat baru dengan gaji 30% lebih tinggi.`,
    choices: [
      { label: "Terima tawaran", run: (s) => { s.job.salary = Math.round(s.job.salary * 1.3); s.job.rep = 55; s.job.years = 0; s.people.filter((p) => ["atasan", "rekan"].includes(p.role)).forEach((p) => { if (p.rel >= 60) { p.role = "mantan_rekan"; p.workedAt = p.jobId; delete p.jobId; } else p.gone = true; }); s.people = s.people.filter((p) => !p.gone); return log(s, `Kamu pindah kantor dengan gaji ${fmt(s.job.salary)}/bulan. Rekan-rekan yang dekat tetap jadi bagian jaringanmu. ${bump(s, { bahagia: 6, nama: 2 })}`, "big"); } },
      { label: "Bertahan, minta kenaikan gaji", run: (s, rng) => { const boss = people(s, "atasan")[0]; if (chance(rng, 0.4 + ((boss?.rel ?? 50) - 50) / 100)) { s.job.salary = Math.round(s.job.salary * 1.15); return log(s, `Atasanmu tidak mau kehilanganmu. Gajimu naik jadi ${fmt(s.job.salary)}/bulan. ${bump(s, { bahagia: 4 })}`, "good"); } return log(s, "Kantor tidak menaikkan gajimu. Kamu bertahan karena sudah nyaman dengan timnya."); } },
    ] },
  { id: "mutasi", icon: "📦", minAge: 22, maxAge: 58, weight: 2, when: (s) => !!s.job && (s.job.rep ?? 50) < 28 && people(s, "atasan").length > 0,
    auto: (s) => { s.job.rep = 45; people(s, "rekan").forEach((p) => (p.rel = Math.max(0, p.rel - 10))); return log(s, `Karena dianggap sulit bekerja sama, kamu dimutasi ke cabang di daerah terpencil. Rekan-rekan lama tidak banyak yang pamit. ${bump(s, { bahagia: -6, nama: -2 })}`, "bad"); } },
  { id: "rekan_bela", icon: "🛡️", minAge: 20, maxAge: 58, weight: 1.5, when: (s) => !!s.job && people(s, "rekan").some((p) => p.rel >= 75),
    auto: (s, rng) => { const p = pick(rng, people(s, "rekan").filter((x) => x.rel >= 75)); s.job.perf = Math.min(100, s.job.perf + 6); return log(s, `Waktu proyek timmu bermasalah, ${p.name} pasang badan dan menjelaskan ke atasan bahwa itu bukan salahmu. Punya rekan yang dekat memang penting. ${bump(s, { bahagia: 3 })}`, "good"); } },
  { id: "guru_kabar", icon: "✉️", minAge: 22, maxAge: 70, weight: 1, when: (s) => s.people.some((p) => p.role === "guru" && p.alumni && p.alive),
    auto: (s, rng) => { const g = pick(rng, s.people.filter((p) => p.role === "guru" && p.alumni && p.alive)); g.rel = Math.min(100, g.rel + 5); return log(s, `${g.name}, gurumu dulu, mengirim pesan setelah melihat kabarmu di media sosial: "Bangga sama kamu, Nak." ${bump(s, { bahagia: 4 })}`, "good"); } },
  { id: "dibully_sekolah", icon: "😞", minAge: 9, maxAge: 17, weight: 2, when: (s) => !!s.edu.current && (s.school?.pop ?? 30) < 22,
    text: () => "Beberapa anak di kelas terus mengejek dan mengucilkanmu.",
    choices: [
      { label: "Lapor ke guru BK", run: (s) => log(s, `Guru BK memanggil mereka. Ejekannya berkurang, walau kamu dicap "tukang ngadu". ${bump(s, { bahagia: 1 })}`) },
      { label: "Cari teman di ekskul", run: (s) => { s.school.pop = Math.min(100, (s.school.pop ?? 20) + 8); return log(s, `Kamu menemukan teman-teman yang cocok di ekskul. Sekolah terasa lebih ramah. ${bump(s, { bahagia: 4 })} +8 Popularitas`, "good"); } },
      { label: "Diam saja", run: (s) => log(s, `Kamu memendamnya sendiri. ${bump(s, { bahagia: -6, ilmu: -1 })}`, "bad") },
    ] },

  // ---------------- Ujian ----------------
  { id: "ujian", icon: "📝", minAge: 8, maxAge: 30, weight: 4, when: (s) => ["sd", "smp", "sma", "kuliah"].includes(s.edu.current?.stage),
    text: (s) => `Minggu depan ${s.edu.current.stage === "kuliah" ? "UAS" : s.edu.current.yearsLeft <= 1 ? "ujian kelulusan" : "ujian akhir semester"}. Materinya banyak dan kamu baru baca sedikit.`,
    choices: [
      { label: "Belajar mati-matian", run: (s) => { s.edu.current.examBoost = 10; return log(s, `Kamu belajar sampai larut tiap malam. ${bump(s, { ilmu: 2, bahagia: -2, sehat: -1 })}`); } },
      { label: "Sistem kebut semalam", run: (s, rng) => { s.edu.current.examBoost = chance(rng, 0.5) ? 4 : -4; return log(s, s.edu.current.examBoost > 0 ? "Kebut semalam, dan ternyata soalnya keluar persis yang kamu baca." : "Kebut semalam, tapi soalnya keluar dari bab yang kamu lewati.", s.edu.current.examBoost > 0 ? "good" : "bad"); } },
      { label: "Belajar kelompok", run: (s) => { s.edu.current.examBoost = 6; (s.people ?? []).filter((p) => p.role === "sekelas" && !p.alumni).forEach((p) => (p.rel = Math.min(100, p.rel + 3))); return log(s, `Kalian belajar bareng sambil makan gorengan. ${bump(s, { ilmu: 1, bahagia: 1 })}`); } },
      { label: "Pasrah saja", run: (s) => { s.edu.current.examBoost = -8; return log(s, `Kamu main game sampai pagi dan berharap keajaiban. ${bump(s, { bahagia: 2 })}`); } },
    ] },

  // ---------------- Event musiman (mengikuti tanggal saat kamu bermain) ----------------
  { id: "musim_agustus", icon: "🇮🇩", season: "agustus", minAge: 5, maxAge: 100, weight: 12,
    text: () => "Agustusan! Kampungmu ramai dengan bendera, umbul-umbul, dan panggung hiburan rakyat. Kamu mau ikut apa?",
    choices: [
      { label: "Ikut gerak jalan & pawai", run: (s) => log(s, `Kamu ikut gerak jalan berkostum pejuang. Panas, tapi meriah. ${bump(s, { sehat: 2, bahagia: 4, nama: 2 })}`, "good") },
      { label: "Jadi panitia lomba", run: (s) => log(s, `Kamu sibuk menyiapkan lomba tarik tambang dan balap karung. Warga berterima kasih. ${bump(s, { nama: 4, karisma: 1 })}`, "good") },
      { label: "Nonton panggung dangdut malamnya", run: (s) => log(s, `Kamu joget di depan panggung sampai tengah malam. ${bump(s, { bahagia: 5 })}`) },
    ] },
  { id: "musim_ramadan", icon: "🌙", season: "ramadan", minAge: 8, maxAge: 100, weight: 12,
    text: () => "Ramadan tiba. Jalanan ramai pedagang takjil menjelang magrib, dan grup WA penuh ajakan buka bersama.",
    choices: [
      { label: "Ikut bukber dengan teman lama", run: (s) => { (s.people ?? []).filter((p) => ["teman", "sekelas"].includes(p.role)).forEach((p) => (p.rel = Math.min(100, p.rel + 4))); return log(s, `Bukber berakhir dengan foto bersama dan janji ketemu lagi tahun depan. ${bump(s, { bahagia: 4 })}`, "good"); } },
      { label: "Berbagi takjil di jalan", run: (s) => { pay(s, 300000); return log(s, `Kamu membagikan takjil gratis ke pengendara yang belum sempat berbuka. ${bump(s, { nama: 3, bahagia: 3 })}`, "good"); } },
      { label: "Fokus kerja dan istirahat", run: (s) => log(s, `Kamu menjalani bulan ini dengan tenang. ${bump(s, { sehat: 2 })}`) },
    ] },
  { id: "musim_imlek", icon: "🧧", season: "imlek", minAge: 4, maxAge: 100, weight: 8,
    auto: (s, rng) => { const n = s.age < 18 ? rint(rng, 2, 10) * 50000 : 0; if (n) earn(s, n); return log(s, s.age < 18 ? `Musim Imlek: kamu dapat angpao ${fmt(n)} dan nonton barongsai di kelenteng dekat pasar.` : `Musim Imlek: jalanan penuh lampion merah, dan kamu ikut menonton barongsai bersama tetangga. ${bump(s, { bahagia: 3 })}`, "good"); } },
  { id: "musim_akhir_tahun", icon: "🎄", season: "akhir_tahun", minAge: 12, maxAge: 100, weight: 10,
    text: () => "Akhir tahun: diskon Harbolnas di mana-mana, dan teman-teman mengajak tahun baruan.",
    choices: [
      { label: "Checkout keranjang belanja", run: (s, rng) => { const n = rint(rng, 3, 20) * 100000; pay(s, n); return log(s, `Kamu checkout ${fmt(n)} barang diskon. Paketnya datang satu per satu sampai pertengahan Januari. ${bump(s, { bahagia: 3 })}`); } },
      { label: "Tahun baruan bakar-bakar", run: (s) => log(s, `Jagung bakar, sate, dan kembang api di atap rumah teman. ${bump(s, { bahagia: 5 })}`, "good") },
      { label: "Bikin resolusi tahun depan", run: (s) => { s.traits && (s.traits.disiplin = Math.min(100, (s.traits.disiplin ?? 50) + 3)); return log(s, "Kamu menulis lima resolusi. Kali ini, katamu, pasti dijalankan."); } },
    ] },
  { id: "musim_batik", icon: "👘", season: "batik", minAge: 6, maxAge: 100, weight: 6,
    auto: (s) => log(s, `Hari Batik Nasional: satu kantor/sekolah kompak memakai batik, dan kamu berfoto dengan motif kesayanganmu. ${bump(s, { bahagia: 2, penampilan: 1 })}`) },
];
