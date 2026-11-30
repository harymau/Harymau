// Activities (by category), side gigs, social media and pets.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { ETHNIC, PETS, SKILLS } from "./data.js";
import { HAJATAN } from "./nusantara.js";
import { loveGender, addPerson, bump, earn, hasAsset, inSchool, log, parents, partner, pay, people, sweetheart } from "./core.js";

const fmt = rupiah;

/** Trains a skill with diminishing returns. Returns "+6 Musik". */
export function train(s, key, rng, lo = 4, hi = 9) {
  s.skills ??= {};
  const before = s.skills[key] ?? 0;
  const gain = Math.max(1, Math.round(rint(rng, lo, hi) * (1 - before / 130)));
  s.skills[key] = clamp(before + gain);
  return `+${s.skills[key] - before} ${SKILLS[key]}`;
}

const crush = (s, rng, extra = {}, ethnicMix = 0.6) =>
  addPerson(s, rng, { role: "gebetan", gender: loveGender(s, rng), age: Math.max(17, s.age + rint(rng, -4, 4)), rel: rint(rng, 30, 50), ethnic: rng() < ethnicMix ? s.ethnic : pick(rng, Object.keys(ETHNIC)), extra });
const single = (s) => !partner(s) && !sweetheart(s);
const followers = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} jt` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(".", ",")} rb` : `${n}`);

export const CATEGORIES = [
  ["sehat", "Kesehatan & tubuh"],
  ["pikiran", "Belajar & keahlian"],
  ["hiburan", "Hiburan & hobi"],
  ["sosial", "Warga & sosial"],
  ["nakal", "Kenakalan & godaan"],
  ["cinta", "Cinta & keluarga"],
  ["medsos", "Media sosial"],
  ["urusan", "Urusan & dokumen"],
];

