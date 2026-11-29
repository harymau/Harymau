// Short scenes for person interactions: a setting, a few lines of dialogue, and the outcome.
// Pure text generation; the engine decides what actually happened.
import { pick } from "./util.js";

/** How children address their parents, by family culture. */
const PARENT_CALL = {
  jawa: ["Bapak", "Ibu"], sunda: ["Apa", "Ema"], batak: ["Amang", "Inang"], minang: ["Apak", "Amak"],
  bugis: ["Ambo", "Indo"], bali: ["Bapa", "Meme"], betawi: ["Babe", "Enyak"], tionghoa: ["Papa", "Mama"],
};
export const parentCall = (ethnic, role) => (PARENT_CALL[ethnic] ?? ["Ayah", "Ibu"])[role === "ayah" ? 0 : 1];
const short = (name) => name.split(" ").filter((w) => !["I", "Ni", "Muhammad", "Siti", "Andi", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"].includes(w))[0] ?? name.split(" ")[0];

/** What the other person calls you, and what you call them. */
function names(s, p) {
  const me = short(s.name);
  switch (p.role) {
    case "ayah": case "ibu": return { you: "Nak", them: parentCall(s.ethnic, p.role) };
    case "anak": return { you: parentCall(s.ethnic, s.gender === "L" ? "ayah" : "ibu"), them: short(p.name) };
    case "saudara": return p.age > s.age ? { you: "Dek", them: p.gender === "L" ? "Bang" : "Kak" } : { you: p.gender === "L" ? "Bang" : "Kak", them: short(p.name) };
    case "pasangan": return { you: pick(Math.random, ["Sayang", "Yang", "Mas", "Dik"].filter((x) => (s.gender === "L" ? x !== "Mas" : x !== "Dik"))), them: "Sayang" };
    case "pacar": case "selingkuhan": return { you: "Sayang", them: short(p.name) };
    case "atasan": return { you: me, them: p.gender === "L" ? "Pak" : "Bu" };
    case "rekan": return { you: me, them: short(p.name) };
    default: return { you: me, them: short(p.name) };
  }
}

const PLACES = {
  rumah: ["di teras rumah sore-sore", "di dapur sambil menunggu nasi matang", "di ruang tamu selepas magrib", "di beranda sambil minum teh manis"],
  luar: ["di angkringan dekat pasar", "di warung kopi langganan", "di bangku taman kota", "di kafe kecil yang baru buka"],
  kantor: ["di pantry kantor", "di ruang rapat yang sepi", "di depan mesin fotokopi", "saat jam makan siang"],
};
const where = (p) => (["ayah", "ibu", "anak", "pasangan", "saudara"].includes(p.role) ? PLACES.rumah : ["atasan", "rekan"].includes(p.role) ? PLACES.kantor : PLACES.luar);

const TOPICS = {
  ayah: ["harga pupuk yang naik lagi", "tim bola kesayangannya", "masa mudanya dulu", "rencana memperbaiki atap rumah"],
  ibu: ["harga cabai di pasar", "tetangga yang baru hajatan", "resep rendang turun-temurun", "kabar saudara di kampung"],
  saudara: ["kenangan waktu kecil", "kerjaannya yang lagi ribet", "rencana mudik bareng", "gebetannya yang baru"],
  anak: ["teman-temannya di sekolah", "cita-citanya", "kartun kesukaannya", "PR yang bikin pusing"],
  pasangan: ["rencana renovasi rumah", "tabungan pendidikan anak", "liburan tahun depan", "kejadian lucu di kantor"],
  default: ["drama terbaru di grup WhatsApp", "harga bensin", "film yang lagi ramai", "rencana usaha kecil-kecilan", "pertandingan timnas"],
};

/**
 * Builds a scene. `o` carries what happened: { ok, amount, relDelta, effects, msg }.
 * Returns { title, scene, lines: [{who: "kamu"|"dia", text}], result }.
 */
export function storyFor(s, p, act, o) {
  const rng = Math.random;
  const n = names(s, p);
  const nm = ["ayah", "ibu"].includes(p.role) ? n.them : short(p.name);
  const place = pick(rng, where(p));
  const topic = pick(rng, TOPICS[p.role] ?? TOPICS.default);
  const L = (who, text) => ({ who, text });
  let title = "", scene = "", lines = [];
  switch (act) {
    case "ngobrol":
      title = "Ngobrol santai";
      scene = `Kamu dan ${nm} duduk ${place}. Obrolan mengalir ke soal ${topic}.`;
      lines = [L("dia", pick(rng, [`Eh ${n.you}, kamu tahu nggak soal ${topic}?`, `${n.you}, akhir-akhir ini aku kepikiran soal ${topic}.`, `Ngomong-ngomong soal ${topic}, aku jadi inget sesuatu...`])), L("kamu", pick(rng, ["Masa sih? Cerita dong.", "Wah, aku juga baru dengar.", "Hahaha, persis kayak dulu ya."])), L("dia", pick(rng, ["Senang deh bisa ngobrol kayak gini.", "Kapan-kapan kita ngobrol lagi ya.", "Jangan sibuk terus, sering-sering mampir."]))];
      break;
    case "curhat":
      title = "Curhat";
      scene = `Malam itu kamu menumpahkan isi hati ke ${nm} ${place}.`;
      lines = [L("kamu", pick(rng, ["Akhir-akhir ini aku capek banget.", "Aku lagi bingung mau ambil keputusan.", "Rasanya semua orang jalan duluan, aku masih di sini-sini aja."])), L("dia", pick(rng, [`Pelan-pelan aja, ${n.you}. Semua ada waktunya.`, `Sini, cerita semuanya. Aku dengerin.`, `Kamu nggak sendirian kok, ${n.you}.`])), L("kamu", "Makasih ya, rasanya jauh lebih lega.")];
      break;
    case "ajak":
      title = "Makan bareng";
      scene = `Kamu mengajak ${nm} makan ${pick(rng, ["bakso urat di ujung gang", "sate padang dekat stasiun", "seblak level lima", "pecel lele kaki lima", "mie ayam langganan", "nasi padang lauk rendang"])}. Kamu yang traktir.`;
      lines = [L("dia", pick(rng, ["Wah, tumben nih ditraktir!", "Enak banget ini, pantesan ramai.", `Makasih ya, ${n.you}.`])), L("kamu", pick(rng, ["Santai, sekali-sekali.", "Habisin, jangan sisa.", "Lain kali gantian ya."]))];
      break;
    case "hadiah":
      title = "Memberi hadiah";
      scene = `Kamu menyerahkan bingkisan berbungkus kertas kado ke ${nm}.`;
      lines = [L("dia", pick(rng, ["Ya ampun, repot-repot amat!", "Buat aku? Serius?", "Kok tahu aku lagi pengin ini?"])), L("kamu", "Nggak repot kok. Semoga suka."), L("dia", "Suka banget. Makasih!")];
      break;
    case "kasih_uang":
      title = "Memberi uang";
      scene = `Kamu menyelipkan amplop berisi uang ke tangan ${nm}.`;
      lines = [L("dia", pick(rng, ["Eh, nggak usah...", "Ini buat apa?", "Aduh, jadi nggak enak."])), L("kamu", "Pakai saja buat keperluan. Jangan dipikirin."), L("dia", "Semoga rezekimu makin lancar.")];
      break;
    case "minta_uang":
      title = "Minta uang";
      scene = `Kamu mendekati ${nm} ${place}, berusaha terdengar santai.`;
      lines = o.ok
        ? [L("kamu", pick(rng, [`${n.them}, boleh minta sedikit uang?`, `${n.them}, lagi butuh buat keperluan nih...`])), L("dia", pick(rng, ["Buat apa? Ya sudah, ini. Jangan boros.", "Nih. Tapi jangan bilang siapa-siapa.", "Pakai baik-baik ya."])), L("kamu", "Makasih banyak!")]
        : [L("kamu", pick(rng, [`${n.them}, boleh minta sedikit uang?`, `${n.them}, lagi butuh buat keperluan nih...`])), L("dia", pick(rng, ["Lagi tanggal tua, maaf ya.", "Kemarin kan sudah. Belajar hemat dulu.", "Aku juga lagi pas-pasan."])), L("kamu", "Iya, nggak apa-apa...")];
      break;
    case "pinjam":
      title = "Pinjam uang";
      scene = `Dengan ragu kamu menghubungi ${nm}.`;
      lines = o.ok
        ? [L("kamu", `${n.them}, aku lagi kepepet. Boleh pinjam dulu? Nanti aku kembalikan.`), L("dia", "Boleh. Tapi jangan lupa dibalikin ya, aku juga butuh."), L("kamu", "Pasti. Janji.")]
        : [L("kamu", `${n.them}, aku lagi kepepet. Boleh pinjam dulu?`), L("dia", pick(rng, ["Waduh, aku juga lagi seret.", "Maaf banget, uangku lagi diputar.", "Yang kemarin aja belum..."])), L("kamu", "Oh, iya. Nggak apa-apa.")];
      break;
    case "bayar":
      title = "Melunasi utang";
      scene = `Kamu menemui ${nm} dan menyerahkan uang yang dulu kamu pinjam.`;
      lines = [L("kamu", "Ini, lunas ya. Makasih sudah nolong waktu itu."), L("dia", "Wah, nggak nyangka secepat ini. Kamu memang bisa dipercaya.")];
      break;
    case "pijat":
      title = "Memijat orang tua";
      scene = `${n.them} mengeluh pundaknya pegal. Kamu mengambil minyak kayu putih dan mulai memijat.`;
      lines = [L("dia", `Aduh, enak... Pinter kamu, ${n.you}.`), L("kamu", `${n.them} jangan kerja terlalu berat.`), L("dia", "Namanya juga orang tua. Lihat kamu sehat saja sudah senang.")];
      break;
    case "liburan_bareng":
      title = "Liburan bersama";
      scene = `Kamu mengajak ${nm} liburan. Tiga hari tanpa memikirkan pekerjaan.`;
      lines = [L("dia", pick(rng, ["Sudah lama nggak jalan-jalan kayak gini.", "Pemandangannya bagus banget!", "Foto dulu, foto dulu!"])), L("kamu", "Kita harus sering-sering begini."), L("dia", "Makasih sudah ngajak.")];
      break;
    case "main":
      title = p.role === "anak" ? "Bermain bersama" : "Menghabiskan waktu";
      scene = p.role === "anak" ? `Kamu menemani ${nm} main ${pick(rng, ["layangan di lapangan", "lego di ruang tengah", "petak umpet", "sepeda keliling kompleks"])}.` : `Kamu dan ${nm} ${pick(rng, ["main PS sampai larut", "nongkrong di angkringan", "nonton bola bareng", "jalan-jalan naik motor"])}.`;
      lines = p.role === "anak" ? [L("dia", `${n.you}, lagi! Sekali lagi!`), L("kamu", "Oke, tapi habis ini mandi ya."), L("dia", "Yeay!")] : [L("dia", "Kayak zaman dulu ya."), L("kamu", "Iya, kangen juga.")];
      break;
    case "dongeng": {
      const tale = pick(rng, ["Malin Kundang", "Timun Mas", "Sangkuriang", "Bawang Merah Bawang Putih", "Si Kancil", "Keong Mas", "Danau Toba", "Roro Jonggrang"]);
      title = "Dongeng sebelum tidur";
      scene = `Lampu kamar diredupkan. Kamu membacakan kisah ${tale} untuk ${nm}.`;
      lines = [L("dia", `${n.you}, terus gimana ceritanya?`), L("kamu", "Pelan-pelan... matanya ditutup dulu."), L("dia", "Besok cerita lagi ya..."), L("kamu", `Iya. Selamat tidur, ${nm}.`)];
      break;
    }
    case "ajari":
      title = "Mengajari PR";
      scene = `Di meja makan, ${nm} menyodorkan buku PR ${pick(rng, ["matematika", "IPA", "bahasa Inggris", "IPS"])} dengan muka kusut.`;
      lines = [L("dia", `${n.you}, ini susah banget...`), L("kamu", "Coba lihat. Nah, langkah pertamanya begini."), L("dia", "Ooh! Ternyata gitu doang!")];
      break;
    case "jajan":
      title = "Uang saku";
      scene = `Kamu memberi ${nm} uang saku.`;
      lines = [L("dia", `Makasih, ${n.you}!`), L("kamu", "Jangan dihabiskan buat jajan semua ya. Sisihkan buat ditabung.")];
      break;
    case "nasihat":
      title = "Nasihat";
      scene = `Kamu duduk berdua dengan ${nm} dan bicara dari hati ke hati.`;
      lines = [L("kamu", pick(rng, ["Hormati orang yang lebih tua, ya.", "Sekolah itu bekal paling berharga.", "Pilih teman yang baik, mereka menentukan jalanmu.", "Kalau punya uang, sisihkan sebagian."])), L("dia", pick(rng, ["Iya, aku ingat.", "Hmm... iya deh.", "Kenapa tiba-tiba serius?"]))];
      break;
    case "cari_muka":
      title = "Mendekati atasan";
      scene = `Kamu mengetuk pintu ruangan ${n.them} ${nm} sambil membawa oleh-oleh.`;
      lines = [L("kamu", `Ini sedikit oleh-oleh, ${n.them}.`), L("dia", "Wah, repot-repot. Kerjaanmu juga bagus belakangan ini."), L("kamu", "Terima kasih, saya akan terus berusaha.")];
      break;
    case "ngopi":
      title = "Ngopi bareng rekan";
      scene = `Sore itu kamu dan ${nm} turun ke warung kopi depan kantor.`;
      lines = [L("dia", "Deadline minggu ini gila ya."), L("kamu", "Kita bagi tugas aja biar cepat."), L("dia", "Setuju. Untung ada kamu.")];
      break;
    case "gosip":
      title = "Gosip kantor";
      scene = `${nm} mendekat dan berbisik ${place}.`;
      lines = [L("dia", pick(rng, ["Kamu udah dengar? Katanya ada yang mau dimutasi.", "Bonus tahun ini katanya dipotong.", "Si itu ketahuan pulang cepat terus."])), L("kamu", "Serius? Dari mana kamu tahu?"), L("dia", "Rahasia ya. Jangan bilang siapa-siapa.")];
      break;
    case "pdkt":
      title = "PDKT";
      scene = `Malam-malam kamu dan ${nm} saling berbalas chat.`;
      lines = [L("dia", "Belum tidur?"), L("kamu", "Belum, lagi kepikiran seseorang."), L("dia", "Siapa? 🙈"), L("kamu", "Rahasia. Besok aku kasih tahu.")];
      break;
    case "tembak":
      title = "Menyatakan perasaan";
      scene = `Kamu mengajak ${nm} bertemu ${place}. Jantungmu berdegup kencang.`;
      lines = o.ok
        ? [L("kamu", `${nm}, aku suka sama kamu. Mau jadi pacarku?`), L("dia", "Aku... juga suka sama kamu."), L("kamu", "Serius?"), L("dia", "Iya. Mulai hari ini kita jalan bareng.")]
        : [L("kamu", `${nm}, aku suka sama kamu. Mau jadi pacarku?`), L("dia", "Maaf... aku belum siap. Kita temenan dulu ya."), L("kamu", "Oh... iya, aku ngerti.")];
      break;
    case "kencan":
      title = "Kencan";
      scene = `Kamu dan ${nm} ${pick(rng, ["makan malam di kafe rooftop", "nonton bioskop dan berbagi popcorn", "jalan-jalan di alun-alun", "melihat matahari terbenam di pantai", "naik bianglala pasar malam"])}.`;
      lines = [L("dia", pick(rng, ["Malam ini sempurna.", "Aku senang banget hari ini.", "Jangan cepat-cepat pulang ya."])), L("kamu", pick(rng, ["Aku juga.", "Kita ulangi lagi minggu depan.", "Kamu cantik/ganteng banget malam ini."].map((t) => t.replace("cantik/ganteng", p.gender === "P" ? "cantik" : "ganteng"))))];
      break;
    case "bulan_madu":
      title = "Bulan madu";
      scene = `Kamu dan ${nm} terbang ke pulau impian. Ombak, pasir putih, dan tidak ada notifikasi kantor.`;
      lines = [L("dia", "Aku nggak percaya kita sudah menikah."), L("kamu", "Ini awal cerita kita."), L("dia", "Selamanya, ya.")];
      break;
    case "anak":
      title = "Program punya anak";
      scene = `Kamu dan ${nm} berbicara serius soal menambah anggota keluarga.`;
      lines = o.ok ? [L("dia", "Sayang... aku telat. Tadi aku cek, garisnya dua."), L("kamu", "Serius? Alhamdulillah... kita mau jadi orang tua!")] : [L("dia", "Belum rezeki bulan ini."), L("kamu", "Nggak apa-apa. Kita sabar, yang penting kita sehat.")];
      break;
    case "maaf":
      title = "Minta maaf";
      scene = `Kamu menemui ${nm}. Suasana masih canggung.`;
      lines = [L("kamu", "Aku minta maaf soal yang kemarin. Aku salah."), L("dia", "...Iya. Aku juga terlalu keras."), L("kamu", "Kita baikan ya?"), L("dia", "Iya.")];
      break;
    case "debat":
      title = "Bertengkar";
      scene = `Percakapan dengan ${nm} memanas soal ${pick(rng, ["uang", "hal sepele yang menumpuk", "omongan orang", "janji yang tidak ditepati"])}.`;
      lines = [L("dia", pick(rng, ["Kamu selalu begitu!", "Kamu nggak pernah dengerin aku!", "Terserah kamu deh!"])), L("kamu", pick(rng, ["Kamu juga sama aja!", "Aku capek ribut terus.", "Ya sudah, pikir aja sendiri."])), L("dia", "...")];
      break;
    case "putus":
      title = "Putus";
      scene = `Kamu mengajak ${nm} bicara. Kalian sama-sama tahu arah obrolan ini.`;
      lines = [L("kamu", "Kayaknya kita lebih baik jalan masing-masing."), L("dia", "Kalau itu maumu... semoga kamu bahagia.")];
      break;
    case "cerai":
      title = "Bercerai";
      scene = `Di ruang sidang Pengadilan Agama/Negeri, kamu dan ${nm} duduk berjauhan.`;
      lines = [L("dia", "Aku harap kita tetap baik demi anak-anak."), L("kamu", "Iya. Maafkan aku.")];
      break;
    case "main_pet": case "makan_pet": case "vet":
      title = act === "vet" ? "Ke dokter hewan" : act === "makan_pet" ? "Makanan spesial" : "Bermain dengan peliharaan";
      scene = act === "vet" ? `${nm} diperiksa dokter hewan. Ia sedikit gemetar di meja periksa.` : act === "makan_pet" ? `${nm} langsung berlari begitu mendengar bunyi wadah makanan.` : `Kamu bermain dengan ${nm} sampai ia kelelahan.`;
      lines = [L("dia", pick(rng, ["*mengibas-ngibaskan ekor*", "*mendengkur pelan*", "*melompat kegirangan*", "*menatapmu dengan mata berbinar*"]))];
      break;
    case "lamar":
      title = o.ok ? "Lamaran diterima" : "Lamaran";
      scene = o.ok ? `Keluargamu datang ke rumah ${nm} membawa seserahan. Setelah basa-basi panjang, juru bicara keluarga menyampaikan maksud kedatangan.` : `Kamu dan keluarga datang melamar ${nm}.`;
      lines = o.ok ? [L("dia", "Insyaallah, aku bersedia."), L("kamu", "Terima kasih sudah mau menua bersamaku.")] : [L("dia", "Keluarga kami butuh waktu untuk berpikir..."), L("kamu", "Kami akan menunggu.")];
      break;
    default:
      title = "Interaksi";
      scene = o.msg ?? "";
  }
  return { title, scene, lines, result: o.msg, delta: o.relDelta ?? 0, who: { name: p.name, role: p.role, gender: p.gender, call: n.them } };
}
