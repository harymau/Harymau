// Local flavour: zodiac next to weton, life dreams you pick and chase, and family celebrations (hajatan).
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { bump, log, netWorth, people } from "./core.js";

const fmt = rupiah;

const ZODIAC = [
  [120, "Kaprikornus", "♑"], [219, "Akuarius", "♒"], [320, "Pisces", "♓"], [420, "Aries", "♈"], [521, "Taurus", "♉"], [621, "Gemini", "♊"],
  [722, "Cancer", "♋"], [823, "Leo", "♌"], [923, "Virgo", "♍"], [1023, "Libra", "♎"], [1122, "Skorpio", "♏"], [1222, "Sagitarius", "♐"], [1232, "Kaprikornus", "♑"],
];
const SHIO = ["Monyet", "Ayam", "Anjing", "Babi", "Tikus", "Kerbau", "Macan", "Kelinci", "Naga", "Ular", "Kuda", "Kambing"];

/** Western zodiac from an ISO date (YYYY-MM-DD). */
export function zodiac(iso) {
  if (!iso) return null;
  const [, m, d] = iso.split("-").map(Number);
  const md = m * 100 + d;
  const z = ZODIAC.find(([end]) => md < end);
  return { label: z[1], icon: z[2] };
}
export const shio = (year) => SHIO[((year % 12) + 12) % 12];

// ---------------------------------------------------------------- dreams
export const MAX_DREAMS = 3;
export const DREAMS = [
  { id: "rumah", icon: "🏠", label: "Punya rumah sendiri", done: (s) => (s.properties ?? []).length > 0 || (s.assets ?? []).some((a) => /rumah|apartemen/.test(a.id ?? "")) },
  { id: "nikah", icon: "💍", label: "Menikah", done: (s) => people(s, "pasangan").length > 0 },
  { id: "anak", icon: "👶", label: "Punya anak", done: (s) => people(s, "anak").length > 0 },
  { id: "sarjana", icon: "🎓", label: "Lulus sarjana", done: (s) => ["s1", "s2", "s3"].includes(s.edu?.level) },
  { id: "s2", icon: "📜", label: "Lulus S2 atau lebih", done: (s) => ["s2", "s3"].includes(s.edu?.level) },
  { id: "miliarder", icon: "💰", label: "Kekayaan Rp 1 miliar", done: (s) => netWorth(s) >= 1e9 },
  { id: "triliuner", icon: "🏦", label: "Kekayaan Rp 1 triliun", done: (s) => netWorth(s) >= 1e12 },
  { id: "bos", icon: "🏢", label: "Punya usaha sendiri", done: (s) => (s.businesses ?? []).length > 0 },
  { id: "terkenal", icon: "🌟", label: "Terkenal (1 juta pengikut)", done: (s) => (s.social?.followers ?? 0) >= 1e6 },
  { id: "pejabat", icon: "🏛️", label: "Jadi pejabat publik", done: (s) => s.job?.special === "politik" },
  { id: "keliling", icon: "✈️", label: "Liburan ke 5 tempat", done: (s) => (s.lifeStats?.trips ?? 0) >= 5 },
  { id: "panjang", icon: "🌳", label: "Hidup sampai 90 tahun", done: (s) => s.age >= 90 },
  { id: "cucu", icon: "🧒", label: "Menimang cucu", done: (s) => (s.flags?.cucu ?? 0) > 0 || people(s, "cucu").length > 0 },
  { id: "dermawan", icon: "🤲", label: "Nama baik 90+", done: (s) => s.stats.nama >= 90 },
  { id: "sehat", icon: "💪", label: "Bebas kecanduan sampai 60", done: (s) => s.age >= 60 && !Object.values(s.habits ?? {}).some((v) => v >= 30) },
];

export function setDream(s, id) {
  const d = DREAMS.find((x) => x.id === id);
  if (!d) return { ok: false, msg: "Impian tidak dikenal." };
  if (s.age < 10) return { ok: false, msg: "Impian bisa dipilih mulai usia 10." };
  s.dreams ??= [];
  const i = s.dreams.findIndex((x) => x.id === id);
  if (i >= 0) { if (s.dreams[i].done) return { ok: false, msg: "Impian yang sudah tercapai tidak bisa dihapus." }; s.dreams.splice(i, 1); return { ok: true, msg: `Kamu melepas impian "${d.label}".` }; }
  if (s.dreams.filter((x) => !x.done).length >= MAX_DREAMS) return { ok: false, msg: `Paling banyak ${MAX_DREAMS} impian yang sedang dikejar.` };
  s.dreams.push({ id, since: s.age, done: false });
  return { ok: true, msg: log(s, `Kamu menuliskan impian baru: ${d.label}.`) };
}

