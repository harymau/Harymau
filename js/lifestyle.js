// Lifestyle: shopping (things you own and that wear out), holidays, and hobbies that grow with
// practice. Prices are 2020s Indonesian street prices; effects stay modest so money does not buy
// happiness outright.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { addDebt, addPerson, bump, log, partner, people, repeat, doneThisYear } from "./core.js";

const fmt = rupiah;
const SKIP = ["I", "Ni", "Muhammad", "Siti", "Andi", "Wayan", "Made", "Nyoman", "Ketut", "Putu", "Kadek", "Komang", "Gede"];
const first = (name) => name.split(" ").find((w) => !SKIP.includes(w)) ?? name.split(" ")[0];
const uid = () => `i${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`;

// ============================ Shop ============================
export const SHOP_CATS = [["gadget", "Gadget"], ["fashion", "Fashion"], ["rumah", "Rumah"], ["hobi", "Alat hobi"]];

/**
 * life: years before it breaks. once: stat change on purchase. yearly: stat change each year while owned.
 * upkeep: yearly running cost. resale: share of price you get back when new. collect: value drifts (can rise).
 */
export const ITEMS = [
  { id: "hp_murah", cat: "gadget", icon: "📱", label: "HP entry-level", price: 1.8e6, minAge: 10, life: 3, once: { bahagia: 3 }, resale: 0.5 },
  { id: "hp_mid", cat: "gadget", icon: "📱", label: "HP kelas menengah", price: 4.5e6, minAge: 12, life: 4, once: { bahagia: 4 }, resale: 0.55 },
  { id: "hp_flagship", cat: "gadget", icon: "📲", label: "HP flagship terbaru", price: 19e6, minAge: 15, life: 5, once: { bahagia: 6, penampilan: 2, nama: 1 }, resale: 0.6 },
  { id: "laptop", cat: "gadget", icon: "💻", label: "Laptop", price: 9e6, minAge: 12, life: 5, once: { bahagia: 3 }, resale: 0.45, note: "Latihan coding lebih efektif" },
  { id: "tablet", cat: "gadget", icon: "📟", label: "Tablet", price: 5.5e6, minAge: 8, life: 4, once: { bahagia: 3 }, resale: 0.45 },
  { id: "konsol", cat: "gadget", icon: "🎮", label: "Konsol game", price: 8e6, minAge: 8, life: 6, once: { bahagia: 6 }, yearly: { bahagia: 2 }, resale: 0.5, note: "Senang tiap tahun, tapi waktu belajar berkurang" },
  { id: "jam_pintar", cat: "gadget", icon: "⌚", label: "Smartwatch", price: 3e6, minAge: 14, life: 4, once: { bahagia: 2 }, yearly: { sehat: 1 }, resale: 0.35 },
  { id: "kamera", cat: "gadget", icon: "📷", label: "Kamera mirrorless", price: 15e6, minAge: 15, life: 7, once: { bahagia: 4 }, resale: 0.6, note: "Hobi fotografi naik lebih cepat" },
  { id: "earbuds", cat: "gadget", icon: "🎧", label: "Earbuds nirkabel", price: 0.6e6, minAge: 12, life: 2, once: { bahagia: 2 }, resale: 0.25 },

  { id: "sneakers", cat: "fashion", icon: "👟", label: "Sneakers brand lokal", price: 0.7e6, minAge: 10, life: 2, once: { penampilan: 2, bahagia: 2 }, resale: 0.3 },
  { id: "sneakers_ltd", cat: "fashion", icon: "👟", label: "Sneakers edisi terbatas", price: 6e6, minAge: 15, life: 10, once: { penampilan: 3, bahagia: 4 }, resale: 0.9, collect: 0.25, note: "Bisa dijual lebih mahal kalau lagi dicari" },
  { id: "batik_tulis", cat: "fashion", icon: "👘", label: "Batik tulis", price: 2.5e6, minAge: 15, life: 10, once: { penampilan: 2, karisma: 1, nama: 1 }, resale: 0.4 },
  { id: "jas", cat: "fashion", icon: "🤵", label: "Setelan jas / kebaya modern", price: 3.5e6, minAge: 17, life: 8, once: { penampilan: 3, karisma: 2 }, resale: 0.3 },
  { id: "parfum", cat: "fashion", icon: "🧴", label: "Parfum", price: 1.2e6, minAge: 14, consumable: true, once: { penampilan: 2, bahagia: 1 } },
  { id: "tas_branded", cat: "fashion", icon: "👜", label: "Tas branded", price: 45e6, minAge: 18, life: 15, once: { penampilan: 4, nama: 3, bahagia: 4 }, resale: 0.7, collect: 0.1 },
  { id: "jam_mewah", cat: "fashion", icon: "⌚", label: "Jam tangan mewah", price: 90e6, minAge: 20, life: 30, once: { penampilan: 4, nama: 5, karisma: 2 }, resale: 0.8, collect: 0.08 },
  { id: "kacamata", cat: "fashion", icon: "👓", label: "Kacamata gaya", price: 0.9e6, minAge: 12, life: 3, once: { penampilan: 2 }, resale: 0.2 },

  { id: "kulkas", cat: "rumah", icon: "🧊", label: "Kulkas dua pintu", price: 4.5e6, minAge: 18, life: 10, once: { bahagia: 2 }, yearly: { bahagia: 1 }, resale: 0.3 },
  { id: "mesin_cuci", cat: "rumah", icon: "🫧", label: "Mesin cuci", price: 3.5e6, minAge: 18, life: 8, once: { bahagia: 2 }, yearly: { bahagia: 1 }, resale: 0.3 },
  { id: "ac", cat: "rumah", icon: "❄️", label: "AC 1 PK", price: 5e6, minAge: 18, life: 8, once: { bahagia: 3 }, yearly: { bahagia: 1, sehat: 1 }, upkeep: 1.8e6, resale: 0.3, note: "Tagihan listrik naik ±Rp 150 rb/bln" },
  { id: "tv", cat: "rumah", icon: "📺", label: "Smart TV 50 inci", price: 6e6, minAge: 18, life: 7, once: { bahagia: 3 }, yearly: { bahagia: 1 }, resale: 0.3 },
  { id: "kasur", cat: "rumah", icon: "🛏️", label: "Kasur premium", price: 9e6, minAge: 18, life: 10, once: { bahagia: 3 }, yearly: { sehat: 1 }, resale: 0.15 },
  { id: "sofa", cat: "rumah", icon: "🛋️", label: "Sofa ruang tamu", price: 7e6, minAge: 18, life: 10, once: { bahagia: 2, nama: 1 }, resale: 0.25 },
  { id: "purifier", cat: "rumah", icon: "🌬️", label: "Air purifier", price: 2.5e6, minAge: 18, life: 6, once: { bahagia: 1 }, yearly: { sehat: 1 }, upkeep: 0.4e6, resale: 0.25 },

  { id: "sepeda", cat: "hobi", icon: "🚲", label: "Sepeda lipat", price: 6e6, minAge: 10, life: 8, once: { bahagia: 3 }, resale: 0.5, hobby: "gowes" },
  { id: "joran", cat: "hobi", icon: "🎣", label: "Set alat pancing", price: 1.5e6, minAge: 10, life: 6, once: { bahagia: 2 }, resale: 0.4, hobby: "mancing" },
  { id: "gitar", cat: "hobi", icon: "🎸", label: "Gitar akustik", price: 2.2e6, minAge: 8, life: 12, once: { bahagia: 2 }, resale: 0.5, hobby: "musik" },
  { id: "kemah", cat: "hobi", icon: "🏕️", label: "Perlengkapan naik gunung", price: 4e6, minAge: 15, life: 6, once: { bahagia: 2 }, resale: 0.35, hobby: "gunung" },
  { id: "raket", cat: "hobi", icon: "🏸", label: "Raket badminton bagus", price: 1.4e6, minAge: 8, life: 4, once: { bahagia: 2 }, resale: 0.3, hobby: "badminton" },
  { id: "sepatu_lari", cat: "hobi", icon: "🏃", label: "Sepatu lari", price: 1.8e6, minAge: 12, life: 2, once: { bahagia: 2 }, resale: 0.2, hobby: "lari" },
  { id: "oven", cat: "hobi", icon: "🧁", label: "Oven & mixer", price: 3e6, minAge: 14, life: 8, once: { bahagia: 2 }, resale: 0.35, hobby: "baking" },
  { id: "monstera", cat: "hobi", icon: "🪴", label: "Tanaman hias langka", price: 4e6, minAge: 15, life: 12, once: { bahagia: 3 }, resale: 0.7, collect: 0.45, hobby: "tanaman", note: "Harganya naik-turun mengikuti tren" },
  { id: "murai", cat: "hobi", icon: "🐦", label: "Burung murai batu", price: 9e6, minAge: 17, life: 10, once: { bahagia: 3 }, upkeep: 1.2e6, resale: 0.8, collect: 0.2, hobby: "kicau" },
];
export const ITEM = Object.fromEntries(ITEMS.map((x) => [x.id, x]));