export const ACTIONS = [
  // ---------------- Kesehatan ----------------
  { id: "olahraga", cat: "sehat", label: "Olahraga pagi", icon: "🏃", minAge: 7, run: (s, rng) => `Kamu ${pick(rng, ["jogging keliling kompleks", "senam pagi di lapangan", "main badminton", "bersepeda ke alun-alun"])}. ${bump(s, { sehat: rint(rng, 2, 5), bahagia: 1 })}` },
  { id: "gym", cat: "sehat", label: "Nge-gym sebulan", icon: "🏋️", minAge: 15, cost: 300000, run: (s, rng) => `Kamu rutin angkat beban sebulan penuh. ${bump(s, { sehat: rint(rng, 4, 7), bahagia: 2, penampilan: rint(rng, 1, 3) })}` },
  { id: "pangkas", cat: "sehat", label: "Potong rambut di barbershop / salon", icon: "💇", minAge: 6, cost: 75000, run: (s, rng) => `Gaya rambut baru bikin kamu makin pede. ${bump(s, { penampilan: rint(rng, 1, 3), bahagia: 1 })}` },
  { id: "skincare", cat: "sehat", label: "Rutin skincare", icon: "🧴", minAge: 13, cost: 300000, run: (s, rng) => `Cuci muka, toner, pelembap, sunscreen. Wajah lebih segar. ${bump(s, { penampilan: rint(rng, 2, 4) })}` },
  { id: "klinik", cat: "sehat", label: "Perawatan klinik kecantikan", icon: "💆", minAge: 18, cost: 3e6, run: (s, rng) => chance(rng, 0.1) ? `Kulitmu malah iritasi karena cocok-cocokan. ${bump(s, { penampilan: -3, bahagia: -3 })}` : `Facial dan perawatan kulit di klinik. Hasilnya terlihat! ${bump(s, { penampilan: rint(rng, 5, 9), bahagia: 2 })}` },
  { id: "ootd", cat: "sehat", label: "Beli baju & gaya baru", icon: "👗", minAge: 12, cost: 500000, run: (s, rng) => `Kamu belanja batik modern dan sneakers lokal. ${bump(s, { penampilan: rint(rng, 2, 4), bahagia: 2 })}` },
  { id: "yoga", cat: "sehat", label: "Yoga & meditasi", icon: "🧘", minAge: 12, run: (s) => `Napas teratur, pikiran lebih jernih. ${bump(s, { bahagia: 4, sehat: 1 })}` },
  { id: "diet", cat: "sehat", label: "Pola makan sehat", icon: "🥗", minAge: 13, run: (s) => `Kamu mengurangi gorengan dan es teh manis. ${bump(s, { sehat: 3, bahagia: -1 })}` },
  { id: "jamu", cat: "sehat", label: "Jamu & pijat tradisional", icon: "🌿", minAge: 14, cost: 75000, run: (s) => `Beras kencur dan pijat urut bikin badan enteng. ${bump(s, { sehat: 2, bahagia: 1 })}` },
  {
    id: "berobat", cat: "sehat", label: "Berobat ke dokter", icon: "🩺", minAge: 0, when: (s) => !!s.sick || s.stats.sehat < 60,
    run: (s, rng) => {
      const cost = s.insurance ? 0 : s.sick ? rint(rng, 1, 3) * s.sick.sev * 150000 : 200000;
      pay(s, cost);
      if (s.sick) { const n = s.sick.name; s.sick = null; return `Kamu berobat (${fmt(cost)} setelah BPJS) dan ${n} terkendali. ${bump(s, { sehat: 8 })}`; }
      return `Dokter menyarankan istirahat dan makan teratur. ${bump(s, { sehat: 4 })}`;
    },
  },
  { id: "checkup", cat: "sehat", label: "Medical check-up", icon: "🧪", minAge: 25, cost: 750000, run: (s) => { if (s.sick) { const n = s.sick.name; s.sick = null; return `Check-up menemukan ${n} lebih awal dan langsung ditangani. ${bump(s, { sehat: 6 })}`; } return `Hasil lab bagus. Dokter cuma bilang "kurangi begadang". ${bump(s, { sehat: 2, bahagia: 1 })}`; } },
  { id: "gigi", cat: "sehat", label: "Ke dokter gigi", icon: "🦷", minAge: 4, cost: 250000, run: (s) => `Gigimu dibersihkan dan ditambal. ${bump(s, { sehat: 2 })}` },
  { id: "psikolog", cat: "sehat", label: "Konseling ke psikolog", icon: "💬", minAge: 13, cost: 400000, when: (s) => s.stats.bahagia < 60, run: (s, rng) => `Kamu bercerita soal beban pikiran dan belajar cara mengelolanya. ${bump(s, { bahagia: rint(rng, 6, 11) })}` },

  // ---------------- Belajar & keahlian ----------------
  { id: "belajar", cat: "pikiran", label: "Belajar giat", icon: "📚", minAge: 5, run: (s, rng) => `Kamu belajar sampai larut malam. ${bump(s, { ilmu: rint(rng, 2, 5), bahagia: -1 })}` },
  { id: "perpus", cat: "pikiran", label: "Ke perpustakaan daerah", icon: "🏛️", minAge: 7, run: (s, rng) => `Kamu membaca ${pick(rng, ["novel Laskar Pelangi", "buku sejarah Majapahit", "ensiklopedia satwa Nusantara", "buku cerita rakyat", "komik sains"])}. ${bump(s, { ilmu: rint(rng, 2, 4), bahagia: 1 })}` },
  { id: "bolos", cat: "pikiran", label: "Bolos sekolah", icon: "🏃‍♂️", minAge: 10, when: (s) => inSchool(s), run: (s, rng) => chance(rng, 0.35) ? `Ketahuan guru BK waktu nongkrong di warnet! Orang tuamu dipanggil. ${bump(s, { nama: -5, bahagia: -3, ilmu: -2 })}` : `Kamu bolos ke ${pick(rng, ["warnet", "sungai", "rumah teman"])}. Seru, tapi ketinggalan pelajaran. ${bump(s, { bahagia: 4, ilmu: -3 })}` },
  { id: "public_speaking", cat: "pikiran", label: "Kursus public speaking", icon: "🎙️", minAge: 13, cost: 1.5e6, run: (s, rng) => `Kamu berlatih bicara di depan umum tanpa gemetar. ${bump(s, { karisma: rint(rng, 4, 8) })}` },
  { id: "teater", cat: "pikiran", label: "Ikut teater / drama", icon: "🎭", minAge: 10, run: (s, rng) => `Kamu tampil di pentas teater sekolah/kampung. ${train(s, "seni", rng, 2, 5)}, ${bump(s, { karisma: rint(rng, 2, 5), bahagia: 2 })}` },
  { id: "lomba", cat: "pikiran", label: "Ikut lomba / olimpiade", icon: "🏆", minAge: 9, when: (s) => inSchool(s), run: (s, rng) => { const win = chance(rng, s.stats.ilmu / 160); return win ? `Kamu juara ${pick(rng, ["olimpiade sains kabupaten", "lomba cerdas cermat", "lomba pidato", "lomba debat"])}! ${bump(s, { nama: 8, bahagia: 6, ilmu: 2 })}` : `Belum juara, tapi pengalaman berharga. ${bump(s, { ilmu: 2 })}`; } },
  { id: "kursus", cat: "pikiran", label: "Kursus bahasa Inggris", icon: "🗣️", minAge: 10, cost: 2.5e6, run: (s, rng) => `Kamu ikut kursus selama tiga bulan. ${bump(s, { ilmu: rint(rng, 4, 8) })}` },
  { id: "coding", cat: "pikiran", label: "Belajar coding", icon: "💻", minAge: 11, cost: 500000, run: (s, rng) => { const lap = (s.items ?? []).some((i) => i.id === "laptop"); return `${lap ? "Dengan laptop sendiri, kamu ngoding tiap malam" : "Kamu ikut bootcamp online pakai laptop pinjaman"} dan bikin aplikasi pertamamu. ${train(s, "kode", rng, lap ? 6 : 4, lap ? 12 : 9)}, ${bump(s, { ilmu: 2 })}`; } },
  { id: "musik", cat: "pikiran", label: "Les musik", icon: "🎸", minAge: 6, cost: 600000, run: (s, rng) => `Kamu latihan ${pick(rng, ["gitar", "keyboard", "kendang", "angklung", "vokal"])}. ${train(s, "musik", rng)}, ${bump(s, { bahagia: 2 })}` },
  { id: "bola", cat: "pikiran", label: "Latihan di SSB / klub bola", icon: "⚽", minAge: 7, maxAge: 30, cost: 150000, run: (s, rng) => `Latihan sore di lapangan. ${train(s, "bola", rng)}, ${bump(s, { sehat: 3 })}` },
  { id: "kelas_akting", cat: "pikiran", label: "Kelas akting", icon: "🎭", minAge: 8, cost: 500000, run: (s, rng) => `Kamu belajar menghayati peran dan berimprovisasi di depan kelas. ${train(s, "akting", rng)}, ${bump(s, { karisma: 1 })}` },
  { id: "bela_diri", cat: "pikiran", label: "Latihan bela diri", icon: "🥋", minAge: 7, cost: 200000, run: (s, rng) => `Kamu latihan ${pick(rng, ["pencak silat", "taekwondo", "karate", "tinju", "muay thai"])} sampai keringat bercucuran. ${train(s, "beladiri", rng)}, ${bump(s, { sehat: 2 })}` },
  { id: "masak", cat: "pikiran", label: "Belajar masak", icon: "🍳", minAge: 10, cost: 200000, run: (s, rng) => `Kamu belajar bikin ${pick(rng, ["rendang", "gudeg", "soto", "pempek", "coto Makassar", "sambal matah", "nasi liwet"])}. ${train(s, "masak", rng)}, ${bump(s, { bahagia: 2 })}` },
  { id: "batik", cat: "pikiran", label: "Membatik / melukis", icon: "🎨", minAge: 8, cost: 150000, run: (s, rng) => `Kamu menorehkan malam dengan canting membentuk motif ${pick(rng, ["kawung", "parang", "mega mendung", "truntum", "sekar jagad"])}. ${train(s, "seni", rng)}, ${bump(s, { bahagia: 3 })}` },
  { id: "aksara", cat: "pikiran", label: "Belajar bahasa & aksara daerah", icon: "📜", minAge: 8, run: (s) => `Kamu belajar ${{ jawa: "aksara Jawa (hanacaraka)", sunda: "aksara Sunda", bali: "aksara Bali", batak: "surat Batak", bugis: "aksara Lontara" }[s.ethnic] ?? "pantun dan peribahasa daerah"}. ${bump(s, { ilmu: 2, nama: 2 })}` },

  // ---------------- Hiburan & hobi ----------------
  { id: "nongkrong", cat: "hiburan", label: "Nongkrong di angkringan", icon: "☕", minAge: 15, cost: 50000, run: (s, rng) => { let t = `Ngopi dan ngobrol ngalor-ngidul sampai tengah malam. ${bump(s, { bahagia: 4 })}`; if (chance(rng, 0.25) && people(s, "teman").length < 8) { const f = addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -3, 3), rel: 55 }); t += ` Kamu kenal ${f.name}.`; } return t; } },
  { id: "balok", cat: "hiburan", label: "Main balok & mobil-mobilan", icon: "🧸", minAge: 1, maxAge: 5, run: (s, rng) => `Kamu ${pick(rng, ["menyusun balok jadi menara lalu merobohkannya", "mendorong mobil-mobilan keliling rumah sambil bilang brum-brum", "memeluk boneka kesayangan"])}. ${bump(s, { bahagia: 4, ilmu: 1 })}` },
  { id: "taman", cat: "hiburan", label: "Main ke taman", icon: "🛝", minAge: 1, maxAge: 7, run: (s, rng) => `Kamu diajak ke taman. ${pick(rng, ["Main perosotan sampai celana kotor.", "Kejar-kejaran dengan burung dara.", "Main ayunan sambil teriak minta didorong lebih tinggi."])} ${bump(s, { bahagia: 4, sehat: 2 })}` },
  { id: "kartun", cat: "hiburan", label: "Nonton kartun", icon: "📺", minAge: 2, maxAge: 10, run: (s, rng) => `Kamu nonton ${pick(rng, ["kartun anak di TV", "video lagu anak di YouTube", "film animasi"])} sampai hafal lagunya. ${bump(s, { bahagia: 3 })}` },
  { id: "mewarnai", cat: "hiburan", label: "Menggambar & mewarnai", icon: "🖍️", minAge: 3, maxAge: 9, run: (s, rng) => `Kamu mewarnai ${pick(rng, ["gambar gunung dengan matahari di tengahnya", "gambar kucing warna ungu", "tembok kamar (dan dimarahi)"])}. ${train(s, "seni", rng, 1, 3)}, ${bump(s, { bahagia: 3 })}` },
  { id: "calistung", cat: "pikiran", label: "Belajar baca, tulis, hitung", icon: "🔤", minAge: 4, maxAge: 7, run: (s) => `Kamu belajar mengeja "i-ni bu-di" dan berhitung pakai jari. ${bump(s, { ilmu: 3 })}` },
  { id: "renang", cat: "sehat", label: "Les renang", icon: "🏊", minAge: 4, maxAge: 14, cost: 300000, run: (s, rng) => chance(rng, 0.2) ? `Kamu kebanyakan minum air kolam, tapi akhirnya bisa mengapung. ${bump(s, { sehat: 2, bahagia: 1 })}` : `Kamu belajar gaya bebas. Makin berani di kolam dalam. ${bump(s, { sehat: 3, bahagia: 2 })}` },
  { id: "mengaji", cat: "pikiran", label: "Ikut kelas agama sore", icon: "📖", minAge: 5, maxAge: 14, run: (s) => `Sore-sore kamu ikut kelas agama di dekat rumah bersama teman sebaya. ${bump(s, { ilmu: 1, nama: 2, bahagia: 1 })}` },
  { id: "dolanan", cat: "hiburan", label: "Main permainan tradisional", icon: "🪁", minAge: 5, maxAge: 13, run: (s, rng) => `Kamu main ${pick(rng, ["gobak sodor", "layangan", "kelereng", "engklek", "petak umpet", "egrang", "congklak"])} sampai dipanggil pulang magrib. ${bump(s, { bahagia: 5, sehat: 2 })}` },
  { id: "gim", cat: "hiburan", label: "Main gim seharian", icon: "🎮", minAge: 7, run: (s) => `Rank naik, tapi mata perih. ${bump(s, { bahagia: 4, ilmu: -1, sehat: -1 })}` },
  { id: "bioskop", cat: "hiburan", label: "Nonton bioskop", icon: "🎬", minAge: 8, cost: 60000, run: (s, rng) => `Kamu nonton film ${pick(rng, ["horor lokal", "komedi keluarga", "animasi", "laga", "drama"])}. ${bump(s, { bahagia: 4 })}` },
  { id: "karaoke", cat: "hiburan", label: "Karaoke", icon: "🎙️", minAge: 14, cost: 150000, run: (s, rng) => `Kamu menyanyikan lagu ${pick(rng, ["dangdut koplo", "pop Sunda", "lagu Batak", "pop 90-an", "campursari"])} sepenuh hati. ${bump(s, { bahagia: 5 })}${(s.skills?.musik ?? 0) > 50 ? " Semua terpukau dengan suaramu!" : ""}` },
  { id: "konser", cat: "hiburan", label: "Nonton konser musik", icon: "🎶", minAge: 14, cost: 400000, run: (s) => `Konser penuh sesak, kamu ikut bernyanyi sampai serak. ${bump(s, { bahagia: 7, sehat: -1 })}` },
  { id: "wayang", cat: "hiburan", label: "Nonton pertunjukan budaya", icon: "🎭", minAge: 6, run: (s, rng) => `Kamu menonton ${pick(rng, ["wayang kulit semalam suntuk", "tari kecak", "reog Ponorogo", "randai Minang", "tor-tor", "lenong Betawi", "jaipongan"])}. ${bump(s, { bahagia: 4, nama: 1, ilmu: 1 })}` },
  { id: "mal", cat: "hiburan", label: "Jalan-jalan ke mal", icon: "🛍️", minAge: 10, cost: 250000, run: (s) => `Cuci mata, beli baju diskonan. ${bump(s, { bahagia: 3 })}` },

  // ---------------- Warga & sosial ----------------
  { id: "ibadah", cat: "sosial", label: "Ibadah & berdoa", icon: "🙏", minAge: 6, run: (s) => `Hatimu terasa lebih tenang. ${bump(s, { bahagia: 3, nama: 1 })}` },
  { id: "kerja_bakti", cat: "sosial", label: "Kerja bakti kampung", icon: "🧹", minAge: 12, run: (s) => `Bersih-bersih selokan bareng warga, ditutup makan gorengan. ${bump(s, { nama: 4, sehat: 1 })}` },
  { id: "ronda", cat: "sosial", label: "Ronda malam", icon: "🔦", minAge: 17, run: (s, rng) => chance(rng, 0.1) ? `Kamu memergoki maling ayam dan jadi pahlawan kampung! ${bump(s, { nama: 9, bahagia: 3 })}` : `Jaga pos ronda sambil main gaple dan pukul kentongan. ${bump(s, { nama: 3, sehat: -1 })}` },
  { id: "karang_taruna", cat: "sosial", label: "Aktif di karang taruna", icon: "🤝", minAge: 15, maxAge: 35, run: (s, rng) => { let t = `Kamu ikut menyiapkan lomba 17-an dan bazar kampung. ${bump(s, { nama: 4, bahagia: 2, karisma: rint(rng, 1, 3) })}`; if (chance(rng, 0.3)) { const f = addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -3, 3), rel: 60 }); t += ` Kamu akrab dengan ${f.name}.`; } return t; } },
  { id: "arisan", once: true, cat: "sosial", label: "Ikut arisan", icon: "🫖", minAge: 20, cost: 1.2e6, run: (s, rng) => { if (chance(rng, 0.25)) { earn(s, 12e6); return `Namamu keluar di kocokan arisan! Kamu dapat ${fmt(12e6)}. ${bump(s, { bahagia: 6 })}`; } return `Iuran arisan setahun dibayar, sambil gosip hangat. ${bump(s, { nama: 2, bahagia: 1 })}`; } },
  { id: "donor", cat: "sosial", label: "Donor darah PMI", icon: "🩸", minAge: 17, when: (s) => s.stats.sehat >= 60, run: (s) => `Kamu donor darah dan dapat mi instan plus susu. ${bump(s, { nama: 4, sehat: -1, bahagia: 2 })}` },
  { id: "berbagi", cat: "sosial", label: "Berbagi ke panti asuhan", icon: "🎁", minAge: 15, cost: 500000, run: (s) => `Kamu membawa sembako dan main bareng anak-anak panti. ${bump(s, { nama: 5, bahagia: 3 })}` },
  { id: "relawan", cat: "sosial", label: "Jadi relawan bencana", icon: "⛑️", minAge: 17, run: (s) => `Kamu membantu dapur umum korban ${["banjir", "gempa", "erupsi"][s.age % 3]}. ${bump(s, { nama: 7, sehat: -2, bahagia: 3 })}` },
  { id: "syukuran", once: true, cat: "sosial", label: "Bikin syukuran / selamatan", icon: "🍚", minAge: 20, cost: 1.5e6, run: (s) => `Kamu mengundang tetangga makan nasi tumpeng dan berdoa bersama. ${bump(s, { nama: 6, bahagia: 3 })}` },
  { id: "mudik", once: true, cat: "sosial", label: "Mudik hari raya", icon: "🚌", minAge: 18, cost: 2e6, when: (s) => parents(s).length > 0, run: (s) => { parents(s).forEach((p) => { p.rel = clamp(p.rel + 10); s.touched[p.id] = true; }); return `Mudik penuh macet, tapi sungkem ke orang tua membuat semua lelah hilang. ${bump(s, { bahagia: 7 })}`; } },
  { id: "ziarah", cat: "sosial", label: "Ziarah ke makam keluarga", icon: "🌸", minAge: 8, when: (s) => s.people.some((p) => !p.alive && ["ayah", "ibu", "saudara", "pasangan", "anak"].includes(p.role)), run: (s) => `Kamu membersihkan makam dan menabur bunga. ${bump(s, { bahagia: 3 })}` },

  // ---------------- Cinta & keluarga ----------------
  { id: "jodoh", cat: "cinta", label: "Kenalan lewat teman", icon: "💘", minAge: 17, when: single, run: (s, rng) => { const p = crush(s, rng); return `Lewat teman, kamu kenalan dengan ${p.name} (${p.age} th, ${ETHNIC[p.ethnic].label}). Lihat di tab Relasi.`; } },
  { id: "aplikasi", cat: "cinta", label: "Coba aplikasi kencan", icon: "📲", minAge: 18, when: single, run: (s, rng) => { if (chance(rng, 0.2)) return `Match-mu ternyata akun palsu. ${bump(s, { bahagia: -3 })}`; const p = crush(s, rng, {}, 0.35); p.rel = rint(rng, 35, 60); return `Kamu match dengan ${p.name} (${p.age} th) dan langsung nyambung ngobrol. ${bump(s, { bahagia: 3 })}`; } },
  { id: "gala", cat: "cinta", label: "Datang ke pesta selebritas", icon: "🥂", minAge: 20, cost: 3e6, when: (s) => single(s) && ((s.traits?.ketenaran ?? 0) >= 35 || s.stats.penampilan >= 80), run: (s, rng) => { if (chance(rng, 0.45)) { const p = crush(s, rng, { celeb: true, job: pick(rng, ["aktor sinetron", "penyanyi", "selebgram", "presenter TV", "atlet nasional"]), salary: rint(rng, 50, 300) * 1e6 }, 0.4); p.rel = rint(rng, 35, 55); return `Di pesta itu kamu berkenalan dengan ${p.name}, ${p.job} yang sering muncul di TV. Kalian bertukar nomor. ${bump(s, { bahagia: 4 })}`; } return `Kamu cuma foto-foto di photobooth dan pulang tanpa kenalan siapa-siapa. ${bump(s, { bahagia: 1 })}`; } },
  { id: "mapan", cat: "cinta", label: "Nongkrong di tempat elite", icon: "🍸", minAge: 20, cost: 1.5e6, when: single, run: (s, rng) => { if (chance(rng, 0.3 + (s.stats.penampilan - 50) / 200)) { const p = crush(s, rng, { rich: true, job: pick(rng, ["pengusaha muda", "anak konglomerat", "direktur startup"]), salary: rint(rng, 60, 250) * 1e6 }, 0.4); return `Di lounge hotel bintang lima kamu berkenalan dengan ${p.name}, ${p.job}. ${bump(s, { bahagia: 3 })}`; } return `Harga minumannya bikin kaget, dan yang kamu temui cuma orang-orang yang sibuk dengan HP. ${bump(s, { bahagia: -1 })}`; } },
  { id: "taaruf", cat: "cinta", label: "Dikenalkan keluarga (ta'aruf)", icon: "🫱", minAge: 20, when: single, run: (s, rng) => { const p = crush(s, rng, { taaruf: true }, 0.8); p.rel = 55; return `Keluarga memperkenalkanmu dengan ${p.name}. Kalau cocok, kalian bisa langsung ke lamaran.`; } },
  { id: "adopsi", cat: "cinta", label: "Adopsi anak", icon: "👶", minAge: 25, cost: 10e6, when: (s) => people(s, "anak").length < 6, run: (s, rng) => { const g = rng() < 0.5 ? "L" : "P"; const k = addPerson(s, rng, { role: "anak", gender: g, age: rint(rng, 0, 6), rel: 70, extra: { adopted: true, ilmu: 50 } }); return `Setelah proses panjang di dinas sosial, kamu mengadopsi ${k.name} (${k.age} th). ${bump(s, { bahagia: 12, nama: 4 })}`; } },

  // ---------------- Media sosial ----------------
  { id: "posting", cat: "medsos", label: "Posting di media sosial", icon: "📸", minAge: 13, run: (s, rng) => postContent(s, rng, false) },
  { id: "live", once: true, cat: "medsos", label: "Live streaming", icon: "🔴", minAge: 17, when: (s) => (s.social?.followers ?? 0) >= 500, run: (s, rng) => { const n = Math.round((s.social.followers * rint(rng, 10, 40)) / 10); earn(s, n); return `Live dua jam, dapat gift ${fmt(n)} dari penonton. ${bump(s, { bahagia: 2, sehat: -1 })}`; } },
  { id: "endorse", once: true, cat: "medsos", label: "Terima endorse", icon: "🤳", minAge: 16, when: (s) => (s.social?.followers ?? 0) >= 10000, run: (s, rng) => { const n = Math.round(s.social.followers * rint(rng, 60, 140)); earn(s, n); if (chance(rng, 0.12)) return `Endorse produk ${fmt(n)}, tapi produknya ternyata abal-abal dan kamu kena hujat. ${bump(s, { nama: -8 })}`; return `Kamu mengulas produk lokal dan dibayar ${fmt(n)}. ${bump(s, { bahagia: 3 })}`; } },

  // ---------------- Urusan & dokumen ----------------
  { id: "sim", cat: "urusan", label: "Bikin SIM", icon: "🪪", minAge: 17, cost: 300000, when: (s) => !s.docs?.sim, run: (s, rng) => { if (chance(rng, 0.45 + s.stats.ilmu / 250)) { s.docs.sim = true; return `Kamu lulus ujian teori dan praktik zig-zag. SIM jadi! ${bump(s, { bahagia: 4 })}`; } return `Gagal di ujian praktik angka 8. Coba lagi tahun depan. ${bump(s, { bahagia: -2 })}`; } },
  { id: "paspor", cat: "urusan", label: "Bikin paspor", icon: "📘", minAge: 17, cost: 650000, when: (s) => !s.docs?.paspor, run: (s) => { s.docs.paspor = true; return `Antre sejak subuh di kantor imigrasi, paspor akhirnya jadi. ${bump(s, { bahagia: 2 })}`; } },
  { id: "pindah", cat: "urusan", label: "Pindah ke kota lain", icon: "🧳", minAge: 18, cost: 3e6, when: (s) => !inSchool(s), run: (s, rng) => { const from = s.place; const all = Object.values(ETHNIC).flatMap((e) => e.places); s.place = pick(rng, all.filter((x) => x !== from)); return `Kamu pindah dari ${from} ke ${s.place}. Lingkungan baru, semangat baru. ${bump(s, { bahagia: 3 })}`; } },
  // ---------------- Kenakalan & godaan (vices with lasting consequences) ----------------
  { id: "rokok", cat: "nakal", label: "Merokok", icon: "🚬", minAge: 13, cost: 30000, run: (s, rng) => { hab(s, "rokok", rng, 8, 14); if (s.age < 18 && chance(rng, 0.35)) { parents(s).forEach((p) => (p.rel = clamp(p.rel - 8))); return `Orang tuamu mencium bau rokok di bajumu dan marah besar. ${bump(s, { bahagia: -3 })}`; } return `Sebatang rokok kretek di pinggir jalan. Lama-lama jadi kebiasaan. ${bump(s, { bahagia: 2, sehat: -1 })}`; } },
  { id: "miras", cat: "nakal", label: "Minum minuman keras", icon: "🍺", minAge: 17, cost: 150000, run: (s, rng) => { hab(s, "miras", rng, 10, 16); if (chance(rng, 0.15)) return `Kamu mabuk berat dan bikin ribut di kampung. Warga melapor ke Pak RT. ${bump(s, { nama: -6, sehat: -3 })}`; if (hasAsset(s, "motor") && chance(rng, 0.08)) return `Kamu nekat pulang naik motor dalam keadaan mabuk dan jatuh. ${bump(s, { sehat: -15, nama: -3 })}`; return `Minum-minum bareng tongkrongan sampai larut. ${bump(s, { bahagia: 4, sehat: -2 })}`; } },
  { id: "begadang", cat: "nakal", label: "Begadang sampai subuh", icon: "🌃", minAge: 14, run: (s) => `Main kartu dan ngobrol sampai azan subuh. ${bump(s, { bahagia: 3, sehat: -2, ilmu: -1 })}` },
  { id: "balap", cat: "nakal", label: "Balapan liar", icon: "🏍️", minAge: 15, when: (s) => hasAsset(s, "motor"), run: (s, rng) => {
    const r = rng();
    if (r < 0.2) { const i = s.assets.findIndex((a) => a.id === "motor"); if (i >= 0) s.assets.splice(i, 1); pay(s, 500000); return `Razia polisi! Motormu disita dan kamu didenda. ${bump(s, { nama: -6, bahagia: -5 })}`; }
    if (r < 0.45) return `Kamu jatuh di tikungan dan dilarikan ke IGD. ${bump(s, { sehat: -rint(rng, 10, 30), bahagia: -4 })}`;
    return `Kamu menang taruhan balapan. Teman-teman bersorak. ${bump(s, { bahagia: 6, karisma: 2, nama: -2 })}`;
  } },
  { id: "clubbing", cat: "nakal", label: "Clubbing / dugem", icon: "🪩", minAge: 18, cost: 750000, run: (s, rng) => { hab(s, "miras", rng, 3, 7); let t = `Malam panjang di klub dengan musik keras. ${bump(s, { bahagia: 6, sehat: -2 })}`; if (single(s) && chance(rng, 0.25)) { const p = crush(s, rng, {}, 0.4); t += ` Kamu berkenalan dengan ${p.name}.`; } return t; } },
  { id: "selingkuh", cat: "nakal", label: "Selingkuh", icon: "💔", minAge: 18, when: (s) => !single(s) && !people(s, "selingkuhan").length, run: (s, rng) => { const p = addPerson(s, rng, { role: "selingkuhan", gender: loveGender(s, rng), age: Math.max(18, s.age + rint(rng, -8, 3)), rel: 55 }); return `Kamu diam-diam menjalin hubungan dengan ${p.name}. Sekali ketahuan, rumah tanggamu bisa hancur. ${bump(s, { bahagia: 3 })}`; } },
  { id: "psk", cat: "nakal", label: "Pakai jasa PSK", icon: "🏨", minAge: 18, cost: 1.5e6, run: (s, rng) => {
    const r = rng();
    let t = "Kamu menyewa jasa PSK. Uangnya habis, dan setelahnya yang tersisa rasa bersalah.";
    if (r < 0.08) { pay(s, 2e6); t = `Razia Satpol PP di hotel! Namamu dicatat dan kamu didenda. Kabarnya menyebar di kampung. ${bump(s, { nama: -15, bahagia: -8 })}`; }
    else if (r < 0.15) { s.sick = { name: "infeksi menular seksual", sev: 5 }; t += " Beberapa minggu kemudian muncul gejala infeksi menular seksual. Segera berobat."; }
    const sp = partner(s) ?? sweetheart(s);
    if (sp && chance(rng, 0.2)) { sp.rel = clamp(sp.rel - 50); t += ` ${sp.name} menemukan buktinya di ponselmu.`; if (sp.role === "pasangan" && chance(rng, 0.6)) { sp.role = "mantan"; t += " Kalian bercerai."; } else if (sp.role === "pacar") { sp.role = "mantan"; t += " Kalian putus."; } }
    return `${t} ${bump(s, { bahagia: -2, nama: -1 })}`;
  } },
  { id: "berhenti", cat: "nakal", label: "Berhenti merokok / minum / judi", icon: "🚭", minAge: 13, when: (s) => (s.habits?.rokok ?? 0) + (s.habits?.miras ?? 0) + (s.habits?.judi ?? 0) > 0, run: (s, rng) => { const k = ["rokok", "miras", "judi"].sort((a, b) => (s.habits[b] ?? 0) - (s.habits[a] ?? 0))[0]; const before = s.habits[k]; const ok = chance(rng, 0.75 - before / 200 + ((s.traits?.tekad ?? 50) - 50) / 150); s.habits[k] = ok ? Math.max(0, before - rint(rng, 25, 45)) : before; return ok ? `Kamu berusaha keras mengurangi ${{ rokok: "rokok", miras: "minuman keras", judi: "judi" }[k]}. Ketergantungan turun ke ${s.habits[k]}/100. ${bump(s, { bahagia: -3, sehat: 2 })}` : `Kamu mencoba berhenti tapi kambuh lagi. ${bump(s, { bahagia: -4 })}`; } },
  { id: "rehab", cat: "nakal", label: "Ikut rehabilitasi", icon: "🏥", minAge: 15, cost: 8e6, when: (s) => (s.habits?.rokok ?? 0) >= 50 || (s.habits?.miras ?? 0) >= 50 || (s.habits?.judi ?? 0) >= 50 || (s.habits?.narkoba ?? 0) >= 20, run: (s, rng) => { s.habits.judi = Math.max(0, (s.habits.judi ?? 0) - rint(rng, 40, 70)); s.habits.rokok = Math.max(0, (s.habits.rokok ?? 0) - rint(rng, 40, 70)); s.habits.miras = Math.max(0, (s.habits.miras ?? 0) - rint(rng, 40, 70)); s.habits.narkoba = Math.max(0, (s.habits.narkoba ?? 0) - rint(rng, 50, 80)); return `Tiga bulan program rehabilitasi dengan pendampingan. Kamu jauh lebih bersih sekarang. ${bump(s, { sehat: 6, bahagia: 2, nama: 3 })}`; } },
];
ACTIONS.push(...HAJATAN);

