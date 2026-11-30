// Casino & lottery (21+). Casinos are not legal in Indonesia, so the first visit each year
// means a trip abroad unless you already live there. Gambling builds a habit ("judi") that
// costs money every year until you quit.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { bump, earn, log, pay, stat, trait } from "./core.js";

const fmt = rupiah;
export const MIN_AGE = 21;
export const BETS = [100e3, 1e6, 10e6, 100e6, 1e9];
const TRIP = 4.5e6;

export const GAMES = [
  { id: "kartu21", icon: "🃏", label: "Kartu 21", desc: "Lawan bandar: dekati 21 tanpa lewat. Menang ×2, kartu 21 pas ×2,5." },
  { id: "rolet_merah", icon: "🔴", label: "Rolet: merah", desc: "Menang ×2 bila bola jatuh di merah (18 dari 37 kotak)." },
  { id: "rolet_hitam", icon: "⚫", label: "Rolet: hitam", desc: "Menang ×2 bila bola jatuh di hitam (18 dari 37 kotak)." },
  { id: "rolet_angka", icon: "🎯", label: "Rolet: satu angka", desc: "Tebak satu angka. Menang ×36, peluang 1 dari 37." },
  { id: "slot", icon: "🎰", label: "Mesin slot", desc: "Tarik tuas. Kebanyakan kalah, kadang jackpot." },
  { id: "kuda", icon: "🏇", label: "Pacuan kuda", desc: "Pilih kuda: favorit ×2, kuda kuda hitam ×8." },
];

/** Whether you can gamble now, and what the trip costs. */
export function access(s) {
  if (s.age < MIN_AGE) return { ok: false, reason: `Kasino hanya untuk usia ${MIN_AGE}+.` };
  if (s.prison) return { ok: false, reason: "Sedang di lapas." };
  const abroad = s.country && s.country !== "Indonesia";
  const trip = abroad || (s.used?.kasino_trip ?? 0) > 0 ? 0 : TRIP;
  if (!abroad && !s.docs?.paspor) return { ok: false, reason: "Kasino terdekat ada di luar negeri. Buat paspor dulu (tab Aktivitas → Urusan)." };
  return { ok: true, trip, abroad };
}

const deck = (rng) => pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11]);
function hand(rng, stopAt) {
  const cards = [deck(rng), deck(rng)];
  const total = () => { let t = cards.reduce((a, b) => a + b, 0); let aces = cards.filter((c) => c === 11).length; while (t > 21 && aces--) t -= 10; return t; };
  while (total() < stopAt) cards.push(deck(rng));
  return { cards, total: total() };
}

/** Plays one round. Returns { ok, msg }. */
export function gamble(s, game, bet, rng = Math.random) {
  const a = access(s);
  if (!a.ok) return { ok: false, msg: a.reason };
  if (!GAMES.some((g) => g.id === game)) return { ok: false, msg: "Permainan tidak dikenal." };
  bet = Number(bet);
  if (!BETS.includes(bet)) return { ok: false, msg: "Taruhan tidak dikenal." };
  if (s.money < bet + a.trip) return { ok: false, msg: `Uangmu tidak cukup untuk taruhan ${fmt(bet)}${a.trip ? ` plus ongkos ke kasino ${fmt(a.trip)}` : ""}.` };
  s.used ??= {};
  let pre = "";
  if (a.trip) { pay(s, a.trip); s.used.kasino_trip = 1; pre = `Kamu terbang ke kasino di luar negeri (${fmt(a.trip)}). `; }
  pay(s, bet);
  s.habits ??= {};
  s.habits.judi = clamp((s.habits.judi ?? 0) + rint(rng, 1, 3) + (bet >= 100e6 ? 3 : 0));
  stat(s, "gambled", bet);
  let win = 0, text = "";
  if (game === "kartu21") {
    const me = hand(rng, 17), dealer = hand(rng, 17);
    const bj = me.total === 21 && me.cards.length === 2;
    if (me.total > 21) text = `Kartumu ${me.cards.join("+")} = ${me.total}, lewat 21.`;
    else if (bj) { win = bet * 2.5; text = `Kartu 21 pas: ${me.cards.join("+")}!`; }
    else if (dealer.total > 21 || me.total > dealer.total) { win = bet * 2; text = `Kartumu ${me.total}, bandar ${dealer.total > 21 ? `lewat (${dealer.total})` : dealer.total}.`; }
    else if (me.total === dealer.total) { win = bet; text = `Seri: kamu dan bandar sama-sama ${me.total}. Taruhan kembali.`; }
    else text = `Kartumu ${me.total}, bandar ${dealer.total}.`;
  } else if (game.startsWith("rolet")) {
    const n = rint(rng, 0, 36);
    const red = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n);
    const color = n === 0 ? "hijau" : red ? "merah" : "hitam";
    if (game === "rolet_angka") { const guess = rint(rng, 0, 36); if (guess === n) win = bet * 36; text = `Kamu memasang angka ${guess}; bola berhenti di ${n} (${color}).`; }
    else { if ((game === "rolet_merah" && color === "merah") || (game === "rolet_hitam" && color === "hitam")) win = bet * 2; text = `Bola berhenti di ${n} (${color}).`; }
  } else if (game === "slot") {
    const r = rng();
    const sym = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"];
    if (r < 0.002) { win = bet * 100; text = "7️⃣ 7️⃣ 7️⃣ JACKPOT!"; }
    else if (r < 0.03) { win = bet * 10; text = "💎 💎 💎"; }
    else if (r < 0.16) { win = bet * 2; text = "🍒 🍒 🍒"; }
    else { const x = [pick(rng, sym), pick(rng, sym), pick(rng, sym)]; if (x[0] === x[1] && x[1] === x[2]) x[2] = sym[(sym.indexOf(x[2]) + 1) % sym.length]; text = x.join(" "); }
  } else if (game === "kuda") {
    const dark = chance(rng, 0.5);
    const horse = pick(rng, dark ? ["Kilat Senja", "Angin Ribut", "Si Belang"] : ["Raja Sembrani", "Garuda Muda", "Bintang Timur"]);
    const won = chance(rng, dark ? 0.11 : 0.46);
    if (won) win = bet * (dark ? 8 : 2);
    text = `Kamu bertaruh pada ${horse} (${dark ? "kuda hitam, ×8" : "favorit, ×2"}). ${won ? `${horse} menyentuh garis finis pertama!` : `${horse} kalah di tikungan terakhir.`}`;
  }
  if (win) earn(s, Math.round(win));
  const net = Math.round(win - bet);
  stat(s, net >= 0 ? "gambleWon" : "gambleLost", Math.abs(net));
  const mood = net > 0 ? bump(s, { bahagia: net >= bet * 5 ? 10 : 4 }) : net < 0 ? bump(s, { bahagia: bet >= 10e6 ? -5 : -2 }) : "";
  if (net >= 1e9) { trait(s, "ketenaran", 8); bump(s, { nama: 3 }); }
  const result = net > 0 ? `Menang ${fmt(net)}!` : net < 0 ? `Kalah ${fmt(bet)}.` : "Impas.";
  const warn = s.habits.judi >= 60 ? " Kamu mulai sulit berhenti." : "";
  return { ok: true, msg: log(s, `${pre}${pick(rng, ["Di meja", "Di lantai kasino", "Malam itu"])}: ${GAMES.find((g) => g.id === game).label}, taruhan ${fmt(bet)}. ${text} ${result}${mood ? ` ${mood}` : ""}${warn}`, net > 0 ? "good" : net < 0 ? "bad" : "neutral") };
}