/** A different set of items is on promo each year ("Harbolnas", tanggal kembar). */
function promoFor(s) {
  let h = 0;
  for (const c of `${s.name}|${s.age}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const ids = new Set();
  for (let i = 0; ids.size < 4 && i < 40; i++) { h = (h * 1103515245 + 12345) >>> 0; ids.add(ITEMS[h % ITEMS.length].id); }
  const pct = 20 + (h % 4) * 10;
  return { ids, pct, label: pick(() => (h % 1000) / 1000, ["Promo 12.12", "Harbolnas", "Flash sale gajian", "Promo 11.11", "Cuci gudang akhir tahun"]) };
}

export function shopList(s) {
  const promo = promoFor(s);
  return ITEMS.map((x) => {
    const price = promo.ids.has(x.id) ? Math.round((x.price * (100 - promo.pct)) / 100 / 1000) * 1000 : x.price;
    const owned = (s.items ?? []).filter((i) => i.id === x.id).length;
    const reason = s.age < x.minAge ? `Min. usia ${x.minAge}` : "";
    return { ...x, price, base: x.price, promo: promo.ids.has(x.id) ? promo : null, owned, ok: !reason, reason };
  });
}

/**
 * method: "resmi" (official store, full price), "marketplace" (10% cheaper, risk of a fake or a
 * scam), "paylater" (no cash needed, becomes a pinjol-style debt with interest).
 */
export function buyItem(s, id, method = "resmi", rng = Math.random) {
  const x = shopList(s).find((i) => i.id === id);
  if (!x) return { ok: false, msg: "Barang tidak ditemukan." };
  if (!x.ok) return { ok: false, msg: x.reason };
  s.items ??= [];
  let price = x.price;
  if (method === "marketplace") price = Math.round(price * 0.9);
  if (method === "paylater") {
    if (s.age < 18) return { ok: false, msg: "PayLater hanya untuk usia 18 ke atas." };
    addDebt(s, { type: "pinjol", label: `PayLater ${x.label}`, amount: price * 1.12, rate: 0.3 });
  } else {
    if (s.money < price) return { ok: false, msg: `Uangmu kurang (butuh ${fmt(price)}).` };
    s.money -= price;
  }
  let note = "";
  let life = x.life;
  if (method === "marketplace" && chance(rng, 0.1)) {
    if (chance(rng, 0.4)) {
      log(s, `Paket ${x.label} yang kamu tunggu ternyata berisi batu bata. Penjualnya menghilang dan dana tidak kembali.`, "bad");
      return { ok: true, msg: `Kamu kena tipu! Paket ${x.label} isinya batu bata. ${bump(s, { bahagia: -6 })}` };
    }
    life = Math.max(1, Math.round((life ?? 2) / 3));
    note = " Sayangnya barangnya KW, kualitasnya jauh di bawah aslinya.";
  }
  const words = method === "paylater" ? "pakai PayLater" : method === "marketplace" ? "lewat marketplace" : "di toko resmi";
  const msg = `Kamu membeli ${x.label} ${words} seharga ${fmt(price)}${x.promo ? ` (${x.promo.label} −${x.promo.pct}%)` : ""}.${note} ${bump(s, x.once ?? {})}`;
  if (!x.consumable) s.items.push({ uid: uid(), id: x.id, label: x.label, paid: price, value: Math.round(price * (x.resale ?? 0.3)), age: 0, life, fake: !!note });
  log(s, msg, "neutral");
  return { ok: true, msg };
}

export function sellItem(s, itemUid) {
  const i = (s.items ?? []).findIndex((x) => x.uid === itemUid);
  if (i < 0) return { ok: false, msg: "Barang tidak ditemukan." };
  const it = s.items[i];
  const n = it.fake ? Math.round(it.value * 0.2) : it.value;
  s.money += n;
  s.items.splice(i, 1);
  const msg = log(s, `Kamu menjual ${it.label} bekas seharga ${fmt(n)}.`);
  return { ok: true, msg };
}

// ============================ Holidays ============================
export const DESTINATIONS = [
  { id: "puncak", region: "lokal", icon: "⛰️", label: "Puncak / Lembang", cost: 1.2e6, sights: ["kebun teh berkabut", "jagung bakar di pinggir jalan", "villa dengan air yang dingin banget"] },
  { id: "jogja", region: "lokal", icon: "🏯", label: "Yogyakarta", cost: 3e6, sights: ["Malioboro malam hari", "sunrise di Candi Borobudur", "gudeg di pinggir jalan jam dua pagi"] },
  { id: "malang", region: "lokal", icon: "🍎", label: "Malang & Batu", cost: 3e6, sights: ["petik apel", "Jatim Park", "bakso Malang yang asli"] },
  { id: "pangandaran", region: "lokal", icon: "🏖️", label: "Pangandaran", cost: 2e6, sights: ["Green Canyon", "pantai yang ramai keluarga", "ikan bakar di pasar ikan"] },
  { id: "bali", region: "domestik", icon: "🌴", label: "Bali", cost: 7e6, sights: ["sunset di Uluwatu", "sawah Tegallalang", "pantai di Nusa Penida"] },
  { id: "lombok", region: "domestik", icon: "🏝️", label: "Lombok & Gili", cost: 6e6, sights: ["snorkeling di Gili", "Bukit Merese", "ayam taliwang yang pedas"] },
  { id: "toba", region: "domestik", icon: "🌊", label: "Danau Toba", cost: 5e6, sights: ["Pulau Samosir", "rumah adat Batak di Tomok", "kopi Sidikalang"] },
  { id: "bromo", region: "domestik", icon: "🌋", label: "Bromo", cost: 4e6, sights: ["sunrise di Penanjakan", "lautan pasir", "naik jip jam tiga pagi"] },
  { id: "labuan_bajo", region: "domestik", icon: "🦎", label: "Labuan Bajo", cost: 12e6, sights: ["komodo di Pulau Rinca", "Pulau Padar", "Pink Beach"] },
  { id: "raja_ampat", region: "domestik", icon: "🐠", label: "Raja Ampat", cost: 25e6, sights: ["Piaynemo", "menyelam di antara terumbu karang", "pulau-pulau karst"] },
  { id: "maladewa", region: "eksklusif", icon: "🏖️", label: "Resor pulau pribadi di Maladewa", cost: 120e6, sights: ["vila di atas air", "makan malam di bawah laut", "snorkeling bersama pari manta"] },
  { id: "pesiar", region: "eksklusif", icon: "🛳️", label: "Pelayaran mewah Mediterania", cost: 180e6, sights: ["Santorini saat senja", "kasino di Monako", "suite dengan balkon laut"] },
  { id: "antartika", region: "eksklusif", icon: "🐧", label: "Ekspedisi Antartika", cost: 350e6, sights: ["koloni penguin kaisar", "gunung es raksasa", "aurora di langit selatan"] },
  { id: "kl", region: "luar", icon: "🏙️", label: "Kuala Lumpur", cost: 6e6, sights: ["Menara Petronas", "Batu Caves", "nasi lemak"] },
  { id: "singapura", region: "luar", icon: "🦁", label: "Singapura", cost: 9e6, sights: ["Marina Bay", "Universal Studios", "hawker centre"] },
  { id: "bangkok", region: "luar", icon: "🛕", label: "Bangkok", cost: 8e6, sights: ["Wat Arun", "pasar Chatuchak", "mango sticky rice"] },
  { id: "tokyo", region: "luar", icon: "🗼", label: "Tokyo", cost: 28e6, sights: ["persimpangan Shibuya", "bunga sakura", "ramen tengah malam"] },
  { id: "seoul", region: "luar", icon: "🏯", label: "Seoul", cost: 24e6, sights: ["Gyeongbokgung pakai hanbok", "Myeongdong", "jalan-jalan di Hongdae"] },
  { id: "eropa", region: "luar", icon: "🗺️", label: "Eropa (tur 10 hari)", cost: 55e6, sights: ["Menara Eiffel", "kanal di Amsterdam", "salju di Swiss"] },
];
export const TRIP_STYLES = { hemat: { label: "Hemat (backpacker)", mult: 0.6, joy: 0.8 }, standar: { label: "Standar", mult: 1, joy: 1 }, mewah: { label: "Mewah", mult: 2.4, joy: 1.25 } };
const REGION_JOY = { lokal: 5, domestik: 9, luar: 12, eksklusif: 18 };

/** Who can come along: alone, partner, family (partner + kids under 18), parents, or friends. */
export function companions(s) {
  const sp = partner(s) ?? people(s, "pacar")[0];
  const kids = people(s, "anak").filter((k) => k.age < 18);
  const out = [{ id: "sendiri", label: "Sendiri (solo trip)", people: [] }];
  if (sp) out.push({ id: "pasangan", label: `Berdua dengan ${first(sp.name)}`, people: [sp] });
  if (sp && kids.length) out.push({ id: "keluarga", label: `Satu keluarga (${kids.length + 2} orang)`, people: [sp, ...kids] });
  const par = people(s, "ayah", "ibu");
  if (par.length) out.push({ id: "ortu", label: "Ajak orang tua", people: par });
  const fr = people(s, "teman").sort((a, b) => b.rel - a.rel).slice(0, 3);
  if (fr.length) out.push({ id: "teman", label: "Bareng teman (patungan)", people: fr, split: true });
  return out;
}

export function tripCost(s, destId, style = "standar", comp = "sendiri") {
  const d = DESTINATIONS.find((x) => x.id === destId);
  const c = companions(s).find((x) => x.id === comp) ?? companions(s)[0];
  const heads = 1 + (c.split ? 0 : c.people.reduce((t, p) => t + (p.role === "anak" && p.age < 12 ? 0.5 : 1), 0));
  return Math.round((d.cost * TRIP_STYLES[style].mult * heads) / 1e5) * 1e5;
}

const TRIP_EVENTS = [
  { p: 0.12, text: "Pesawatmu delay empat jam. Kamu makan mi instan seharga Rp 45 ribu di bandara.", d: { bahagia: -2 } },
  { p: 0.08, text: "HP-mu hampir dicopet di keramaian. Untung kamu sadar.", d: { bahagia: -1 } },
  { p: 0.07, text: "Kamu kena diare gara-gara kebanyakan jajan pedas.", d: { sehat: -3 } },
  { p: 0.08, text: "Hujan turun dua hari penuh. Rencana jalan-jalan banyak yang batal.", d: { bahagia: -3 } },
  { p: 0.06, money: 0.15, text: "Dompetmu hilang di jalan. Untung KTP sempat difoto.", d: { bahagia: -4 } },
  { p: 0.1, text: "Kamu kenalan dengan sesama wisatawan dan keterusan ngobrol sampai malam.", friend: true, d: { bahagia: 2 } },
  { p: 0.1, text: "Foto liburanmu ramai di medsos.", followers: true, d: { bahagia: 2, penampilan: 1 } },
  { p: 0.12, text: "Kamu pulang bawa oleh-oleh untuk satu kantor. Bagasi kelebihan lima kilo.", d: { nama: 1 }, money: 0.05 },
  { p: 0.1, text: "Cuaca cerah sepanjang perjalanan. Semua rencana berjalan mulus.", d: { bahagia: 2 } },
];

export function takeTrip(s, destId, style = "standar", comp = "sendiri", rng = Math.random) {
  const d = DESTINATIONS.find((x) => x.id === destId);
  if (!d) return { ok: false, msg: "Tujuan tidak dikenal." };
  if (s.age < 17) return { ok: false, msg: "Liburan sendiri baru bisa mulai usia 17." };
  if (["luar", "eksklusif"].includes(d.region) && !s.docs?.paspor) return { ok: false, msg: "Butuh paspor dulu. Urus di Kegiatan → Urusan." };
  const c = companions(s).find((x) => x.id === comp) ?? companions(s)[0];
  const cost = tripCost(s, destId, style, c.id);
  if (s.money < cost) return { ok: false, msg: `Uangmu kurang (butuh ${fmt(cost)}).` };
  s.money -= cost;
  const n = repeat(s, "liburan");
  const st = TRIP_STYLES[style];
  const sights = [...d.sights].sort(() => rng() - 0.5).slice(0, 2);
  const moments = [];
  const ev = TRIP_EVENTS.filter((e) => chance(rng, e.p)).slice(0, 2);
  let extra = {};
  for (const e of ev) {
    if (e.money) { const lost = Math.round(cost * e.money); s.money -= lost; moments.push(`${e.text} (−${fmt(lost)})`); }
    else moments.push(e.text);
    if (e.friend && people(s, "teman").length < 10) { const f = addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -4, 4), rel: 50 }); moments[moments.length - 1] += ` Namanya ${f.name}.`; }
    if (e.followers) { s.social ??= { followers: 0 }; s.social.followers += Math.round(rint(rng, 80, 600) * (1 + s.social.followers / 5000)); }
    for (const [key, v] of Object.entries(e.d)) extra[key] = (extra[key] ?? 0) + v;
  }
  const joy = Math.round(REGION_JOY[d.region] * st.joy * (c.people.length ? 1.15 : 1));
  for (const p of c.people) p.rel = clamp(p.rel + rint(rng, 6, 14));
  let workNote = "";
  if (s.job && n >= 2) { s.job.perf = clamp(s.job.perf - 6); workNote = " Jatah cutimu habis, atasan mulai mengernyit."; }
  const stats = { bahagia: joy + (extra.bahagia ?? 0), sehat: 2 + (extra.sehat ?? 0) };
  for (const key of ["nama", "penampilan"]) if (extra[key]) stats[key] = extra[key];
  const effect = bump(s, stats);
  delete s._scale;
  const who = c.id === "sendiri" ? "sendirian" : c.id === "teman" ? `bareng ${c.people.map((p) => first(p.name)).join(", ")}` : c.id === "ortu" ? "bersama orang tua" : c.id === "keluarga" ? "satu keluarga" : `berdua dengan ${first(c.people[0].name)}`;
  const scene = `Kamu liburan ke ${d.label} ${who}, gaya ${st.label.toLowerCase()}. Yang paling berkesan: ${sights.join(" dan ")}.`;
  const msg = `${scene}${moments.length ? " " + moments.join(" ") : ""}${workNote} Biaya ${fmt(cost)}. ${effect}`;
  log(s, msg, "good");
  const lead = c.people[0];
  const lines = c.id === "sendiri" ? [] : [
    { who: "dia", text: pick(rng, c.id === "ortu" ? ["Udaranya enak ya. Beda sama di rumah.", "Sudah lama nggak jalan-jalan begini."] : c.id === "teman" ? ["Gila, nggak nyangka akhirnya jadi juga trip kita.", "Habis ini langsung bikin grup buat trip berikutnya."] : ["Makasih ya udah ngajak ke sini.", "Kapan-kapan ke sini lagi ya."]) },
    { who: "kamu", text: pick(rng, ["Iya. Harus sering-sering begini.", "Capek, tapi senang."]) },
  ];
  const story = { title: `Liburan ke ${d.label}`, scene, lines, result: msg, delta: 0, moments, who: lead ? { name: lead.name, role: lead.role, gender: lead.gender, call: first(lead.name) } : { name: s.name, role: "", gender: s.gender, call: "Kamu" } };
  return { ok: true, msg, story };
}

// ============================ Hobbies ============================
/**
 * per: what one session gives. skill: trains a talent. yearlyCost: running cost while active.
 * gear: shop item that makes practice more effective. club: community joined at level 30.
 * contest: level-60 event. earn: level-80 way to make money from it.
 */
export const HOBBIES = [
  { id: "mancing", icon: "🎣", label: "Mancing", minAge: 8, cost: 50000, per: { bahagia: 3 }, gear: "joran", club: "grup mancing kampung", contest: "lomba mancing galatama", earn: { label: "Jual hasil pancingan", pay: [0.5e6, 2e6] } },
  { id: "gowes", icon: "🚴", label: "Gowes", minAge: 10, cost: 30000, per: { sehat: 3, bahagia: 2 }, gear: "sepeda", club: "komunitas gowes Minggu pagi", contest: "fun bike 50 km", earn: null },
  { id: "lari", icon: "🏃", label: "Lari", minAge: 10, cost: 0, per: { sehat: 4, bahagia: 1 }, gear: "sepatu_lari", club: "klub lari kota", contest: "half marathon", earn: null },
  { id: "gunung", icon: "🥾", label: "Naik gunung", minAge: 15, cost: 600000, per: { sehat: 3, bahagia: 4 }, gear: "kemah", club: "kelompok pecinta alam", contest: "pendakian ke puncak Rinjani", risk: 0.04, earn: { label: "Jadi pemandu pendakian", pay: [1e6, 4e6] } },
  { id: "futsal", icon: "⚽", label: "Futsal", minAge: 10, cost: 50000, per: { sehat: 3, bahagia: 2, karisma: 1 }, skill: "bola", club: "tim futsal kantor/kampung", contest: "turnamen futsal antarkampung", risk: 0.05, earn: null },
  { id: "badminton", icon: "🏸", label: "Badminton", minAge: 8, cost: 40000, per: { sehat: 3, bahagia: 2 }, gear: "raket", club: "PB bulu tangkis dekat rumah", contest: "turnamen bulu tangkis tingkat kota", earn: null },
  { id: "fotografi", icon: "📸", label: "Fotografi", minAge: 12, cost: 100000, per: { bahagia: 3, penampilan: 0 }, skill: "seni", gear: "kamera", club: "komunitas foto hunting bareng", contest: "pameran foto", earn: { label: "Terima jasa foto wisuda & prewedding", pay: [2e6, 8e6] } },
  { id: "musik", icon: "🎸", label: "Ngeband", minAge: 12, cost: 100000, per: { bahagia: 4, karisma: 1 }, skill: "musik", gear: "gitar", club: "band bareng teman", contest: "festival band", earn: { label: "Manggung di kafe & kondangan", pay: [1.5e6, 6e6] } },
  { id: "baking", icon: "🧁", label: "Baking", minAge: 12, cost: 150000, per: { bahagia: 3 }, skill: "masak", gear: "oven", club: "grup baking di WA", contest: "lomba kue tingkat kecamatan", earn: { label: "Buka PO kue kering lebaran", pay: [2e6, 7e6] } },
  { id: "tanaman", icon: "🪴", label: "Tanaman hias", minAge: 12, cost: 80000, per: { bahagia: 3 }, gear: "monstera", club: "komunitas pencinta tanaman", contest: "kontes tanaman hias", earn: { label: "Jual bibit & stek tanaman", pay: [0.5e6, 4e6] } },
  { id: "kicau", icon: "🐦", label: "Burung kicau", minAge: 15, cost: 100000, per: { bahagia: 3 }, gear: "murai", yearlyCost: 1.2e6, club: "paguyuban kicau mania", contest: "lomba kicau burung", earn: { label: "Ikut lomba berhadiah & jual anakan", pay: [1e6, 6e6] } },
  { id: "baca", icon: "📚", label: "Baca buku", minAge: 8, cost: 100000, per: { ilmu: 3, bahagia: 2 }, club: "klub buku", contest: "lomba resensi buku", earn: null },
  { id: "menulis", icon: "✍️", label: "Menulis cerita", minAge: 12, cost: 0, per: { ilmu: 2, bahagia: 2, karisma: 1 }, club: "komunitas penulis online", contest: "lomba menulis cerpen", earn: { label: "Terbitkan cerita bersambung di aplikasi baca", pay: [0.5e6, 8e6] } },
  { id: "gaming", icon: "🕹️", label: "Main game kompetitif", minAge: 10, cost: 50000, per: { bahagia: 4, sehat: -1 }, club: "squad mabar", contest: "turnamen esports kampus", earn: { label: "Streaming main game", pay: [0.3e6, 5e6] } },
  { id: "catur", icon: "♟️", label: "Catur", minAge: 7, cost: 0, per: { ilmu: 3, bahagia: 1 }, club: "klub catur pos ronda", contest: "kejuaraan catur kabupaten", earn: null },
  { id: "modif", icon: "🏍️", label: "Modifikasi motor", minAge: 17, cost: 500000, per: { bahagia: 4, nama: 0 }, needsAsset: "motor", yearlyCost: 2e6, club: "klub motor", contest: "kontes modifikasi", earn: { label: "Terima jasa modif & servis", pay: [1e6, 5e6] } },
];
export const HOBBY = Object.fromEntries(HOBBIES.map((x) => [x.id, x]));

export function hobbyList(s) {
  s.hobbies ??= {};
  return HOBBIES.map((h) => {
    const st = s.hobbies[h.id];
    const reason = s.age < h.minAge ? `Min. usia ${h.minAge}` : h.needsAsset && !(s.assets ?? []).some((a) => a.id === h.needsAsset) ? "Butuh motor" : "";
    const hasGear = !!h.gear && (s.items ?? []).some((i) => i.id === h.gear);
    return { ...h, lvl: st?.lvl ?? 0, years: st?.years ?? 0, active: !!st, hasGear, ok: !reason && (!h.cost || s.money >= h.cost), reason: reason || (h.cost && s.money < h.cost ? `Butuh ${fmt(h.cost)}` : ""), earned: doneThisYear(s, `hobiuang:${h.id}`) };
  });
}

const LEVEL_NAME = (lvl) => (lvl >= 80 ? "Jago" : lvl >= 60 ? "Mahir" : lvl >= 30 ? "Rutin" : lvl >= 10 ? "Pemula" : "Baru coba");
export { LEVEL_NAME };

export function practiceHobby(s, id, rng = Math.random) {
  const h = hobbyList(s).find((x) => x.id === id);
  if (!h) return { ok: false, msg: "Hobi tidak dikenal." };
  if (!h.ok) return { ok: false, msg: h.reason };
  s.money -= h.cost;
  const st = (s.hobbies[id] ??= { lvl: 0, years: 0, since: s.age });
  const n = repeat(s, `hobi:${id}`);
  const before = st.lvl;
  const gain = Math.max(1, Math.round(rint(rng, 5, 10) * (h.hasGear ? 1.4 : 1) * (1 - before / 120) * (n > 3 ? 0.5 : 1)));
  st.lvl = clamp(before + gain);
  const parts = [];
  if (h.skill) {
    s.skills ??= {};
    s.skills[h.skill] = clamp((s.skills[h.skill] ?? 0) + Math.max(1, Math.round(gain / 2)));
  }
  let text = pick(rng, HOBBY_LINES[id] ?? [`Kamu meluangkan waktu untuk ${h.label.toLowerCase()}.`]);
  if (h.risk && chance(rng, h.risk)) { text += " Sayangnya kamu cedera dan harus istirahat."; parts.push(bump(s, { sehat: -6 })); }
  // milestones
  if (before < 30 && st.lvl >= 30 && h.club) {
    const f = people(s, "teman").length < 10 ? addPerson(s, rng, { role: "teman", age: s.age + rint(rng, -6, 6), rel: 55 }) : null;
    text += ` Kamu mulai aktif di ${h.club}${f ? ` dan akrab dengan ${f.name}` : ""}.`;
  }
  if (before < 60 && st.lvl >= 60 && h.contest) {
    const win = chance(rng, 0.35 + st.lvl / 400);
    if (win) { const prize = rint(rng, 5, 30) * 100000; s.money += prize; text += ` Kamu juara di ${h.contest} dan dapat hadiah ${fmt(prize)}!`; parts.push(bump(s, { nama: 4, bahagia: 4 })); }
    else text += ` Kamu ikut ${h.contest}. Belum juara, tapi dapat banyak pengalaman.`;
  }
  if (before < 80 && st.lvl >= 80 && h.earn) text += ` Sekarang kamu cukup jago untuk menghasilkan uang: ${h.earn.label.toLowerCase()}.`;
  const msg = `${text} (${h.label} ${LEVEL_NAME(st.lvl)}, ${st.lvl}/100) ${bump(s, h.per)}${parts.length ? " " + parts.join(" ") : ""}`.replace(/\s+/g, " ").trim();
  delete s._scale;
  log(s, msg, "neutral");
  return { ok: true, msg };
}

/** Once a year, a well-developed hobby can earn money. */
export function cashHobby(s, id, rng = Math.random) {
  const h = hobbyList(s).find((x) => x.id === id);
  if (!h?.earn) return { ok: false, msg: "Hobi ini tidak menghasilkan uang." };
  if (h.lvl < 80) return { ok: false, msg: "Butuh level 80 dulu." };
  if (h.earned) return { ok: false, msg: "Sudah tahun ini." };
  repeat(s, `hobiuang:${id}`);
  delete s._scale;
  const n = Math.round(rint(rng, h.earn.pay[0] / 1000, h.earn.pay[1] / 1000) * 1000 * (0.7 + h.lvl / 200));
  s.money += n;
  s.ledgerNow ??= {};
  s.ledgerNow["Penghasilan hobi"] = (s.ledgerNow["Penghasilan hobi"] ?? 0) + n;
  const msg = log(s, `${h.earn.label}: kamu dapat ${fmt(n)} dari hobi ${h.label.toLowerCase()}.`, "good");
  return { ok: true, msg };
}

const HOBBY_LINES = {
  mancing: ["Subuh-subuh kamu sudah di pinggir empang. Dapat tiga ekor nila.", "Seharian nunggu, umpan habis dimakan, ikannya nggak naik-naik.", "Strike! Ikan mas dua kilo, langsung dibakar bareng teman."],
  gowes: ["Minggu pagi gowes 30 km, ditutup sarapan bubur ayam.", "Kamu gowes keliling kota sebelum jalanan ramai."],
  lari: ["Lari pagi lima kilometer. Napas mulai lebih panjang.", "Kamu lari sore di GOR sambil dengar podcast."],
  gunung: ["Kamu mendaki semalaman dan sampai puncak tepat saat matahari terbit.", "Pendakian akhir pekan, kabut tebal tapi seru."],
  futsal: ["Futsal malam Jumat. Kamu cetak dua gol.", "Main futsal sampai lapangan disewa orang lain."],
  badminton: ["Main badminton di GOR kelurahan sampai baju basah.", "Rally panjang bikin kamu ngos-ngosan tapi puas."],
  fotografi: ["Kamu hunting foto di pasar tradisional saat pagi.", "Kamu belajar memotret lanskap waktu golden hour."],
  musik: ["Latihan band di studio sewaan dua jam.", "Kamu belajar lagu baru sampai jari pegal."],
  baking: ["Kamu bikin brownies. Bagian pinggirnya agak gosong, tapi habis juga.", "Bolu pandanmu mengembang sempurna."],
  tanaman: ["Kamu repotting tanaman dan bikin stek baru.", "Daun baru tumbuh. Kamu memotretnya dari lima sudut."],
  kicau: ["Kamu menjemur burung pagi-pagi dan melatih kicauannya.", "Burungmu makin rajin bunyi setelah ganti pakan."],
  baca: ["Kamu menamatkan satu novel dalam seminggu.", "Kamu baca buku sejarah sampai lupa waktu."],
  menulis: ["Kamu menulis satu bab cerita baru.", "Ceritamu dapat komentar pertama dari pembaca."],
  gaming: ["Kamu push rank semalaman.", "Main bareng squad sampai jam dua pagi."],
  catur: ["Kamu main catur di pos ronda. Menang dua, kalah satu.", "Kamu belajar pembukaan baru dari video."],
  modif: ["Kamu ganti knalpot dan velg motor.", "Seharian di bengkel, tangan penuh oli."],
};

// ============================ Yearly upkeep ============================
/** Items age and wear out; hobbies cost money and fade if neglected. Called from finances(). */
export function lifestyleYear(s, rng, flowFn) {
  s.items ??= [];
  s.hobbies ??= {};
  const yearly = {};
  const broken = [];
  let upkeep = 0;
  for (const it of [...s.items]) {
    const def = ITEM[it.id];
    if (!def) continue;
    it.age = (it.age ?? 0) + 1;
    upkeep += def.upkeep ?? 0;
    for (const [k, v] of Object.entries(def.yearly ?? {})) yearly[k] = (yearly[k] ?? 0) + v;
    if (def.id === "konsol" && s.age < 22) yearly.ilmu = (yearly.ilmu ?? 0) - 1;
    if (def.collect) it.value = Math.max(Math.round(def.price * 0.2), Math.round(it.value * (1 + (rng() * 2 - 1) * def.collect + 0.02)));
    else it.value = Math.round(it.value * 0.8);
    if (it.life && it.age >= it.life && !def.collect) { broken.push(it.label); s.items.splice(s.items.indexOf(it), 1); }
  }
  if (upkeep) flowFn(s, "Perawatan barang", -upkeep);
  let hobbyCost = 0;
  for (const [id, st] of Object.entries(s.hobbies)) {
    const h = HOBBY[id];
    if (!h) continue;
    if (doneThisYear(s, `hobi:${id}`)) { st.years = (st.years ?? 0) + 1; hobbyCost += h.yearlyCost ?? 0; yearly.bahagia = (yearly.bahagia ?? 0) + (st.lvl >= 60 ? 2 : 1); }
    else { st.lvl = Math.max(0, st.lvl - 5); if (!st.lvl) delete s.hobbies[id]; }
  }
  if (hobbyCost) flowFn(s, "Biaya hobi", -hobbyCost);
  const eff = Object.keys(yearly).length ? bump(s, yearly) : "";
  if (eff) log(s, `Barang dan hobimu tahun ini: ${eff}.`);
  if (broken.length) log(s, `${broken.join(", ")} sudah rusak dan tidak bisa dipakai lagi.`, "bad");
}