/** Raises an addiction level (0–100). Addictions cost money and health every year until quit. */
export function hab(s, k, rng, lo, hi) {
  s.habits ??= {};
  s.habits[k] = clamp((s.habits[k] ?? 0) + rint(rng, lo, hi));
}

/** Yearly effect of habits and affairs. */
export function vicesYear(s, rng, flowFn) {
  const h = s.habits ?? {};
  if (h.rokok > 0) {
    flowFn(s, "Rokok", -Math.round((h.rokok / 100) * 11e6));
    bump(s, { sehat: -Math.ceil(h.rokok / 30), penampilan: h.rokok > 60 ? -1 : 0 });
    if (h.rokok < 50) h.rokok = Math.max(0, h.rokok - 6);
  }
  if (h.miras > 0) {
    flowFn(s, "Minuman keras", -Math.round((h.miras / 100) * 15e6));
    bump(s, { sehat: -Math.ceil(h.miras / 25) });
    if (h.miras > 60 && chance(rng, 0.2)) { log(s, `Kecanduan alkohol mulai merusak hidupmu: ribut di rumah dan sering bolos kerja. ${bump(s, { nama: -5, bahagia: -5 })}`, "bad"); if (s.job) s.job.perf = clamp(s.job.perf - 15); }
    if (h.miras < 50) h.miras = Math.max(0, h.miras - 8);
  }
  const affair = people(s, "selingkuhan")[0];
  if (affair) {
    const sp = partner(s) ?? sweetheart(s);
    if (!sp) affair.role = "pacar";
    else if (!sp.open && chance(rng, 0.35)) {
      sp.trust = clamp((sp.trust ?? 70) - 40);
      log(s, `${sp.name} memergoki perselingkuhanmu dengan ${affair.name}. ${bump(s, { bahagia: -12, nama: -10 })}`, "bad");
      sp.rel = clamp(sp.rel - 45);
      affair.role = "mantan";
      if (sp.role === "pasangan" && chance(rng, 0.55)) { sp.role = "mantan"; s.flags.divorced = true; log(s, `${sp.name} menggugat cerai. Anak-anak ikut terluka.`, "bad"); people(s, "anak").forEach((k) => (k.rel = clamp(k.rel - 15))); }
      else if (sp.role === "pacar") sp.role = "mantan";
    }
  }
}