/** Lottery tickets: cheap, almost always lose. Only sold where you live abroad, or on any casino trip. */
export function lottery(s, rng = Math.random) {
  const a = access(s);
  if (!a.ok) return { ok: false, msg: a.reason };
  const cost = 50000 * 10;
  if (s.money < cost + a.trip) return { ok: false, msg: "Uangmu tidak cukup." };
  if (a.trip) { pay(s, a.trip); s.used ??= {}; s.used.kasino_trip = 1; }
  pay(s, cost);
  s.habits ??= {};
  s.habits.judi = clamp((s.habits.judi ?? 0) + rint(rng, 1, 2));
  const r = rng();
  let win = 0;
  if (r < 0.00002) win = 50e9; else if (r < 0.0005) win = 500e6; else if (r < 0.01) win = 10e6; else if (r < 0.08) win = 1e6;
  if (win) earn(s, win);
  if (win >= 500e6) { trait(s, "ketenaran", win >= 50e9 ? 25 : 6); stat(s, "lottery", win); }
  const tone = win > cost ? (win >= 500e6 ? "big" : "good") : "bad";
  return { ok: true, msg: log(s, win >= 50e9 ? `Kamu memenangkan JACKPOT LOTRE ${fmt(win)}! Wartawan berdatangan dan saudara jauh tiba-tiba ingat padamu. ${bump(s, { bahagia: 25 })}` : win ? `Salah satu dari 10 tiket lotremu menang ${fmt(win)}. ${bump(s, { bahagia: win > cost ? 5 : 1 })}` : `Kamu membeli 10 tiket lotre (${fmt(cost)}). Tidak ada yang menang.`, tone) };
}

/** Yearly cost of a gambling habit. Called from vicesYear. */
export function gamblingYear(s, rng, flowFn) {
  const h = s.habits?.judi ?? 0;
  if (!h) return;
  if (h >= 40) {
    const loss = Math.round(Math.min(Math.max(0, s.money) * (h / 400), 2e9) + (h / 100) * 6e6);
    flowFn(s, "Judi", -loss);
    if (chance(rng, h / 250)) {
      const sp = (s.people ?? []).find((p) => p.alive && p.role === "pasangan");
      if (sp) { sp.rel = clamp(sp.rel - 20); sp.trust = clamp((sp.trust ?? 70) - 20); }
      log(s, `Kebiasaan judimu mulai merusak hidup: tabungan terkuras, ${sp ? `${sp.name} marah besar karena uang rumah tangga ikut habis` : "kamu meminjam uang ke sana kemari"}. ${bump(s, { bahagia: -6, nama: -4 })}`, "bad");
    }
  }
  s.habits.judi = Math.max(0, h - (h < 40 ? 8 : 2));
}