/** Marks reached dreams; reaching one gives a big lift. Runs each year and after actions. */
export function checkDreams(s) {
  const out = [];
  for (const x of s.dreams ?? []) {
    if (x.done) continue;
    const d = DREAMS.find((y) => y.id === x.id);
    if (d?.done(s)) { x.done = true; x.at = s.age; out.push(log(s, `🌠 Impian tercapai: ${d.label}! ${bump(s, { bahagia: 12 })}`, "big")); }
  }
  return out;
}

// ---------------------------------------------------------------- hajatan
const kids = (s) => people(s, "anak").filter((p) => p.alive);
const family = (s) => (s.people ?? []).filter((p) => p.alive && ["ayah", "ibu", "pasangan", "anak", "saudara", "eyang", "om", "sepupu", "mertua", "cucu"].includes(p.role));
const warm = (s, n) => { for (const p of family(s)) p.rel = clamp(p.rel + n); };

export const HAJATAN = [
  { id: "aqiqah", cat: "sosial", label: "Aqiqah / selamatan kelahiran", icon: "🐐", minAge: 18, cost: 6e6,
    when: (s) => kids(s).some((k) => k.age <= 1 && !k.selamatan),
    run: (s) => { const k = kids(s).find((x) => x.age <= 1 && !x.selamatan); k.selamatan = true; warm(s, 4); return `Kamu menggelar selamatan untuk ${k.name}: potong kambing, doa bersama, dan nasi kotak untuk tetangga. ${bump(s, { nama: 6, bahagia: 5 })}`; } },
  { id: "tujuh_bulanan", cat: "sosial", label: "Tujuh bulanan / mitoni", icon: "🤰", minAge: 18, cost: 4e6, once: true,
    when: (s) => s.pregnant,
    run: (s, rng) => { warm(s, 3); return `Acara tujuh bulanan kandungan: ${pick(rng, ["siraman dengan air kembang", "rujak tujuh rupa", "pengajian keluarga"])}. Keluarga besar datang mendoakan. ${bump(s, { bahagia: 5, nama: 3 })}`; } },
  { id: "sunatan", cat: "sosial", label: "Hajatan sunatan anak", icon: "🎪", minAge: 25, cost: 12e6,
    when: (s) => kids(s).some((k) => k.gender === "L" && k.age >= 5 && k.age <= 12 && !k.sunat),
    run: (s, rng) => { const k = kids(s).find((x) => x.gender === "L" && x.age >= 5 && x.age <= 12 && !x.sunat); k.sunat = true; k.rel = clamp(k.rel + 8); warm(s, 3); return `${k.name} disunat, lalu kamu menggelar hajatan ${pick(rng, ["dengan organ tunggal", "dengan arak-arakan sisingaan", "sederhana di rumah", "dengan tenda biru dan prasmanan"])}. Amplop dari tamu menutup sebagian biaya. ${bump(s, { nama: 7, bahagia: 4 })}`; } },
  { id: "ultah_anak", cat: "cinta", label: "Pesta ulang tahun anak", icon: "🎂", minAge: 20, cost: 3e6, once: true,
    when: (s) => kids(s).some((k) => k.age >= 1 && k.age <= 12),
    run: (s, rng) => { const k = pick(rng, kids(s).filter((x) => x.age >= 1 && x.age <= 12)); k.rel = clamp(k.rel + 10); return `Kamu mengadakan pesta ulang tahun ${k.name} yang ke-${k.age} ${pick(rng, ["dengan badut dan balon", "di restoran cepat saji", "sederhana dengan tumpeng mini", "bertema superhero"])}. ${bump(s, { bahagia: 5 })}`; } },
  { id: "syukuran_rumah", cat: "sosial", label: "Syukuran rumah baru", icon: "🏡", minAge: 20, cost: 5e6,
    when: (s) => ((s.properties ?? []).length > 0 || (s.assets ?? []).some((a) => /rumah|apartemen/.test(a.id ?? ""))) && !s.flags?.syukuranRumah,
    run: (s) => { s.flags.syukuranRumah = true; warm(s, 3); return `Kamu mengundang tetangga dan keluarga untuk syukuran rumah baru: pengajian, tumpeng, dan doa supaya betah. ${bump(s, { nama: 6, bahagia: 5 })}`; } },
  { id: "hajatan_besar", cat: "sosial", label: "Gelar hajatan besar sekampung", icon: "🎉", minAge: 30, cost: 40e6, once: true,
    run: (s, rng) => {
      warm(s, 5);
      const amplop = Math.round(rint(rng, 10, 45) * 1e6);
      s.money += amplop;
      const t = `Tenda berdiri tiga hari, ${pick(rng, ["orkes dangdut", "wayang semalam suntuk", "gamelan dan tari", "band kampung"])} menghibur warga. Amplop tamu terkumpul ${fmt(amplop)}.`;
      if (chance(rng, 0.15)) return `${t} Sayang, jalan kampung ditutup dan beberapa tetangga mengeluh. ${bump(s, { nama: 2, bahagia: 5 })}`;
      return `${t} Namamu jadi omongan baik sekampung. ${bump(s, { nama: 12, bahagia: 6, karisma: 2 })}`;
    } },
];