export function postContent(s, rng) {
  s.social ??= { followers: 0 };
  const f = s.social.followers;
  const viral = chance(rng, 0.04 + (s.skills?.musik ?? 0) / 2000 + (s.skills?.seni ?? 0) / 2000);
  const appeal = 1 + ((s.stats.penampilan ?? 50) + (s.stats.karisma ?? 50)) / 120;
  const gain = viral ? Math.round((rint(rng, 5000, 80000) + f * 0.8) * appeal) : Math.round(rint(rng, 5, 60) * (1 + s.stats.nama / 60) * appeal + f * rint(rng, 2, 12) / 100);
  s.social.followers = f + gain;
  s.social.posted = true;
  const what = pick(rng, ["foto makanan", "video joget", "konten review jajanan", "foto liburan", "video tutorial", "konten lucu sehari-hari", "cover lagu"]);
  if (viral) return `${what[0].toUpperCase() + what.slice(1)}-mu viral! Pengikut melonjak +${followers(gain)} (total ${followers(s.social.followers)}). ${bump(s, { bahagia: 8, nama: 4 })}`;
  return `Kamu posting ${what}. +${followers(gain)} pengikut (total ${followers(s.social.followers)}). ${bump(s, { bahagia: 1 })}`;
}
export { followers as formatFollowers };

// ---------------- Side gigs (one-off income) ----------------
export const GIGS = [
  { id: "jaga_warung", label: "Jaga warung tetangga", icon: "🏪", minAge: 12, maxAge: 22, pay: [2e5, 6e5] },
  { id: "takjil", label: "Jualan takjil musiman", icon: "🥤", minAge: 12, pay: [3e5, 1.5e6], risk: 0.15 },
  { id: "ngamen", label: "Ngamen / main musik di kafe", icon: "🎸", minAge: 12, skill: ["musik", 30], pay: [1e5, 1.2e6] },
  { id: "kuli_pasar", label: "Kuli angkut di pasar", icon: "📦", minAge: 16, pay: [4e5, 9e5], sehat: -2 },
  { id: "les_privat", label: "Ngajar les privat", icon: "✏️", minAge: 16, minIlmu: 60, pay: [8e5, 3e6] },
  { id: "jualan_online", label: "Jualan online (reseller)", icon: "📦", minAge: 15, pay: [-5e5, 3.5e6], risk: 0.2 },
  { id: "ojol_harian", label: "Narik ojol paruh waktu", icon: "🛵", minAge: 17, needs: "motor", pay: [1e6, 2.5e6], sehat: -1 },
  { id: "mc", label: "Jadi MC kondangan", icon: "🎤", minAge: 18, minStat: ["karisma", 55], pay: [1e6, 2.5e6] },
  { id: "foto_model", label: "Jadi model foto produk", icon: "📷", minAge: 15, minStat: ["penampilan", 60], pay: [5e5, 3e6] },
  { id: "catering", label: "Terima pesanan katering", icon: "🍱", minAge: 16, skill: ["masak", 35], pay: [1e6, 4e6] },
  { id: "desain", label: "Desain logo / undangan", icon: "🖌️", minAge: 15, skill: ["seni", 35], pay: [5e5, 3e6] },
  { id: "web", label: "Bikin website klien", icon: "🌐", minAge: 16, skill: ["kode", 40], pay: [2e6, 9e6] },
];

export function gigBoard(s) {
  return GIGS.map((g) => {
    let reason = null;
    if (s.age < g.minAge) reason = `Min. usia ${g.minAge}`;
    else if (g.maxAge && s.age > g.maxAge) reason = "Sudah terlalu tua";
    else if (g.skill && (s.skills?.[g.skill[0]] ?? 0) < g.skill[1]) reason = `Butuh ${SKILLS[g.skill[0]]} ${g.skill[1]}`;
    else if (g.minIlmu && s.stats.ilmu < g.minIlmu) reason = `Butuh Ilmu ${g.minIlmu}`;
    else if (g.minNama && s.stats.nama < g.minNama) reason = `Butuh Nama Baik ${g.minNama}`;
    else if (g.minStat && (s.stats[g.minStat[0]] ?? 0) < g.minStat[1]) reason = `Butuh ${g.minStat[0] === "karisma" ? "Karisma" : "Penampilan"} ${g.minStat[1]}`;
    else if (g.needs === "motor" && !hasAsset(s, "motor")) reason = "Butuh motor";
    return { ...g, ok: !reason, reason };
  });
}

export function doGig(s, g, rng) {
  const skillBoost = g.skill ? 1 + (s.skills[g.skill[0]] - g.skill[1]) / 100 : 1;
  const n = Math.round((g.pay[0] + rng() * (g.pay[1] - g.pay[0])) * skillBoost / 1000) * 1000;
  earn(s, n);
  const extra = g.sehat ? bump(s, { sehat: g.sehat }) : "";
  if (n < 0) return `${g.label}: barang tidak laku, kamu rugi ${fmt(-n)}. ${bump(s, { bahagia: -3 })}`;
  return `${g.label}: kamu dapat ${fmt(n)}.${extra ? ` ${extra}` : ""}`;
}

// ---------------- Pets ----------------
export function adoptPet(s, id, rng) {
  const def = PETS.find((p) => p.id === id);
  if (!def) return { ok: false, msg: "Tidak ada." };
  if (s.age < 6) return { ok: false, msg: "Masih terlalu kecil untuk merawat hewan." };
  if (people(s, "peliharaan").length >= 4) return { ok: false, msg: "Rumahmu sudah penuh hewan." };
  if (def.price > 0 && s.money < def.price) return { ok: false, msg: `Uangmu kurang (${fmt(def.price)}).` };
  pay(s, def.price);
  const pet = addPerson(s, rng, { role: "peliharaan", gender: rng() < 0.5 ? "L" : "P", age: rint(rng, 0, 2), rel: 70, name: pick(rng, def.names), extra: { species: def.id, job: def.label, lifespan: rint(rng, def.life[0], def.life[1]) } });
  return { ok: true, msg: log(s, `Kamu ${def.price ? "membeli" : "mengadopsi"} ${def.label.toLowerCase()} dan menamainya ${pet.name}. ${bump(s, { bahagia: 6 })}`, "good") };
}
