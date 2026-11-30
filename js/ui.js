// UI layer: renders the state with plain DOM + event delegation, saves to localStorage.
import { rupiah } from "./util.js";
import { ETHNIC, EDU_LABEL, MAJORS, SCHOOL } from "./data.js";
import { STAT_KEYS, STAT_LABEL, lifeStage, netWorth, currentYear } from "./core.js";
import { relLabel, callOf } from "./kin.js";
import { parentCall } from "./stories.js";
import {
  ENERGY, newLife, ageUp, choose, availableActions, doAction, personActions, interact,
  jobBoard, applyJob, WORK_ACTIONS, work, shop, buy, sell, obituary, loanOptions, borrow, repay, totalDebt,
  CATEGORIES, gigBoard, gig, adopt, PETS, SKILLS, formatFollowers, migrate,
  LIFESTYLES, INVESTMENTS, insurancePremium, portfolioValue, emergencyMonths, crimeOptions, crime, manage, fmtMonths, Biz, Life, Social, Legacy, heirs, continueAs, Edu, Careers, Assets, Crime, Pol, Team, Casino, Nus,
} from "./engine.js";
import * as Cloud from "./cloud.js";

const SAVE = "hyrup.save.v1";
const GRAVE = "hyrup.makam.v1";
// carry over saves from the app's old name
try {
  for (const [o, n] of [["urip.save.v1", SAVE], ["urip.makam.v1", GRAVE]]) if (!localStorage.getItem(n) && localStorage.getItem(o)) localStorage.setItem(n, localStorage.getItem(o));
} catch {}
const $app = document.getElementById("app");
const $modal = document.getElementById("modal-root");
const $toast = document.getElementById("toast");

let S = load();
if (S) migrate(S);
let tab = "hidup";
let sub = { aktivitas: "kegiatan", tim: "pro", harta: "keuangan", kegiatan: "sehat", kerja: "karier", lowongan: "bisa", gaya: "belanja", toko: "gadget", trip: "lokal" };
let sheet = null; // { kind: "person", id } | { kind: "menu" } | { kind: "graves" }
let startForm = { name: "", gender: "", ethnic: "", place: "", challenge: "" };
const ACHV = "hyrup.achv.v1";
const JULUKAN = "hyrup.julukan.v1";
const SNAP = "hyrup.snap.v1";
const CHAL = "hyrup.tantangan.v1";
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } } };
/** Unlocks achievements this life has earned; returns the new ones. */
function unlockAchievements() {
  if (!S) return [];
  const have = store.get(ACHV, {});
  const fresh = Legacy.checkAchievements(S).filter((id) => !have[id]);
  for (const id of fresh) have[id] = { by: S.name, at: Date.now() };
  if (fresh.length) store.set(ACHV, have);
  return fresh.map((id) => Legacy.ACHIEVEMENTS.find((a) => a.id === id));
}
function snapshot() {
  if (!S || !S.alive) return;
  const snaps = store.get(SNAP, []).filter((x) => x.name === S.name);
  snaps.push({ name: S.name, age: S.age, data: JSON.stringify(S) });
  store.set(SNAP, snaps.slice(-6));
}

// ---------- storage ----------
function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.v === 1 ? s : null; } catch { return null; }
}
function save() {
  try { S ? localStorage.setItem(SAVE, JSON.stringify(S)) : localStorage.removeItem(SAVE); } catch { /* private mode: play without saving */ }
  Cloud.scheduleUpload();
}
// ---------- life slots: the active one lives in SAVE, the others wait here as JSON ----------
const SLOTS = "hyrup.slots.v1";
const SLOT_COUNT = 3;
function slots() {
  const x = store.get(SLOTS, null);
  return x && Array.isArray(x.saves) ? { active: x.active ?? 0, saves: [...x.saves, null, null, null].slice(0, SLOT_COUNT) } : { active: 0, saves: [null, null, null] };
}
function switchSlot(i) {
  const sl = slots();
  if (i === sl.active || i < 0 || i >= SLOT_COUNT) return;
  save();
  try {
    sl.saves[sl.active] = localStorage.getItem(SAVE);
    const next = sl.saves[i];
    sl.saves[i] = null;
    next ? localStorage.setItem(SAVE, next) : localStorage.removeItem(SAVE);
  } catch { return; }
  sl.active = i;
  store.set(SLOTS, sl);
  store.set(SNAP, []);
  S = load();
  if (S) migrate(S);
  Cloud.scheduleUpload();
}
function deleteSlot(i) {
  const sl = slots();
  if (i === sl.active) return;
  sl.saves[i] = null;
  store.set(SLOTS, sl);
  Cloud.scheduleUpload();
}
/** Everything Hyrup keeps on this device, as one file. */
function exportAll() {
  const data = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("hyrup.") && k !== "hyrup.cloud.v1") data[k] = localStorage.getItem(k); } } catch { /* ignore */ }
  const blob = new Blob([JSON.stringify({ app: "hyrup", v: 1, at: new Date().toISOString(), data })], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `hyrup-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importAll(text) {
  const f = JSON.parse(text);
  if (f?.app !== "hyrup" || typeof f.data !== "object") throw new Error("Ini bukan file cadangan Hyrup.");
  for (const [k, v] of Object.entries(f.data)) if (k.startsWith("hyrup.") && k !== "hyrup.cloud.v1" && (typeof v === "string" || v === null)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  S = load();
  if (S) migrate(S);
}

function graves() {
  try { return JSON.parse(localStorage.getItem(GRAVE)) ?? []; } catch { return []; }
}
function bury(o) {
  o.julukan = Legacy.epithet(S);
  o.generation = S.dynasty?.generation ?? 1;
  const col = store.get(JULUKAN, {});
  col[o.julukan.id] = (col[o.julukan.id] ?? 0) + 1;
  store.set(JULUKAN, col);
  if (S.challenge?.done) { const done = store.get(CHAL, {}); done[S.challenge.id] = (done[S.challenge.id] ?? 0) + 1; store.set(CHAL, done); }
  try { localStorage.setItem(GRAVE, JSON.stringify([o, ...graves()].slice(0, 30))); } catch { /* ignore */ }
  Cloud.submitFame(o).catch(() => {});
}

// ---------- helpers ----------
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const initials = (n) => {
  const w = n.split(" ").filter(Boolean);
  const core = w.length > 2 ? w.filter((x) => !["I", "Ni", "Muhammad", "Siti", "Andi"].includes(x)) : w; // skip prefixes like "I Wayan"
  return (core.length ? core : w).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
};
let toastTimer;
$toast.addEventListener("click", () => $toast.classList.remove("show"));
function toast(msg) {
  $toast.textContent = msg;
  $toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove("show"), 3600);
}
const roleOf = (p) => relLabel(S, p) ?? Social.socialLabel(p) ?? ROLE[p.role] ?? p.role;
const ROLE = { napi: "Teman satu sel", sipir: "Sipir", mertua: "Mertua", ipar: "Ipar", cucu: "Cucu", musuh: "Musuh", kakek: "Kakek", nenek: "Nenek", paman: "Paman", bibi: "Bibi", sepupu: "Sepupu", ayah: "Ayah", ibu: "Ibu", saudara: "Saudara", teman: "Teman", gebetan: "Gebetan", kenalan: "Kenalan", pacar: "Pacar", pasangan: "Pasangan", anak: "Anak", mantan: "Mantan", selingkuhan: "Selingkuhan", atasan: "Atasan", rekan: "Rekan kerja", peliharaan: "Peliharaan" };
const EVENT_IC = {
  lomba_17an: "🇮🇩", dbd: "🦟", sunat: "✂️", dibully: "😠", ekskul: "🏕️", tawuran: "🪨", naksir: "💌", minta_hp: "📱", kkn: "🏡",
  mama_minta_pulsa: "📩", pinjol: "💸", kondangan: "💐", kapan_nikah: "👵", viral: "📹", mlm: "🧴", pinjam_uang: "🤲", reuni: "🎓",
  ortu_sakit: "🏥", pensiun: "🪑", jodoh_weton: "📜", lulus_sma: "🎓", pilih_jurusan: "🏛️",
};

const ICONS = {
  hidup: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
  kegiatan: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  kerja: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  relasi: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  harta: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.3"/>',
  tim: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 20a5 5 0 0 1 7-4.6"/>',
  gaya: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
  menu: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
};
const icon = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const bubbles = (list) => list.map(([x, y, d, delay]) => `<span class="bubble" style="left:${x};top:${y};width:${d}px;height:${d}px;animation-delay:${delay}s" aria-hidden="true"></span>`).join("");

// ---------- start screen ----------
function renderStart() {
  const e = startForm.ethnic;
  const cont = S && S.alive;
  const g = graves();
  $app.innerHTML = `
    <div class="scroll" id="content"><section class="hero">
      ${bubbles([["72%", "38px", 92, 0], ["86%", "150px", 40, 1.5], ["60%", "190px", 24, 3]])}
      <p class="eyebrow glass">Simulasi hidup Nusantara</p>
      <h1 class="serif">Hyrup<span>.</span></h1>
      <p>Lahir dengan weton, sekolah, ikut lomba 17-an, merantau, kondangan, menikah dengan adat, mudik, sampai jadi kakek-nenek. Satu ketukan = satu tahun hidup.</p>
      ${cont ? `<button class="btn gold block" data-act="continue" style="margin-top:8px">Lanjutkan hidup ${esc(S.name)} (${S.age} th)</button>` : ""}
    </section>
    <form class="form glass" id="start">
      <div class="section-title">Hidup baru</div>
      <div class="field"><label for="f-name">Nama (kosongkan untuk nama acak sesuai suku)</label><input id="f-name" maxlength="40" value="${esc(startForm.name)}" placeholder="Acak" /></div>
      <div class="field"><label>Jenis kelamin</label>
        <div class="seg" style="grid-template-columns:repeat(3,1fr)">
          ${[["", "Acak"], ["L", "Laki-laki"], ["P", "Perempuan"]].map(([v, l]) => `<button type="button" data-gender="${v}" class="${startForm.gender === v ? "on" : ""}">${l}</button>`).join("")}
        </div>
      </div>
      <div class="field"><label for="f-eth">Suku / budaya keluarga</label>
        <select id="f-eth"><option value="">Acak</option>${Object.entries(ETHNIC).map(([k, v]) => `<option value="${k}" ${k === e ? "selected" : ""}>${v.label}</option>`).join("")}</select>
      </div>
      <div class="field"><label for="f-place">Kota kelahiran</label>
        <select id="f-place" ${e ? "" : "disabled"}><option value="">Acak</option>${e ? ETHNIC[e].places.map((p) => `<option ${p === startForm.place ? "selected" : ""}>${p}</option>`).join("") : ""}</select>
      </div>
      <div class="field"><label for="f-chal">Tantangan (opsional)</label>
        <select id="f-chal"><option value="">Tanpa tantangan</option>${(() => { const w = Legacy.weeklyChallenge(); return [`<option value="${w.id}" ${startForm.challenge === w.id ? "selected" : ""}>⭐ Minggu ini: ${w.label}</option>`, ...Legacy.CHALLENGES.filter((c) => c.id !== w.id).map((c) => `<option value="${c.id}" ${startForm.challenge === c.id ? "selected" : ""}>${c.label}</option>`)].join(""); })()}</select>
      </div>
      <button class="btn block" type="submit">Mulai hidup</button>
      ${g.length || Cloud.enabled() ? `<button class="btn ghost block" type="button" data-act="graves">🏆 Papan peringkat${g.length ? ` · ${g.length} kehidupan sebelumnya` : ""}</button>` : ""}
      <button class="btn ghost block" type="button" data-act="cloud">💾 Simpanan, slot & cloud</button>
    </form>
    <footer class="credit">Semua tokoh dan kejadian fiktif. Weton & adat ditampilkan sebagai tradisi budaya, bukan kepastian.</footer></div>`;
}

// ---------- game screen ----------
function header() {
  const w = netWorth(S);
  return `<header class="top"><div class="kawung"></div>
    <div class="who">
      <button class="avatar" data-tab="menu" aria-label="Buka menu">${esc(initials(S.name))}<i class="menu-dot" aria-hidden="true">⋯</i></button>
      <div style="min-width:0">
        <p style="margin:0 0 1px">${S.alive ? "Halo," : "Mengenang"}</p>
        <h1 class="serif">${esc(S.name)}</h1>
        <p>${S.prison ? `🔒 ${esc(S.prison.lapas)} · ` : ""}${S.age} th · ${lifeStage(S.age)} · ${esc(S.place)} · ${currentYear(S)}</p>
      </div>
      <div class="purse"><b class="${S.money < 0 ? "neg" : ""}">${rupiah(S.money)}</b><span>uang tunai</span>${S.assets.length ? `<span>aset ${rupiah(w - S.money)}</span>` : ""}</div>
    </div></header>`;
}

/** Who you are at a glance: birth, zodiac & weton, status, and the dreams you are chasing. */
function ringkasan() {
  const z = Nus.zodiac(S.birthDate);
  const born = S.birthDate ? new Date(`${S.birthDate}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : S.birthYear;
  const sp = S.people.find((p) => p.alive && p.role === "pasangan"), pc = S.people.find((p) => p.alive && p.role === "pacar");
  const cur = S.edu.current;
  const doing = S.prison ? `Di ${S.prison.lapas}` : S.job ? S.job.title : cur ? (cur.stage === "kuliah" ? "Mahasiswa" : Edu.isPostgrad(cur.stage) ? Edu.PROGRAM[cur.stage].label : `Pelajar ${SCHOOL[cur.stage].label}`) : S.pension ? "Pensiunan" : S.age < 7 ? "Balita" : "Belum bekerja";
  const love = sp ? `Menikah dengan ${sp.name.split(" ")[0]}` : pc ? `Pacaran dengan ${pc.name.split(" ")[0]}` : S.age >= 17 ? "Lajang" : "";
  const dreams = (S.dreams ?? []).map((x) => ({ ...x, d: Nus.DREAMS.find((y) => y.id === x.id) })).filter((x) => x.d);
  const dreamHtml = S.age >= 10 ? `<div class="section-title" style="margin:10px 0 4px">Impian</div>
    ${dreams.length ? `<div class="tags" style="justify-content:flex-start">${dreams.map((x) => `<span class="pill ${x.done ? "" : "gray"}">${x.done ? "✅" : x.d.icon} ${esc(x.d.label)}${x.done ? ` · usia ${x.at}` : ""}</span>`).join("")}</div>` : `<div class="sub">Belum ada impian. Pilih sampai ${Nus.MAX_DREAMS} hal yang ingin kamu capai dalam hidup ini.</div>`}
    <button class="btn ghost" style="margin-top:8px" data-act="impian">${dreams.some((x) => !x.done) ? "Ubah impian" : "Pilih impian"}</button>` : "";
  return `<details class="fold card ringkasan" ${store.get("hyrup.ringkasan.v1", true) ? "open" : ""}><summary><b>📇 Ringkasan hidup</b></summary>
    <dl class="kv small" style="margin-top:8px">
      <dt>Lahir</dt><dd>${esc(born)} · ${esc(S.place)}</dd>
      <dt>Weton</dt><dd>${esc(S.weton?.name ?? "—")}</dd>
      <dt>Zodiak</dt><dd>${z ? `${z.icon} ${z.label}` : "—"} · shio ${Nus.shio(S.birthYear)}</dd>
      <dt>Suku</dt><dd>${esc(ETHNIC[S.ethnic]?.label ?? "—")}</dd>
      <dt>Sekarang</dt><dd>${esc(doing)}${love ? ` · ${esc(love)}` : ""}</dd>
      <dt>Kekayaan</dt><dd>${rupiah(netWorth(S))}</dd>
    </dl>${dreamHtml}</details>`;
}

function tabHidup() {
  const entries = S.log.slice(-60);
  const season = Pol.currentSeason();
  return ringkasan() + (season ? `<div class="card promo" style="margin-bottom:10px"><b>${season.icon} Event musiman: ${season.label}</b><div class="sub">Selama periode ini ada kejadian khusus yang bisa muncul saat kamu menambah tahun.</div></div>` : "") + entries.map((y) => `
    <div class="year"><div class="age">${y.age}<small>${y.year}</small></div>
      <div class="lines">${y.lines.map((l) => `<div class="line ${l.tone}">${esc(l.text)}</div>`).join("")}</div>
    </div>`).join("") || `<p class="muted">Belum ada catatan.</p>`;
}

// No yearly action limit: repeating the same thing in one year just gives smaller effects.
function energyDots() {
  return "";
}
const usedNow = (k) => (S.used?.[k] ?? 0) > 0;

function tabKegiatan() {
  const acts = availableActions(S);
  if (S.prison) {
    const p = S.prison;
    return `${energyDots()}
      <div class="card" style="margin-top:12px"><div class="row" style="padding:0"><span style="font-size:28px">🔒</span><div class="grow"><div class="title">${esc(p.lapas)}</div>
        <div class="sub">Kasus: ${esc(p.label)} · sudah dijalani ${fmtMonths(p.served)} · sisa ${fmtMonths(Math.max(0, p.months))}</div>
        <div class="sub" style="margin-top:6px">Catatan perilaku ${p.behavior}/100 ${p.behavior >= 60 ? "· berhak remisi & bebas bersyarat" : "· belum memenuhi syarat remisi (butuh 60)"}</div>
        <div class="meter"><i style="width:${p.behavior}%"></i></div></div></div></div>
      <div class="section-title">Kegiatan di lapas</div>
      <div class="grid">${acts.map((a) => `<button class="tile" data-do="${a.id}"><span class="ic">${a.icon}</span><b>${a.label}</b></button>`).join("")}</div>`;
  }
  // everything you do for yourself in one tab: activities, hobbies, holidays, shopping
  const topTabs = segs("aktivitas", [["kegiatan", "Kegiatan"], ["hobi", "Hobi"], ["liburan", "Liburan"], ["belanja", "Belanja"], ["punya", `Barangku${S.items?.length ? ` (${S.items.length})` : ""}`]]);
  if (sub.aktivitas !== "kegiatan") return topTabs + { belanja: gayaBelanja, liburan: gayaLiburan, hobi: gayaHobi, punya: gayaPunya }[sub.aktivitas]();
  return topTabs + kegiatanBody(acts);
}

function kegiatanBody(acts) {
  const crimes = crimeOptions(S);
  const crimeHtml = crimes.length ? `<div class="card" style="margin-bottom:10px"><div class="sub">Setiap kejahatan berisiko ditangkap, disidang, dan dipenjara. Catatan kriminal membuatmu tidak bisa mendapat SKCK, jadi tertutup dari pekerjaan ASN, aparat, bank, hukum, dan penerbangan. Keluarga dan pasangan bisa menjauh.</div></div>
    <div class="grid compact">${crimes.map((c) => `<button class="tile" data-crime="${c.id}" ${c.ok ? "" : "disabled"}><span class="ic">${c.icon}</span><b>${c.label}</b><span>${c.ok ? (c.months[1] ? `Ancaman ${fmtMonths(c.months[0])}–${fmtMonths(c.months[1])}` : c.desc) : c.reason}</span></button>`).join("")}</div>` : "";
  return `${energyDots()}
    ${S.sick ? `<div class="card" style="margin-top:12px;border-color:var(--rose)"><b>🤒 Sedang sakit: ${esc(S.sick.name)}</b><div class="small muted">Berobat sebelum makin parah.</div></div>` : ""}
    ${(() => {
      const cats = CATEGORIES.filter(([c]) => acts.some((a) => a.cat === c));
      if (S.age >= Casino.MIN_AGE) cats.push(["kasino", "Kasino & lotre"]);
      if (crimes.length) cats.push(["kriminal", "Kriminal"]);
      if (!cats.some(([c]) => c === sub.kegiatan)) sub.kegiatan = cats[0]?.[0];
      const chips = `<div class="seg-tabs glass" data-key="kegiatan">${cats.map(([c, t]) => `<button class="${sub.kegiatan === c ? "on" : ""}" data-sub="kegiatan:${c}">${t.split(" & ")[0]}</button>`).join("")}</div>`;
      if (sub.kegiatan === "kasino") return chips + panelKasino();
      if (sub.kegiatan === "kriminal") {
        const g = S.gang;
        const go = Crime.gangOptions(S);
        const gangHtml = `<div class="card" style="margin-top:10px"><div class="title">🕴️ Organisasi kriminal</div>
          <div class="sub">Reputasi jalanan ${S.traits?.reputasiJalanan ?? 0}/100 · kecurigaan polisi ${S.heat ?? 0}/100${g ? ` · ${esc(g.name)}: ${Crime.GANG_RANKS[g.rank]}, loyalitas ${g.loyalty}` : ""}</div>
          <div class="pills" style="margin-top:8px">${g ? ["tugas", "setor", "naik", "keluar"].map((a) => mbtn({ tugas: "Jalankan tugas", setor: "Setor ke organisasi", naik: "Minta naik pangkat", keluar: "Keluar" }[a], "gangAct", [a])).join("") : mbtn("Gabung organisasi", "joinGang", [], "ghost", !go.can)}</div>
          ${!g && !go.can ? `<div class="sub" style="margin-top:6px">${esc(go.reason)}</div>` : ""}
          <div class="sub" style="margin-top:6px">Kecurigaan yang tinggi memicu penyelidikan polisi.</div></div>`;
        return chips + crimeHtml + gangHtml;
      }
      const cat = sub.kegiatan;
      const list = acts.filter((a) => a.cat === cat);
      const habits = S.habits ?? {};
      const extraNakal = cat === "nakal" ? `<div class="card" style="margin-bottom:10px"><div class="sub">Kebiasaan buruk bisa jadi kecanduan: biaya tiap tahun, kesehatan turun, dan berisiko dengan hukum serta keluarga.${habits.rokok ? ` Ketergantungan rokok ${habits.rokok}/100.` : ""}${habits.miras ? ` Ketergantungan alkohol ${habits.miras}/100.` : ""}${habits.judi ? ` Ketergantungan judi ${habits.judi}/100.` : ""}</div></div>` : "";
      const abroad = S.country && S.country !== "Indonesia";
      const extraUrusan = cat === "urusan" && S.age >= 18 ? `<div class="card" style="margin-bottom:10px"><div class="title">🌏 Tinggal di luar negeri</div>
        <div class="sub">${abroad ? `Kamu tinggal di ${esc(S.place)}, ${esc(S.country)} sejak usia ${S.abroadSince} · ${esc(S.citizenship ?? "WNI")}` : S.docs?.paspor ? "Pindah negara butuh sekitar Rp 60 jt. Gaji dan biaya hidup ikut naik." : "Butuh paspor dulu."}</div>
        <div class="pills" style="margin-top:8px">${abroad ? `${mbtn("Ajukan kewarganegaraan", "naturalize", [], "ghost", S.age - (S.abroadSince ?? S.age) < 5 || (S.citizenship ?? "WNI") !== "WNI")}${mbtn("Pulang ke Indonesia", "goHome", [])}` : Pol.COUNTRIES.map((c) => mbtn(c.id, "emigrate", [c.id], "ghost", !S.docs?.paspor || S.money < 60e6)).join("")}</div></div>` : "";
      const extra = cat === "urusan" ? extraUrusan : cat === "nakal" ? extraNakal : cat === "medsos" ? `<div class="card" style="margin-bottom:10px"><div class="row" style="padding:0"><span style="font-size:24px">📱</span><div class="grow"><div class="title">${formatFollowers(S.social.followers)} pengikut</div><div class="sub">${S.social.followers >= 10000 ? "Sudah bisa terima endorse" : S.social.followers >= 500 ? "Sudah bisa live streaming · endorse mulai 10 rb pengikut" : "Live mulai 500 pengikut · endorse mulai 10 rb"}. Rutin posting agar tidak turun.</div></div></div></div>` : "";
      return `${chips}${extra}<div class="grid compact">${list.map((a) => `<button class="tile" data-do="${a.id}" ${(a.cost && S.money < a.cost) || (a.once && usedNow(a.id)) ? "disabled" : ""}>
        <span class="ic">${a.icon}</span><b>${a.label}</b><span>${a.once && usedNow(a.id) ? "Sudah tahun ini" : a.cost ? rupiah(a.cost) : "Gratis"}${S.used?.[a.id] >= 2 ? " · efek berkurang" : ""}</span></button>`).join("")}</div>`;
    })()}
    ${S.age < 2 ? `<p class="muted small" style="margin-top:14px">Masih bayi: belum banyak yang bisa dilakukan selain digendong dan tertawa (lihat tab Relasi). Tekan <b>+1 Tahun</b> untuk tumbuh.</p>` : ""}`;
}

function panelKasino() {
  const a = Casino.access(S);
  sub.bet = Casino.BETS.includes(Number(sub.bet)) ? Number(sub.bet) : Casino.BETS[0];
  const j = S.habits?.judi ?? 0;
  const head = `<div class="card" style="margin-bottom:10px"><div class="title">🎰 Kasino & lotre</div>
    <div class="sub">${a.ok ? (a.abroad ? `Kamu tinggal di ${esc(S.country)}, kasino tinggal naik taksi.` : a.trip ? `Kasino tidak legal di Indonesia. Kunjungan pertama tahun ini butuh terbang ke luar negeri: ${rupiah(a.trip)}.` : "Kamu sudah di luar negeri tahun ini, tidak perlu ongkos lagi.") : esc(a.reason)}</div>
    <div class="sub" style="margin-top:6px">Bandar selalu untung dalam jangka panjang. Makin sering main, makin besar ketergantungan judi${j ? ` (sekarang ${j}/100)` : ""}; di atas 40 uangmu terkuras setiap tahun.</div></div>`;
  if (!a.ok) return head;
  const bets = `<div class="section-title">Taruhan per putaran</div><div class="pills">${Casino.BETS.map((b) => `<button class="pillbtn ${sub.bet === b ? "on" : ""}" data-sub="bet:${b}" ${S.money < b ? "disabled" : ""}>${rupiah(b)}</button>`).join("")}</div>`;
  const games = `<div class="grid compact" style="margin-top:10px">${Casino.GAMES.map((g) => `<button class="tile" data-m="gamble" data-args='${esc(JSON.stringify([g.id, sub.bet]))}' ${S.money < sub.bet + a.trip ? "disabled" : ""}><span class="ic">${g.icon}</span><b>${g.label}</b><span>${g.desc}</span></button>`).join("")}
    <button class="tile" data-m="lottery" data-args="[]" ${S.money < 5e5 + a.trip ? "disabled" : ""}><span class="ic">🎟️</span><b>10 tiket lotre</b><span>${rupiah(5e5)} · jackpot puluhan miliar, peluangnya sangat kecil</span></button></div>`;
  return head + bets + games;
}

function tabKerja() {
  if (S.prison) return `<div class="card" style="margin-top:4px"><b>🔒 Kamu sedang menjalani hukuman.</b><div class="sub" style="margin-top:6px">Pekerjaan lama sudah diputus. Setelah bebas, pekerjaan yang butuh SKCK (ASN, aparat, bank, hukum, penerbangan) tertutup, tapi pekerjaan informal dan usaha sendiri tetap terbuka. Manfaatkan pelatihan kerja di lapas.</div></div>`;
  const cur = S.edu.current;
  const eduCard = cur
    ? `<div class="card"><div class="row"><span style="font-size:26px">🏫</span><div class="grow"><div class="title">${cur.stage === "kuliah" ? `Kuliah ${MAJORS.find((m) => m.id === cur.major).label} (${cur.campus})` : Edu.isPostgrad(cur.stage) ? `${Edu.PROGRAM[cur.stage].label} (${cur.campus})` : `Sekolah ${SCHOOL[cur.stage].label}`}</div><div class="sub">${cur.yearsLeft} tahun lagi · Pendidikan terakhir: ${EDU_LABEL[S.edu.level]}${cur.ipk ? ` · IPK ${String(cur.ipk).replace(".", ",")}` : cur.grades?.length ? ` · rapor terakhir ${cur.grades.at(-1)}` : ""}${cur.probation ? " · ⚠️ masa percobaan" : ""}</div></div></div>
        ${S.age >= 15 ? `<div style="margin-top:8px">${mbtn("Berhenti sekolah/kuliah", "dropOut", [])}</div>` : ""}</div>`
    : `<div class="card"><div class="row"><span style="font-size:26px">🎓</span><div class="grow"><div class="title">${EDU_LABEL[S.edu.level]}</div><div class="sub">${S.edu.major ? `Jurusan ${MAJORS.find((m) => m.id === S.edu.major).label}` : S.age < 7 ? "Mulai SD di usia 7" : "Tidak sedang sekolah"}</div></div></div></div>`;
  const job = S.job
    ? `<div class="card"><div class="row"><span style="font-size:26px">💼</span><div class="grow"><div class="title">${esc(S.job.title)}</div><div class="sub">${rupiah(S.job.salary)}/bulan · ${S.job.years} tahun</div><div class="meter"><i style="width:${S.job.perf}%"></i></div><div class="sub">Kinerja ${Math.round(S.job.perf)}/100</div></div></div>
        ${S.job.special ? `<div class="sub" style="margin-top:8px">${S.job.special === "politik" ? "Jabatan publik: kelola di sub-tab <b>Politik</b>." : "Karier khusus: kelola di sub-tab <b>Artis & atlet</b>."}</div><div class="pills" style="margin-top:8px"><button class="btn" data-sub="kerja:${S.job.special === "politik" ? "politik" : "khusus"}">Buka</button>${S.job.special === "politik" ? "" : `<button class="btn ghost" data-work="resign">Berhenti dari karier ini</button>`}</div>` : ""}
        <div class="grid" style="margin-top:8px;${S.job.special ? "display:none" : ""}">${WORK_ACTIONS.map((w) => `<button class="tile" style="min-height:58px" data-work="${w.id}" ${["lembur", "naik_gaji", "promosi"].includes(w.id) && usedNow(`work:${w.id}`) ? "disabled" : ""}><span class="ic">${w.icon}</span><b>${w.label}</b></button>`).join("")}</div></div>`
    : `<div class="card muted">Belum bekerja.${S.pension ? ` Uang pensiun ${rupiah(S.pension)}/bulan.` : ""}</div>`;
  const board = S.age >= 15 ? jobBoard(S) : [];
  const gigs = S.age >= 12 ? gigBoard(S) : [];
  const skills = `<div class="card">${Object.entries(SKILLS).map(([k, l]) => `<div class="row" style="padding:6px 0"><div class="grow"><div class="sub" style="display:flex;justify-content:space-between"><span>${l}</span><b>${S.skills[k] ?? 0}</b></div><div class="meter"><i style="width:${S.skills[k] ?? 0}%"></i></div></div></div>`).join("")}
    <div class="sub" style="margin-top:6px">Latih lewat tab Aktivitas. Keahlian membuka pekerjaan seperti chef, penyanyi, atlet, dan kerja sampingan.</div>
    <div class="sub" style="margin-top:4px">Dokumen: SIM ${S.docs.sim ? "✅" : "—"} · Paspor ${S.docs.paspor ? "✅" : "—"}</div></div>`;
  const gigHtml = gigs.length ? `<div class="grid compact">${gigs.map((g) => `<button class="tile" data-gig="${g.id}" ${g.ok && !usedNow(`gig:${g.id}`) ? "" : "disabled"}><span class="ic">${g.icon}</span><b>${g.label}</b><span>${!g.ok ? g.reason : usedNow(`gig:${g.id}`) ? "Sudah diambil tahun ini" : `${rupiah(Math.max(0, g.pay[0]))}–${rupiah(g.pay[1])}`}</span></button>`).join("")}</div>` : "";
  // one place per topic: study, the job you have, finding work, the special careers, politics
  const kerjaTabs = [["pendidikan", "Pendidikan"]];
  if (cur && ["sd", "smp", "sma", "kuliah"].includes(cur.stage)) kerjaTabs.push(["sekolah", cur.stage === "kuliah" ? "Kampus" : "Sekolah"]);
  kerjaTabs.push(["pekerjaan", "Pekerjaan"], ["lowongan", "Lowongan"], ["khusus", "Artis & atlet"], ["politik", "Politik"], ["sampingan", "Sampingan"], ["keahlian", "Keahlian"]);
  if (sub.kerja === "karier" || sub.kerja === "kantor") sub.kerja = sub.kerja === "kantor" ? "pekerjaan" : "pendidikan";
  if (!kerjaTabs.some(([k]) => k === sub.kerja)) sub.kerja = "pendidikan";
  const tabs = segs("kerja", kerjaTabs);
  if (sub.kerja === "sekolah") return `${tabs}${panelSekolah()}`;
  if (sub.kerja === "khusus") return `${tabs}${panelKhusus()}`;
  if (sub.kerja === "politik") return `${tabs}${panelPolitik()}`;
  if (sub.kerja === "pekerjaan") return `${tabs}${job}${S.job && !S.job.special && S.people.some((p) => p.alive && ["atasan", "rekan"].includes(p.role)) ? panelKantor() : ""}${!S.job && S.age >= 15 ? `<button class="btn block" style="margin-top:10px" data-sub="kerja:lowongan">Cari lowongan kerja</button>` : ""}`;
  if (sub.kerja === "keahlian") return `${tabs}${skills}`;
  if (sub.kerja === "sampingan") return `${tabs}${gigHtml || `<p class="muted small">Kerja sampingan terbuka mulai usia 12.</p>`}`;
  if (sub.kerja === "lowongan") {
    if (!board.length) return `${tabs}<p class="muted small">Lowongan kerja terbuka mulai usia 15.</p>`;
    const f = sub.lowongan;
    const shown = board.filter((j) => (f === "bisa" ? j.ok : f === "formal" ? !j.informal : f === "informal" ? j.informal : true)).sort((x, y) => Number(y.ok) - Number(x.ok) || y.salary - x.salary);
    return `${tabs}${segs("lowongan", [["bisa", `Bisa dilamar (${board.filter((j) => j.ok).length})`], ["formal", "Formal"], ["informal", "Informal"], ["semua", "Semua"]])}
      <div class="card">${shown.map((j) => `<div class="row"><div class="grow"><div class="title">${j.title}</div><div class="sub">${rupiah(j.salary)}/bln${j.test ? " · lewat seleksi" : ""}${j.campaign ? " · lewat pemilu" : ""}${j.informal ? " · informal" : ""}${j.reason ? ` · <span style="color:var(--bad)">${j.reason}</span>` : ""}</div></div>
      <button class="btn ${j.ok ? "" : "ghost"}" data-apply="${j.id}" ${j.ok ? "" : "disabled"}>Lamar</button></div>`).join("") || `<div class="sub">${f === "bisa" ? S.edu.current ? "Kamu masih sekolah/kuliah, jadi baru pekerjaan paruh waktu yang terbuka. Lihat tab Semua untuk syarat tiap pekerjaan, atau coba Sampingan." : "Belum ada yang cocok. Naikkan pendidikan atau keahlian, atau buka tab Semua untuk melihat syaratnya." : "Tidak ada."}</div>`}</div>`;
  }
  const progs = !cur && ["s1", "s2", "s3"].includes(S.edu.level) ? Edu.programList(S) : [];
  const progHtml = progs.length ? `<details class="fold"><summary class="section-title" style="margin:14px 0 6px">Lanjut studi (S2, MBA, profesi, spesialis, S3) ›</summary><div class="card">${progs.map((p) => `<div class="row"><div class="grow"><div class="title">${p.label}</div><div class="sub">${p.years} th · ${rupiah(p.fee)}/th${p.note ? ` · ${p.note}` : ""}${p.reason ? ` · <span style="color:var(--bad)">${p.reason}</span>` : ""}</div></div>${mbtn("Daftar", "enrollProgram", [p.id], p.ok ? "" : "ghost", !p.ok)}</div>`).join("")}</div></details>` : "";
  const certs = (S.edu.certs ?? []).length ? `<div class="sub" style="margin-top:6px">Sertifikat profesi: ${S.edu.certs.join(", ")}</div>` : "";
  return `${tabs}${eduCard}${certs}${progHtml}`;
}

// ---------- school & office social life ----------
function panelSekolah() {
  const sc = S.school;
  const st = S.edu.current.stage;
  const clubs = Social.clubList(S);
  const mine = clubs.filter((c) => c.mine);
  const mates = S.people.filter((p) => p.alive && p.role === "sekelas" && p.stage === st && !p.alumni);
  const guru = S.people.find((p) => p.alive && p.role === "guru" && p.stage === st && !p.alumni);
  const adm = Social.admissionBonus(S);
  const acts = Social.schoolActs(S);
  return `<div class="card"><div class="row" style="padding:0"><span style="font-size:26px">${st === "kuliah" ? "🏛️" : "🏫"}</span><div class="grow">
      <div class="title">Popularitas: ${Social.popLabel(sc.pop)}</div><div class="meter"><i style="width:${sc.pop}%"></i></div>
      <div class="sub">${sc.pop}/100 · ${mine.length ? mine.map((c) => `${c.mine.pos} ${c.label}`).join(", ") : "belum ikut ekskul"}${sc.achievements.length ? ` · ${sc.achievements.length} prestasi` : ""}</div></div></div></div>
    <div class="section-title">Kegiatan di ${st === "kuliah" ? "kampus" : "sekolah"}</div>
    <div class="grid compact">${acts.map((a) => `<button class="tile" data-m="schoolAct" data-args="${esc(JSON.stringify([a.id]))}"><span class="ic">${a.icon}</span><b>${a.label}</b>${(S.used?.[`sekolah:${a.id}`] ?? 0) >= 2 ? `<span>efek berkurang</span>` : ""}</button>`).join("")}</div>
    <div class="section-title">Ekstrakurikuler ${mine.length ? `(${mine.length}/2)` : ""}</div>
    ${mine.length ? `<div class="card">${mine.map((c) => `<div class="row"><span style="font-size:22px">${c.icon}</span><div class="grow"><div class="title">${c.label} <span class="muted small">${c.mine.pos}</span></div><div class="meter"><i style="width:${c.mine.lvl}%"></i></div><div class="sub">Level ${c.mine.lvl}/100 · lomba: ${esc(c.contest)}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px">${mbtn("Latihan", "practiceClub", [c.id], "")}${mbtn("Keluar", "quitClub", [c.id])}</div></div>`).join("")}</div>` : ""}
    <details class="fold"${mine.length ? "" : " open"}><summary>${mine.length ? "Daftar ekskul lain" : "Pilih ekskul"}</summary>
      <div class="grid compact" style="margin-top:8px">${clubs.filter((c) => !c.mine).map((c) => `<button class="tile" data-m="joinClub" data-args="${esc(JSON.stringify([c.id]))}" ${mine.length >= 2 ? "disabled" : ""}><span class="ic">${c.icon}</span><b>${c.label}</b></button>`).join("")}</div></details>
    <div class="section-title">Orang-orang di ${st === "kuliah" ? "kampus" : "kelas"}</div>
    <div class="card">${[guru, ...mates].filter(Boolean).map(personRow).join("") || `<div class="sub">Belum ada.</div>`}</div>
    ${sc.achievements.length ? `<div class="section-title">Prestasi</div><div class="card"><div class="sub">${sc.achievements.map((a) => `🏅 ${esc(a.text)}`).join("<br>")}</div></div>` : ""}
    <p class="muted small" style="margin-top:10px">Yang kamu bangun di sini terbawa ke masa depan: prestasi dan surat rekomendasi guru membantu masuk PTN dan dapat beasiswa${adm.score ? ` (saat ini +${adm.score} poin seleksi)` : ""}, jabatan di ekskul jadi nilai tambah di CV, dan teman yang tetap akrab setelah lulus bisa jadi "orang dalam" waktu kamu cari kerja.</p>`;
}
function panelKhusus() {
  const list = Careers.careerList(S);
  const cur = S.career && S.job?.special ? Careers.CAREERS[S.career.id] : null;
  const top = cur ? `<div class="card"><div class="row" style="padding:0"><span style="font-size:28px">${cur.icon}</span><div class="grow"><div class="title">${esc(S.job.title)}</div>
      <div class="sub">${cur.label} · level ${S.career.level + 1}/${cur.levels.length} · ±${rupiah(cur.levels[S.career.level][1])}/th${cur.skill ? ` · ${SKILLS[cur.skill]} ${S.skills[cur.skill] ?? 0}` : ""}${S.career.id === "petarung" ? ` · rekor ${S.career.record.win}-${S.career.record.loss}` : ""}</div>
      <div class="meter"><i style="width:${((S.career.level + 1) / cur.levels.length) * 100}%"></i></div></div></div>
      <div class="grid compact" style="margin-top:10px">${cur.acts.map((a) => { const lock = (a.minLevel && S.career.level < a.minLevel) || (a.maxLevel != null && S.career.level > a.maxLevel) || (a.once && usedNow(`karier:${a.id}`)); return `<button class="tile" data-m="careerAct" data-args="${esc(JSON.stringify([a.id]))}" ${lock ? "disabled" : ""}><span class="ic">${a.icon}</span><b>${a.label}</b><span>${a.minLevel && S.career.level < a.minLevel ? `Level ${a.minLevel + 1}+` : a.once && usedNow(`karier:${a.id}`) ? "Sudah tahun ini" : a.cost ? rupiah(a.cost) : ""}</span></button>`; }).join("")}</div></div>` : "";
  const mgrRole = ["atlet", "petarung"].includes(S.job?.special) ? "agen_atlet" : "manajer_artis";
  const mgr = Team.hired(S, mgrRole);
  const mgrHtml = cur ? `<div class="card" style="margin-top:10px"><div class="row" style="padding:0"><span style="font-size:24px">${Team.ROLE[mgrRole].icon}</span><div class="grow"><div class="title">${Team.ROLE[mgrRole].label}</div><div class="sub">${mgr ? `${esc(mgr.name)} · keahlian ${mgr.skill} · fee ${Team.feeText(Team.ROLE[mgrRole], mgr.mult)}` : "Belum punya. Manajer mencarikan job, menaikkan honor, dan peluang naik level."}</div></div><button class="btn ${mgr ? "ghost" : ""}" data-goto="tim:pro">${mgr ? "Kelola" : "Rekrut"}</button></div></div>` : "";
  return `${top}${mgrHtml}<div class="section-title">${cur ? "Ganti karier" : "Pilih karier khusus"}</div>
    <div class="card">${list.filter((c) => !c.current).map((c) => `<div class="row"><span style="font-size:22px">${c.icon}</span><div class="grow"><div class="title">${c.label}</div><div class="sub">${c.levels.map((l) => l[0]).join(" → ")}${c.reason ? ` · <span style="color:var(--bad)">${c.reason}</span>` : ""}</div></div>${mbtn("Mulai", "startCareer", [c.id], c.ok ? "" : "ghost", !c.ok)}</div>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Karier khusus naik level lewat bakat, latihan, dan keberuntungan. Ketenaranmu ikut naik. Kalau tidak aktif setahun, tawaran berkurang dan levelmu bisa turun.</p>`;
}
function panelPolitik() {
  const p = S.politics ?? {};
  const office = p.office ? Pol.OFFICE[p.office] : null;
  const polHtml = S.age >= 17 ? `<div class="card">
    ${office ? `<div class="title">${office.label} · sisa masa jabatan ${p.term} th</div><div class="sub">Kepuasan publik ${p.approval}% · janji ditepati ${p.kept.length}/${(p.promises ?? []).length}</div><div class="meter"><i style="width:${p.approval}%"></i></div>
      <div class="grid compact" style="margin-top:10px">${Pol.TERM_ACTS.map((a) => `<button class="tile" data-m="termAct" data-args="${esc(JSON.stringify([a.id]))}"><span class="ic">${a.icon}</span><b>${a.label}</b></button>`).join("")}</div>`
    : `${p.party ? `<div class="sub">Kader ${esc(p.party)}${(p.held ?? []).length ? ` · pernah menjabat ${p.held.map((h) => Pol.OFFICE[h]?.label ?? h).join(", ")}` : ""}</div>` : `<div class="sub" style="margin-bottom:6px">Gabung partai untuk bisa diusung:</div><div class="pills">${Pol.PARTIES.map((n) => mbtn(n, "joinParty", [n])).join("")}</div>`}
      ${Pol.officeList(S).map((o) => `<div class="row"><div class="grow"><div class="title">${o.label}</div><div class="sub">Dana kampanye ±${rupiah(o.cost)} · gaji ${rupiah(o.salary)}/bln${o.reason ? ` · <span style="color:var(--bad)">${o.reason}</span>` : ""}</div></div><button class="btn ${o.ok ? "" : "ghost"}" data-campaign="${o.id}" ${o.ok ? "" : "disabled"}>Maju</button></div>`).join("")}`}</div>` : "";
  const kons = Team.hired(S, "konsultan_politik");
  return `${polHtml || `<p class="muted small">Politik terbuka mulai usia 17.</p>`}${S.politics?.party ? `<div class="card" style="margin-top:10px"><div class="row" style="padding:0"><span style="font-size:24px">🗳️</span><div class="grow"><div class="title">Konsultan politik</div><div class="sub">${kons ? `${esc(kons.name)} · keahlian ${kons.skill}` : "Belum punya. Konsultan menaikkan peluang menang dan kepuasan publik."}</div></div><button class="btn ${kons ? "ghost" : ""}" data-goto="tim:pro">${kons ? "Kelola" : "Rekrut"}</button></div></div>` : ""}`;
}
function panelKantor() {
  const j = S.job;
  j.rep ??= 50;
  const boss = S.people.find((p) => p.alive && p.role === "atasan");
  const mates = S.people.filter((p) => p.alive && p.role === "rekan");
  return `<div class="card"><div class="row" style="padding:0"><span style="font-size:26px">🏢</span><div class="grow">
      <div class="title">Reputasi kantor: ${Social.repLabel(j.rep)}</div><div class="meter"><i style="width:${j.rep}%"></i></div>
      <div class="sub">${j.rep}/100 · kinerja ${Math.round(j.perf)}/100${boss ? ` · kedekatan dengan atasan ${boss.rel}/100` : ""}</div></div></div></div>
    <div class="section-title">Kegiatan di kantor</div>
    <div class="grid compact">${Social.OFFICE_ACTS.map((a) => `<button class="tile" data-m="officeAct" data-args="${esc(JSON.stringify([a.id]))}"><span class="ic">${a.icon}</span><b>${a.label}</b>${(S.used?.[`kantor:${a.id}`] ?? 0) >= 2 ? `<span>efek berkurang</span>` : ""}</button>`).join("")}</div>
    <div class="section-title">Orang-orang di kantor</div>
    <div class="card">${[boss, ...mates].filter(Boolean).map(personRow).join("") || `<div class="sub">Pekerjaanmu tidak punya atasan atau rekan tetap.</div>`}</div>
    <p class="muted small" style="margin-top:10px">Kedekatan dengan atasan dan rekan, plus reputasimu, ikut menentukan promosi dan kenaikan gaji. Reputasi tinggi bisa mendatangkan tawaran dari perusahaan lain. Rekan yang tetap dekat setelah kamu pindah kerja tetap ada di jaringanmu dan bisa membantu di kemudian hari.</p>`;
}

function personRow(p) {
  return `<button class="row" style="width:100%;text-align:left" data-person="${p.id}">
    <div class="face ${p.gender} ${p.alive ? "" : "dead"}">${esc(initials(p.name))}</div>
    <div class="grow"><div class="title">${esc(p.name)}</div><div class="sub">${roleOf(p)} · ${p.alive ? `${p.age} th` : "almarhum"}${p.job ? ` · ${esc(p.job)}` : ""}</div>
      ${p.alive ? `<div class="meter relbar"><i style="width:${p.rel}%"></i></div>` : ""}</div>
    <span class="muted">›</span></button>`;
}

function tabRelasi() {
  const groups = [
    ["Keluarga inti", ["ayah", "ibu", "saudara"]],
    ["Keluarga besar", ["kakek", "nenek", "paman", "bibi", "sepupu"]],
    ["Keluarga pasangan", ["mertua", "ipar"]],
    ["Asmara & pasangan", ["pasangan", "pacar", "selingkuhan", "gebetan", "kenalan"]],
    ["Anak & cucu", ["anak", "cucu"]],
    ["Teman", ["teman"]],
    [S.edu.current?.stage === "kuliah" ? "Kampus" : "Sekolah", ["guru", "sekelas"], (p) => !p.alumni],
    ["Kantor", ["atasan", "rekan"]],
    ["Jaringan & alumni", ["sekelas", "guru", "mantan_rekan"], (p) => p.alumni || p.role === "mantan_rekan"],
    ["Musuh", ["musuh"]],
    ["Lapas", ["napi", "sipir"]],
    ["Peliharaan", ["peliharaan"]],
  ];
  const html = groups.map(([t, roles, keep]) => {
    const list = S.people.filter((p) => roles.includes(p.role) && (!keep || keep(p))).sort((a, b) => Number(b.alive) - Number(a.alive) || roles.indexOf(a.role) - roles.indexOf(b.role) || (a.side ?? "").localeCompare(b.side ?? "") || b.age - a.age);
    return list.length ? `<div class="section-title">${t}</div><div class="card">${list.map(personRow).join("")}</div>` : "";
  }).join("");
  return `${energyDots()}${html}${S.age >= 17 && !S.people.some((p) => p.alive && ["pasangan", "pacar"].includes(p.role)) ? `<p class="muted small" style="margin-top:14px">Cari jodoh lewat tab <b>Kegiatan</b>.</p>` : ""}`;
}

const mbtn = (label, fn, args, cls = "ghost", disabled = false) =>
  `<button class="btn ${cls}" data-m="${fn}" data-args="${esc(JSON.stringify(args))}" ${disabled ? "disabled" : ""}>${label}</button>`;
const segs = (key, items) => `<div class="seg-tabs glass" data-key="${key}">${items.map(([id, l]) => `<button class="${sub[key] === id ? "on" : ""}" data-sub="${key}:${id}">${l}</button>`).join("")}</div>`;
const pnl = (l) => `<div class="kv small" style="margin-top:8px">
  <dt>Omzet (${l.units.toLocaleString("id-ID")} terjual)</dt><dd>${rupiah(l.revenue)}</dd>
  <dt>HPP / bahan baku</dt><dd>-${rupiah(l.cogs)}</dd>
  <dt>Gaji + BPJS + THR</dt><dd>-${rupiah(l.wages)}</dd>
  <dt>Sewa tempat</dt><dd>-${rupiah(l.rent)}</dd>
  <dt>Promosi</dt><dd>-${rupiah(l.promo)}</dd>
  <dt>Perawatan alat</dt><dd>-${rupiah(l.upkeep)}</dd>
  ${l.theft ? `<dt>Kas digelapkan</dt><dd>-${rupiah(l.theft)}</dd>` : ""}
  <dt>Pajak</dt><dd>-${rupiah(l.tax)}</dd>
  <dt><b>Laba bersih</b></dt><dd style="color:var(${l.profit >= 0 ? "--good" : "--bad"})">${rupiah(l.profit)}</dd>
  <dt>Permintaan vs kapasitas</dt><dd>${l.demand.toLocaleString("id-ID")} / ${l.capacity.toLocaleString("id-ID")}${l.demand > l.capacity ? " · kurang orang" : l.capacity > l.demand * 1.4 ? " · kelebihan orang" : ""}</dd>
</div>`;

function hartaKeuangan() {
  const inv = portfolioValue(S);
  const bizVal = S.businesses.reduce((t, b) => t + (b.value ?? 0), 0);
  const assetVal = S.assets.reduce((t, a) => t + a.value, 0);
  const em = emergencyMonths(S);
  const items = Object.entries(S.ledger?.items ?? {}).sort((a, b) => b[1] - a[1]);
  const net = items.reduce((t, [, v]) => t + v, 0);
  const mi = Team.hired(S, "manajer_investasi");
  const miCard = S.age >= 21 ? `<div class="card" style="margin-bottom:10px"><div class="row" style="padding:0"><span style="font-size:24px">📈</span><div class="grow"><div class="title">Manajer investasi pribadi</div><div class="sub">${mi ? `${esc(mi.name)} ${inv > 0 ? `mengelola ${rupiah(inv)}` : "mulai mengelola uangmu di akhir tahun ini"} · profil ${Team.RISK[mi.risk].label.toLowerCase()}` : "Belum punya. Serahkan pengelolaan uangmu ke profesional, atau atur sendiri di bawah."}</div></div><button class="btn ${mi ? "ghost" : ""}" data-goto="tim:pro">${mi ? "Kelola" : "Rekrut"}</button></div></div>` : "";
  return `${miCard}<div class="card"><dl class="kv">
      <dt>Uang tunai</dt><dd>${rupiah(S.money)}</dd>
      <dt>Investasi</dt><dd>${rupiah(inv)}</dd>
      <dt>Nilai bisnis</dt><dd>${rupiah(bizVal)}</dd>
      <dt>Aset</dt><dd>${rupiah(assetVal)}</dd>
      <dt>Utang</dt><dd style="${totalDebt(S) ? "color:var(--bad)" : ""}">-${rupiah(totalDebt(S))}</dd>
      <dt><b>Kekayaan bersih</b></dt><dd>${rupiah(netWorth(S))}</dd>
      <dt>Dana darurat</dt><dd>${em == null ? "—" : em > 60 ? "Lebih dari 5 tahun · aman" : `${em} bulan pengeluaran ${em < 3 ? "· idealnya 3–6 bulan" : "· aman"}`}</dd>
      ${S.jht ? `<dt>Saldo JHT BPJS</dt><dd>${rupiah(S.jht)}</dd>` : ""}
    </dl></div>
    ${S.age >= 18 ? `<div class="section-title">Gaya hidup</div><div class="card"><div class="pills">${Object.entries(LIFESTYLES).map(([k, l]) => `<button class="pillbtn ${S.lifestyle === k ? "on" : ""}" data-m="setLifestyle" data-args="${esc(JSON.stringify([k]))}">${l.label}</button>`).join("")}</div>
      <div class="sub" style="margin-top:8px">${LIFESTYLES[S.lifestyle].desc}. Makin tinggi gaya hidup, makin besar porsi penghasilan yang habis untuk belanja.</div></div>` : ""}
    ${S.age >= 18 ? `<div class="section-title">Asuransi</div><div class="card"><div class="row" style="padding:0"><div class="grow"><div class="title">Asuransi kesehatan swasta</div><div class="sub">Premi ${rupiah(insurancePremium(S))}/tahun. Biaya berobat jadi Rp 0. BPJS Kesehatan tetap jalan.</div></div>${mbtn(S.insurance ? "Hentikan" : "Ikut", "toggleInsurance", [], S.insurance ? "ghost" : "")}</div></div>` : ""}
    ${S.age >= 17 ? `<div class="section-title">Investasi</div><div class="card">${INVESTMENTS.map((v) => {
      const have = S.portfolio[v.id] ?? 0;
      const amts = [1e6, 10e6, 100e6].filter((a) => a >= v.min && a <= Math.max(0, S.money));
      return `<div class="row" style="align-items:flex-start"><div class="grow"><div class="title">${v.label} <span class="muted small">${have ? rupiah(have) : ""}</span></div><div class="sub">${v.note}</div>
        <div class="pills" style="margin-top:6px">${amts.map((a) => mbtn(`+${rupiah(a)}`, "invest", [v.id, a])).join("")}${have ? mbtn("Cairkan semua", "withdraw", [v.id, "all"]) : ""}${!amts.length && !have ? `<span class="sub">Uang tunai belum cukup (min. ${rupiah(v.min)})</span>` : ""}</div></div></div>`;
    }).join("")}</div>` : ""}
    ${items.length ? `<div class="section-title">Arus kas ${S.ledger.year}</div><div class="card"><dl class="kv small">${items.map(([k, v]) => `<dt>${esc(k)}</dt><dd style="color:var(${v >= 0 ? "--good" : "--bad"})">${v >= 0 ? "+" : "-"}${rupiah(Math.abs(v))}</dd>`).join("")}
      <dt><b>Bersih</b></dt><dd><b>${net >= 0 ? "+" : "-"}${rupiah(Math.abs(net))}</b></dd></dl>
      <div class="sub" style="margin-top:8px">Pekerja formal dipotong PPh 21 dan BPJS oleh kantor. Pekerja informal tidak dipotong, tapi bayar BPJS mandiri dan tidak punya JHT.</div></div>` : ""}`;
}

function hartaBisnis() {
  const bizHtml = S.businesses.map((b) => {
    const t = Biz.BUSINESS_TYPES.find((x) => x.id === b.type);
    const mgr = b.staff.find((e) => e.manager);
    return `<div class="card"><div class="row" style="padding:0"><span style="font-size:28px">${t.icon}</span><div class="grow"><div class="title">${esc(b.name)}</div>
        <div class="sub">${b.branches} cabang · ${b.staff.length} karyawan · tahun ke-${b.years} · nilai ±${rupiah(b.value ?? 0)}</div>
        <div class="sub">Reputasi ${b.rep}/100 · kualitas produk ${b.quality ?? 50}/100${b.facility ? " · punya fasilitas produksi" : ""}${b.competitor ? " · ⚠️ ada pesaing" : ""}${b.lossYears >= 2 ? " · ⚠️ rugi 2 tahun berturut-turut" : ""}</div><div class="meter"><i style="width:${b.rep}%"></i></div></div></div>
      ${b.last ? pnl(b.last) : `<div class="sub" style="margin-top:8px">Laporan laba-rugi muncul setelah satu tahun berjalan. Pemilik yang tidak punya pekerjaan lain ikut melayani; kalau kamu bekerja di tempat lain, rekrut karyawan atau manajer.</div>`}
      <div class="sub" style="margin-top:10px"><b>Harga</b></div><div class="pills">${Object.entries(Biz.PRICE).map(([k, v]) => `<button class="pillbtn ${b.price === k ? "on" : ""}" data-m="setPrice" data-args="${esc(JSON.stringify([b.uid, k]))}">${v.label}</button>`).join("")}</div>
      <div class="sub" style="margin-top:8px"><b>Stok bahan</b></div><div class="pills">${Object.entries(Biz.STOCK).map(([k, v]) => `<button class="pillbtn ${(b.stock ?? "normal") === k ? "on" : ""}" data-m="setStock" data-args="${esc(JSON.stringify([b.uid, k]))}">${v.label}</button>`).join("")}</div>
      <div class="sub" style="margin-top:8px"><b>Promosi</b></div><div class="pills">${Biz.PROMO.map((v, i) => `<button class="pillbtn ${b.promo === i ? "on" : ""}" data-m="setPromo" data-args="${esc(JSON.stringify([b.uid, i]))}">${v.label}</button>`).join("")}</div>
      <div class="sub" style="margin-top:10px"><b>Karyawan</b> ${mgr ? "· dikelola manajer" : S.job ? "· tanpa manajer, kamu sibuk kerja di tempat lain (kendali berkurang)" : ""}</div>
      ${b.staff.map((e) => `<div class="row"><div class="face ${e.gender}">${esc(initials(e.name))}</div><div class="grow"><div class="title">${esc(e.name)}${e.manager ? " · manajer" : ""}</div>
        <div class="sub">Skill ${e.skill} · semangat ${e.morale} · ${rupiah(e.salary)}/bln · ${e.years} th${e.cause === "theft" ? " · <span style=\"color:var(--bad)\">ketahuan menggelapkan</span>" : ""}</div></div>
        <div class="pills" style="justify-content:flex-end">${mbtn("Naik gaji", "raise", [b.uid, e.id])}${mbtn(e.cause === "theft" ? "Pecat" : `PHK (${rupiah(Biz.severance(e))})`, "fire", [b.uid, e.id])}</div></div>`).join("") || `<div class="sub">Belum ada karyawan.</div>`}
      ${(b.candidates ?? []).length ? `<div class="sub" style="margin-top:10px"><b>Pelamar</b> (UMK ${esc(S.place)} ${rupiah(Biz.umk(S))})</div>${b.candidates.map((c) => `<div class="row"><div class="face ${c.gender}">${esc(initials(c.name))}</div><div class="grow"><div class="title">${esc(c.name)}${c.manager ? " · calon manajer" : ""}</div>
        <div class="sub">Skill ${c.skill} · minta ${rupiah(c.expect)}/bln${c.hints.length ? ` · ${c.hints.join(", ")}` : ""}</div></div>${mbtn("Rekrut", "hire", [b.uid, c.id], "")}</div>`).join("")}` : ""}
      <div class="row" style="padding:8px 0 0"><input class="name-input" id="rename-${b.uid}" maxlength="40" placeholder="Nama merek baru" style="flex:1;min-width:0"><button class="btn ghost" data-rename="${b.uid}">Ganti nama</button></div>
      <div class="pills" style="margin-top:12px">${mbtn("Bonus 1 bulan gaji", "bonusAll", [b.uid])}${mbtn("Pelatihan karyawan", "train", [b.uid])}${mbtn("Pasang lowongan (Rp 500 rb)", "refreshCandidates", [b.uid])}${mgr ? "" : mbtn("Cari manajer (Rp 1,5 jt)", "refreshCandidates", [b.uid, true])}${mbtn(`Kembangkan produk (${rupiah(t.setup * 0.25)})`, "developProduct", [b.uid])}${b.facility ? "" : mbtn(`Bangun fasilitas produksi (${rupiah(t.setup * 2)})`, "buildFacility", [b.uid])}${mbtn(`Buka cabang (${rupiah(t.setup * 0.8)})`, "expand", [b.uid])}${mbtn(`Jual bisnis (±${rupiah(Biz.valuation(b))})`, "sellBusiness", [b.uid])}</div>
    </div>`;
  }).join("");
  const startHtml = S.age >= 17 ? `<details class="fold" ${S.businesses.length ? "" : "open"}><summary class="section-title">Mulai usaha baru (${Biz.BUSINESS_TYPES.length} jenis)</summary><div class="card">${Biz.BUSINESS_TYPES.map((t) => `<div class="row"><span style="font-size:24px">${t.icon}</span><div class="grow"><div class="title">${t.label}</div>
      <div class="sub">Modal ${rupiah(t.setup)} · sewa ${rupiah(t.rent)}/bln · harga ${rupiah(t.price)}/${t.unit} · HPP ${Math.round(t.cogs * 100)}%${t.skill ? ` · pemilik ahli ${SKILLS[t.skill].toLowerCase()} lebih untung` : ""}</div></div>
      <div class="pills" style="flex-direction:column">${mbtn("Buka", "startBusiness", [t.id], S.money >= t.setup ? "" : "ghost", S.money < t.setup)}${mbtn(`Akuisisi (${rupiah(t.setup * 3.2)})`, "acquireBusiness", [t.id], "ghost", S.money < t.setup * 3.2)}</div></div>`).join("")}
      <div class="sub" style="margin-top:6px">Modal bisa dari tabungan atau pinjaman (tab Utang). Bisnis kecil kena PPh final 0,5% dari omzet.</div></div></details>` : `<p class="muted small">Usaha bisa dimulai pada usia 17.</p>`;
  return `${bizHtml}${startHtml}<div class="card" style="margin-top:10px"><div class="row" style="padding:0"><span style="font-size:22px">🧑‍💼</span><div class="grow"><div class="title">Akuntan, staf rumah & konsultan</div><div class="sub">Semua orang yang kamu pekerjakan di luar bisnis ada di tab Tim.</div></div><button class="btn ghost" data-goto="tim:pro">Buka Tim</button></div></div>`;
}

function hartaAset() {
  const items = shop(S);
  return `${S.assets.length ? `<div class="section-title">Milikmu</div><div class="card">${S.assets.map((a) => `
      <div class="row"><div class="grow"><div class="title">${a.label}</div><div class="sub">Nilai sekarang ${rupiah(a.value)} · dibeli usia ${a.boughtAge}</div></div><button class="btn ghost" data-sell="${a.uid}">Jual</button></div>`).join("")}</div>` : ""}
    <div class="section-title">Beli</div>
    <div class="card">${items.map((a) => `
      <div class="row"><div class="grow"><div class="title">${a.label}</div><div class="sub">${rupiah(a.price)}${a.business ? ` · usaha ±${rupiah(a.business.income)}/bln` : ""}${a.depreciate < 0 ? " · nilainya cenderung naik" : ""}${S.age < a.minAge ? ` · min. usia ${a.minAge}` : a.ok && a.credit ? " · bisa kredit DP 20%" : ""}</div></div>
      <button class="btn ${a.ok ? "" : "ghost"}" data-buy="${a.id}" ${a.ok ? "" : "disabled"}>Beli</button></div>`).join("")}</div>
    <div class="section-title">Hewan peliharaan</div>
    <div class="card">${PETS.map((pt) => `
      <div class="row"><div class="grow"><div class="title">${pt.label}</div><div class="sub">${pt.price ? rupiah(pt.price) : "Adopsi gratis"} · biaya rawat ±${rupiah(pt.upkeep)}/th</div></div>
      <button class="btn ${S.age >= 6 && (!pt.price || S.money >= pt.price) ? "" : "ghost"}" data-adopt="${pt.id}" ${S.age >= 6 && (!pt.price || S.money >= pt.price) ? "" : "disabled"}>${pt.price ? "Beli" : "Adopsi"}</button></div>`).join("")}</div>`;
}

function hartaProperti() {
  const mine = S.properties ?? [];
  const rentTotal = mine.filter((p) => p.tenant).reduce((t, p) => t + Assets.rentOf(p) * (Assets.PROPERTY[p.id].units ?? 1), 0);
  const ag = Team.hired(S, "agen_properti");
  const agCard = mine.length ? `<div class="card" style="margin-bottom:10px"><div class="row" style="padding:0"><span style="font-size:24px">🏘️</span><div class="grow"><div class="title">Agen & pengelola properti</div><div class="sub">${ag ? `${esc(ag.name)} mengurus penyewa dan perbaikan` : "Belum punya. Agen mencarikan penyewa dan mengurangi masalah penyewa."}</div></div><button class="btn ${ag ? "ghost" : ""}" data-goto="tim:pro">${ag ? "Kelola" : "Rekrut"}</button></div></div>` : "";
  return `${agCard}${mine.length ? `<div class="section-title">Propertimu (${mine.length}) · sewa ±${rupiah(rentTotal)}/bln</div>${mine.map((p) => { const d = Assets.PROPERTY[p.id]; return `<div class="card" style="margin-bottom:10px"><div class="row" style="padding:0"><span style="font-size:26px">${d.icon}</span><div class="grow"><div class="title">${esc(p.label)}${S.home === p.uid ? " · 🏠 kamu tinggal di sini" : ""}</div>
      <div class="sub">Nilai ${rupiah(p.value)} · kondisi ${p.cond}/100${p.renovated ? ` · renovasi ${p.renovated}×` : ""}</div>
      <div class="sub">${p.tenant ? `Disewa ${esc(p.tenant.who)} · ${rupiah(Assets.rentOf(p))}/bln${d.units ? ` × ${d.units} unit` : ""} · kepuasan penyewa ${p.tenant.mood}/100` : S.home === p.uid ? "Ditempati sendiri" : "Kosong"}</div><div class="meter"><i style="width:${p.cond}%"></i></div></div></div>
      <div class="sub" style="margin-top:8px"><b>Harga sewa</b></div><div class="pills">${Object.entries(Assets.RENT_LEVEL).map(([k, v]) => `<button class="pillbtn ${p.rentLevel === k && p.tenant ? "on" : ""}" data-m="propertyAction" data-args="${esc(JSON.stringify([p.uid, "sewakan", k]))}">${p.tenant ? "" : "Sewakan · "}${v.label}</button>`).join("")}</div>
      <div class="pills" style="margin-top:8px">${S.home === p.uid ? "" : mbtn("Tinggal di sini", "propertyAction", [p.uid, "tinggal"])}${p.tenant ? mbtn("Minta penyewa pindah", "propertyAction", [p.uid, "usir"]) : ""}${mbtn(`Perbaiki (${rupiah(p.value * 0.02)})`, "propertyAction", [p.uid, "perbaiki"])}${p.renovated < 2 ? mbtn(`Renovasi (${rupiah(p.value * 0.12)})`, "propertyAction", [p.uid, "renovasi"]) : ""}${mbtn(`Jual (${rupiah(p.value * 0.97)})`, "propertyAction", [p.uid, "jual"])}</div></div>`; }).join("")}` : ""}
    <div class="section-title">Beli properti</div>
    <div class="card">${Assets.PROPERTIES.map((d) => `<div class="row"><span style="font-size:22px">${d.icon}</span><div class="grow"><div class="title">${d.label}</div><div class="sub">${rupiah(d.price)} · sewa ±${rupiah(d.rent)}/bln${d.units ? ` per kamar (${d.units} kamar)` : ""} · naik ±${Math.round(d.grow * 100)}%/th</div></div>
      <div class="pills" style="flex-direction:column">${mbtn("Tunai", "buyProperty", [d.id, "tunai"], S.money >= d.price ? "" : "ghost", S.money < d.price || S.age < 21)}${mbtn("KPR (DP 20%)", "buyProperty", [d.id, "kpr"], "ghost", S.money < d.price * 0.2 || !S.job || S.age < 21)}</div></div>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Properti naik nilainya tiap tahun, kena PBB, dan makin rusak kalau tidak dirawat. Harga sewa mahal berarti lebih sulit dapat penyewa. Penyewa bisa telat bayar, merusak, atau kabur.</p>`;
}
function hartaKendaraan() {
  const mine = S.vehicles ?? [];
  return `${mine.length ? `<div class="section-title">Garasimu (${mine.length})</div>${mine.map((v) => { const d = Assets.VEHICLE[v.id]; return `<div class="card" style="margin-bottom:10px"><div class="row" style="padding:0"><span style="font-size:26px">${d.icon}</span><div class="grow"><div class="title">${esc(v.label)}</div><div class="sub">Nilai ${rupiah(v.value)} · kondisi ${v.cond}/100${v.mods ? ` · modifikasi ${v.mods}×` : ""} · biaya ±${rupiah(d.upkeep)}/th</div><div class="meter"><i style="width:${v.cond}%"></i></div></div></div>
      <div class="pills" style="margin-top:8px">${mbtn(`Servis (${rupiah(d.upkeep * 0.4)})`, "vehicleAction", [v.uid, "servis"])}${["motor", "mobil"].includes(d.kind) ? mbtn(`Modifikasi (${rupiah(d.price * 0.1)})`, "vehicleAction", [v.uid, "modif"]) : ""}${d.race ? mbtn("Ikut balapan resmi", "vehicleAction", [v.uid, "balap"]) : ""}${["motor", "mobil"].includes(d.kind) ? mbtn("Balap liar", "vehicleAction", [v.uid, "liar"]) : ""}${mbtn(`Jual (${rupiah(v.value * 0.92)})`, "vehicleAction", [v.uid, "jual"])}</div></div>`; }).join("")}` : ""}
    <div class="section-title">Beli kendaraan</div>
    <div class="card">${Assets.VEHICLES.map((d) => `<div class="row"><span style="font-size:22px">${d.icon}</span><div class="grow"><div class="title">${d.label}</div><div class="sub">${rupiah(d.price)} · biaya ±${rupiah(d.upkeep)}/th${d.dep < 0 ? " · nilainya naik" : ""}${d.race ? " · bisa balapan" : ""}</div></div>
      <div class="pills" style="flex-direction:column">${mbtn("Tunai", "buyVehicle", [d.id, "tunai"], S.money >= d.price ? "" : "ghost", S.money < d.price || S.age < 17)}${["motor", "mobil"].includes(d.kind) ? mbtn("Kredit (DP 25%)", "buyVehicle", [d.id, "kredit"], "ghost", S.money < d.price * 0.25 || !S.job) : ""}</div></div>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Kendaraan menyusut nilainya (kecuali mobil klasik), butuh pajak dan perawatan, dan makin rawan kecelakaan kalau kondisinya buruk atau kamu tidak punya SIM.</p>`;
}
function hartaKoleksi() {
  const mine = S.collection ?? [];
  const lots = Assets.auctionLots(S);
  return `${mine.length ? `<div class="section-title">Koleksimu (${mine.length})</div><div class="card">${mine.map((c) => `<div class="row"><span style="font-size:22px">${Assets.COLLECTIBLE[c.id]?.icon ?? "💎"}</span><div class="grow"><div class="title">${esc(c.label)}</div><div class="sub">Taksiran ${rupiah(c.value)} · dibeli ${rupiah(c.paid)} dari ${c.source}</div></div>${mbtn("Jual ke kolektor", "sellCollectible", [c.uid])}</div>`).join("")}</div>` : ""}
    <div class="section-title">Balai lelang tahun ini</div>
    <div class="card">${lots.map((l) => { const sold = S.used?.[`lelang:${l.id}`]; return `<div class="row"><span style="font-size:22px">${l.icon}</span><div class="grow"><div class="title">${l.label}</div><div class="sub">Taksiran ${rupiah(l.estimate)}${sold ? " · sudah terjual" : ""}</div></div>
      ${sold ? "" : `<div class="pills" style="flex-direction:column">${[1, 2, 4].map((r) => mbtn(`Tawar ${rupiah(l.estimate * (1 + 0.1 * r))}`, "bid", [l.id, r], "ghost", S.money < l.estimate * (1 + 0.1 * r))).join("")}</div>`}</div>`; }).join("")}
      <div class="sub" style="margin-top:6px">Kolektor lain ikut menawar. Makin tinggi tawaranmu, makin besar peluang menang.</div></div>
    ${S.age >= 18 ? `<details class="fold"><summary class="section-title">🕶️ Pasar gelap ›</summary><div class="card">${Assets.COLLECTIBLES.map((c) => `<div class="row"><span style="font-size:22px">${c.icon}</span><div class="grow"><div class="title">${c.label}</div><div class="sub">Ditawarkan ±${rupiah(c.value * 0.45)} (nilai pasar ${rupiah(c.value)})</div></div>${mbtn("Beli", "blackMarket", [c.id], "ghost", S.money < c.value * 0.55)}</div>`).join("")}
      <div class="sub" style="margin-top:6px;color:var(--bad)">Jauh di bawah harga pasar, tapi banyak barang palsu, ada risiko digerebek polisi, dan karmamu turun.</div></div></details>` : ""}`;
}

function hartaUtang() {
  return `${S.debts.length ? `<div class="section-title">Utangmu</div><div class="card">${S.debts.map((d) => `
      <div class="row"><div class="grow"><div class="title">${esc(d.label)}</div><div class="sub">Sisa ${rupiah(d.amount)}${d.rate ? ` · bunga ${Math.round(d.rate * 100)}%/th` : " · tanpa bunga"} · sejak usia ${d.since}</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${d.amount > 1e6 ? `<button class="btn ghost" data-repay="${d.id}" data-amt="${Math.round(d.amount / 4)}">Cicil ${rupiah(Math.round(d.amount / 4))}</button>` : ""}<button class="btn" data-repay="${d.id}" data-amt="all" ${S.money >= d.amount ? "" : "disabled"}>Lunasi</button></div></div>`).join("")}</div>` : `<div class="card"><div class="sub">Kamu tidak punya utang. ${S.loan ? `Sisa kredit aset ${rupiah(S.loan)} dicicil otomatis.` : ""}</div></div>`}
    ${S.age >= 10 ? `<div class="section-title">Pinjam uang</div><div class="card">${loanOptions(S).map((l) => `
      <div class="row" style="align-items:flex-start"><span style="font-size:22px">${l.icon}</span><div class="grow"><div class="title">${l.label}</div><div class="sub">${l.ok ? l.note : `<span style="color:var(--bad)">${l.reason}</span>`}</div>
        ${l.ok ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${l.amounts.map((a) => `<button class="btn ghost" data-borrow="${l.id}" data-amount="${a}">${rupiah(a)}</button>`).join("")}</div>` : ""}</div></div>`).join("")}
      <div class="sub" style="margin-top:6px">Bisa juga pinjam atau minta uang ke keluarga dan teman yang sudah berpenghasilan lewat tab Relasi.</div></div>` : ""}`;
}

function tabHarta() {
  const body = { keuangan: hartaKeuangan, bisnis: hartaBisnis, properti: hartaProperti, kendaraan: hartaKendaraan, koleksi: hartaKoleksi, aset: hartaAset, utang: hartaUtang }[sub.harta]();
  return `${segs("harta", [["keuangan", "Ringkasan & investasi"], ["bisnis", "Bisnis"], ["properti", "Properti"], ["kendaraan", "Kendaraan"], ["koleksi", "Koleksi"], ["aset", "Aset lain"], ["utang", "Utang & pinjaman"]])}${body}`;
}

// ---------- lifestyle: shop, holidays, hobbies ----------
function gayaBelanja() {
  const list = Life.shopList(S);
  const promo = list.find((x) => x.promo)?.promo;
  const shown = list.filter((x) => x.cat === sub.toko);
  return `${promo ? `<div class="card promo"><b>🏷️ ${promo.label}</b><div class="sub">Diskon ${promo.pct}% untuk beberapa barang tahun ini. Promo berganti tiap tahun.</div></div>` : ""}
    ${segs("toko", Life.SHOP_CATS)}
    <div class="grid compact">${shown.map((x) => `<button class="tile" data-shop="${x.id}" ${x.ok ? "" : "disabled"}><span class="ic">${x.icon}</span><b>${x.label}</b><span>${x.reason || (x.promo ? `<s>${rupiah(x.base)}</s> ${rupiah(x.price)}` : rupiah(x.price))}${x.owned ? ` · punya ${x.owned}` : ""}</span></button>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Barang menua dan bisa rusak. Beli di toko resmi, lewat marketplace (lebih murah tapi berisiko KW atau penipuan), atau pakai PayLater (jadi utang berbunga).</p>`;
}
function gayaPunya() {
  const items = S.items ?? [];
  if (!items.length) return `<div class="card"><div class="sub">Belum punya barang. Belanja dulu di tab Belanja.</div></div>`;
  return `<div class="card">${items.map((it) => {
    const def = Life.ITEM[it.id];
    const left = def?.collect ? null : Math.max(0, 100 - Math.round(((it.age ?? 0) / (it.life || 1)) * 100));
    return `<div class="row"><span style="font-size:22px">${def?.icon ?? "📦"}</span><div class="grow"><div class="title">${esc(it.label)}${it.fake ? ` <span class="pill gray">KW</span>` : ""}</div>
      <div class="sub">${def?.collect ? "Barang koleksi · harga mengikuti pasar" : `Kondisi ${left}%`} · laku ±${rupiah(it.fake ? it.value * 0.2 : it.value)}${def?.yearly ? ` · ${Object.entries(def.yearly).map(([k, v]) => `${v > 0 ? "+" : ""}${v} ${STAT_LABEL[k]}/th`).join(", ")}` : ""}</div>
      ${left !== null ? `<div class="meter"><i style="width:${left}%"></i></div>` : ""}</div>
      <button class="btn ghost" data-m="sellItem" data-args='${esc(JSON.stringify([it.uid]))}'>Jual</button></div>`;
  }).join("")}</div>`;
}
function gayaLiburan() {
  if (S.age < 17) return `<div class="card"><div class="sub">Liburan sendiri baru bisa mulai usia 17. Sementara itu, ikut keluarga lewat kejadian acak.</div></div>`;
  const regions = [["lokal", "Dekat"], ["domestik", "Nusantara"], ["luar", "Luar negeri"], ["eksklusif", "Eksklusif"]];
  const list = Life.DESTINATIONS.filter((d) => d.region === sub.trip);
  const pass = S.docs?.paspor;
  return `${segs("trip", regions)}
    ${["luar", "eksklusif"].includes(sub.trip) && !pass ? `<div class="card" style="margin-bottom:10px"><div class="sub">Butuh paspor. Urus lewat Kegiatan → Urusan → Bikin paspor.</div></div>` : ""}
    <div class="grid compact">${list.map((d) => `<button class="tile" data-trip="${d.id}" ${["luar", "eksklusif"].includes(d.region) && !pass ? "disabled" : ""}><span class="ic">${d.icon}</span><b>${d.label}</b><span>mulai ${rupiah(d.cost * 0.6)}/orang</span></button>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Liburan menaikkan kebahagiaan dan kedekatan dengan yang diajak. Kalau kerja, lebih dari sekali setahun memakan jatah cuti.${(S.used?.liburan ?? 0) ? ` Tahun ini sudah ${S.used.liburan}× liburan.` : ""}</p>`;
}
function gayaHobi() {
  const list = Life.hobbyList(S);
  const mine = list.filter((h) => h.active).sort((a, b) => b.lvl - a.lvl);
  const mineHtml = mine.length ? `<div class="section-title">Hobimu</div><div class="card">${mine.map((h) => `
    <div class="row"><span style="font-size:22px">${h.icon}</span><div class="grow"><div class="title">${h.label} <span class="muted small">${Life.LEVEL_NAME(h.lvl)}</span></div>
      <div class="meter"><i style="width:${h.lvl}%"></i></div>
      <div class="sub">${h.lvl}/100${h.gear ? ` · alat: ${h.hasGear ? "✅ punya" : `belum punya ${Life.ITEM[h.gear].label.toLowerCase()}`}` : ""}${(S.used?.[`hobi:${h.id}`] ?? 0) ? " · aktif tahun ini" : " · belum dilakukan tahun ini, bisa menurun"}</div>
      ${h.earn && h.lvl >= 80 ? `<button class="btn" style="margin-top:8px" data-m="cashHobby" data-args='${esc(JSON.stringify([h.id]))}' ${h.earned ? "disabled" : ""}>${h.earned ? "Sudah tahun ini" : `💰 ${h.earn.label}`}</button>` : ""}</div>
      <button class="btn ghost" data-m="practiceHobby" data-args='${esc(JSON.stringify([h.id]))}' ${h.ok ? "" : "disabled"}>Lakukan</button></div>`).join("")}</div>` : "";
  const rest = list.filter((h) => !h.active);
  return `${mineHtml}<div class="section-title">${mine.length ? "Coba hobi baru" : "Pilih hobi"}</div>
    <div class="grid compact">${rest.map((h) => `<button class="tile" data-m="practiceHobby" data-args='${esc(JSON.stringify([h.id]))}' ${h.ok ? "" : "disabled"}><span class="ic">${h.icon}</span><b>${h.label}</b><span>${h.reason || (h.cost ? rupiah(h.cost) : "Gratis")}</span></button>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Makin sering ditekuni, makin jago. Level 30 gabung komunitas, level 60 ikut lomba, level 80 bisa menghasilkan uang. Hobi yang ditinggal setahun akan menurun.</p>`;
}
function tabGaya() {
  if (S.prison) return `<div class="card"><b>🔒 Kamu sedang di lapas.</b><div class="sub" style="margin-top:6px">Belanja, liburan, dan hobi menunggu sampai kamu bebas.</div></div>`;
  const body = { belanja: gayaBelanja, liburan: gayaLiburan, hobi: gayaHobi, punya: gayaPunya }[sub.gaya]();
  return `${segs("gaya", [["belanja", "Belanja"], ["liburan", "Liburan"], ["hobi", "Hobi"], ["punya", `Barangku${S.items?.length ? ` (${S.items.length})` : ""}`]])}${body}`;
}

// ---------- Tim: everyone you hire ----------
function teamPro() {
  return `<p class="small muted" style="margin:0 0 10px">Profesional yang bekerja untukmu. Pilih kandidat: yang jago biasanya lebih mahal, dan yang kurang jujur bisa menggelapkan uangmu.</p>
    ${[...Team.ROLES].sort((a, b) => Number(!!Team.hired(S, b.id)) - Number(!!Team.hired(S, a.id)) || Number(!a.req(S)) * -1 + Number(!b.req(S))).map((r) => {
      const m = Team.hired(S, r.id);
      const why = r.req(S);
      const head = `<div class="row" style="padding:0"><span style="font-size:26px">${r.icon}</span><div class="grow"><div class="title">${r.label}</div><div class="sub">${r.desc}</div></div></div>`;
      if (m) return `<div class="card" style="margin-bottom:10px">${head}
        <div class="row"><div class="face ${m.gender}">${esc(initials(m.name))}</div><div class="grow"><div class="title">${esc(m.name)}</div><div class="sub">Keahlian ${m.skill} · ${m.years} th bekerja · fee ${Team.feeText(r, m.mult)}</div></div>${mbtn("Berhentikan", "fireTeam", [r.id])}</div>
        ${r.id === "manajer_investasi" ? `<div class="sub" style="margin-top:6px"><b>Profil risiko</b></div><div class="pills">${Object.entries(Team.RISK).map(([k, v]) => `<button class="pillbtn ${m.risk === k ? "on" : ""}" data-m="setRisk" data-args="${esc(JSON.stringify([k]))}">${v.label}</button>`).join("")}</div><div class="sub" style="margin-top:6px">Setiap tahun uang tunai di atas dana darurat diinvestasikan otomatis. Lihat hasilnya di Harta → Ringkasan.</div>` : ""}</div>`;
      if (why) return `<div class="card" style="margin-bottom:10px;opacity:.75">${head}<div class="sub" style="margin-top:6px;color:var(--bad)">${why}</div></div>`;
      return `<div class="card" style="margin-bottom:10px">${head}<div class="sub" style="margin-top:8px"><b>Kandidat tahun ini</b></div>
        ${Team.candidates(S, r.id).map((c) => `<div class="row"><div class="face ${c.gender}">${esc(initials(c.name))}</div><div class="grow"><div class="title">${esc(c.name)}</div><div class="sub">Keahlian ${c.skill} · fee ${Team.feeText(r, c.mult)}${c.hints.length ? ` · ${c.hints.join(", ")}` : ""}</div></div>${mbtn("Rekrut", "hireTeam", [r.id, c.id], "")}</div>`).join("")}</div>`;
    }).join("")}`;
}
function teamKaryawan() {
  const biz = S.businesses ?? [];
  if (!biz.length) return `<div class="card"><div class="sub">Kamu belum punya bisnis. Karyawan direkrut dari tiap bisnis.</div><button class="btn" style="margin-top:8px" data-goto="harta:bisnis">Buka Harta → Bisnis</button></div>`;
  return biz.map((b) => `<div class="card" style="margin-bottom:10px"><div class="title">${esc(b.name)}</div><div class="sub">${b.staff.length} karyawan${b.staff.find((e) => e.manager) ? " · ada manajer" : " · belum ada manajer"}</div>
    ${b.staff.map((e) => `<div class="row"><div class="face ${e.gender}">${esc(initials(e.name))}</div><div class="grow"><div class="title">${esc(e.name)}${e.manager ? " · manajer" : ""}</div><div class="sub">Skill ${e.skill} · semangat ${e.morale} · ${rupiah(e.salary)}/bln</div></div></div>`).join("")}
    <button class="btn ghost" style="margin-top:8px" data-goto="harta:bisnis">Kelola di Harta → Bisnis</button></div>`).join("");
}
function tabTim() {
  if (S.age < 17) return `<div class="card"><div class="title">Tim</div><div class="sub">Mulai usia 17 kamu bisa merekrut orang: manajer artis, manajer investasi, akuntan, ART, sopir, pengawal, dan konsultan pribadi.</div></div>`;
  S.staff ??= [];
  const staffGroup = (group, title, note) => `<div class="section-title">${title} (${S.staff.filter((p) => (p.group ?? "rumah") === group).length})</div><div class="card">
    ${S.staff.filter((p) => (p.group ?? "rumah") === group).map((p) => `<div class="row"><div class="grow"><div class="title">${esc(p.name)} · ${esc(p.label)}</div><div class="sub">${rupiah(p.salary)}/bln${group === "rumah" ? ` · semangat ${p.morale}` : " · kontrak"} · ${p.years} th</div></div><div class="pills">${group === "rumah" ? mbtn("Naik gaji", "raiseStaff", [p.id]) : ""}${mbtn(group === "rumah" ? "Berhentikan" : "Putus kontrak", "fireStaff", [p.id])}</div></div>`).join("")}
    ${Biz.STAFF_TYPES.filter((t) => t.group === group && !S.staff.some((x) => x.type === t.id)).map((t) => `<div class="row"><div class="grow"><div class="title">${t.label}</div><div class="sub">±${rupiah(Math.max(t.base, Biz.umk(S) * 0.6))}/bln${group === "rumah" ? " + THR" : ""} · ${t.desc}</div></div>${mbtn(group === "rumah" ? "Pekerjakan" : "Kontrak", "hireStaff", [t.id])}</div>`).join("")}
    <div class="sub" style="margin-top:6px">${note}</div></div>`;
  const body = sub.tim === "rumah" ? (S.age >= 21 ? staffGroup("rumah", "Pembantu, sopir, pengawal & staf pribadi", "Gaji terlalu rendah membuat pekerja tidak betah dan berhenti.") : `<div class="card"><div class="sub">Staf rumah bisa dipekerjakan mulai usia 21.</div></div>`)
    : sub.tim === "konsultan" ? (S.age >= 21 ? staffGroup("konsultan", "Konsultan pribadi", "Honor dibayar bulanan. Efeknya berlaku setiap tahun selama kontrak berjalan.") : `<div class="card"><div class="sub">Konsultan bisa dikontrak mulai usia 21.</div></div>`)
    : sub.tim === "karyawan" ? teamKaryawan() : teamPro();
  return `${segs("tim", [["pro", `Profesional${(S.team ?? []).length ? ` (${S.team.length})` : ""}`], ["konsultan", "Konsultan"], ["rumah", "Staf rumah"], ["karyawan", "Karyawan bisnis"]])}${body}`;
}

/** Small screens get a one-row stats bar by default; tapping the bar switches. */
function dockCompact() {
  const pref = store.get("hyrup.dock.v1", null);
  return pref == null ? innerHeight < 760 : pref === "compact";
}
function statsDock() {
  const tabs = [["hidup", "Hidup"], ["kegiatan", "Aktivitas"], ["kerja", "Karier"], null, ["relasi", "Relasi"], ["harta", "Harta"], ["tim", "Tim"]];
  const compact = dockCompact();
  const short = { sehat: "Sehat", bahagia: "Bahagia", ilmu: "Ilmu", penampilan: "Rupa", karisma: "Karisma", nama: "Nama" };
  return `<div class="dock">
    <button class="stats ${compact ? "compact" : ""}" data-act="toggle-stats" aria-label="Ringkas atau besarkan panel statistik">${STAT_KEYS.map((k) => `<div class="stat ${k} ${S.stats[k] < 25 ? "low" : ""}"><label><span>${compact ? short[k] : STAT_LABEL[k]}</span><span>${S.stats[k]}</span></label><div class="meter"><i style="width:${S.stats[k]}%"></i></div></div>`).join("")}</button>
    <nav class="tabs">${tabs.map((t) => t === null
      ? `<button class="ageup" data-act="ageup" aria-label="Tambah satu tahun"><big>+1</big>Tahun</button>`
      : `<button class="tab ${tab === t[0] ? "on" : ""}" data-tab="${t[0]}"><span class="ic">${icon(t[0])}</span>${t[1]}</button>`).join("")}</nav>
  </div>`;
}

function renderGame() {
  if (tab === "gaya") { tab = "kegiatan"; sub.aktivitas = sub.gaya ?? "belanja"; }
  const body = { hidup: tabHidup, kegiatan: tabKegiatan, kerja: tabKerja, relasi: tabRelasi, harta: tabHarta, tim: tabTim }[tab]();
  $app.innerHTML = `${header()}<main class="content" id="content">${body}</main>${statsDock()}`;
  if (!S.alive) document.querySelector(".dock").innerHTML = `<div style="padding:12px 16px"><button class="btn block" data-act="back-obit">← Kembali ke kenang-kenangan</button></div>`;

}

// ---------- obituary ----------
function renderDeath() {
  const o = obituary(S);
  $app.innerHTML = `${header()}<div class="scroll" id="content"><section class="tomb">
    <div class="stone"><div class="small">Telah berpulang</div><b>${esc(o.name)}</b><div class="small">${o.years}</div></div>
    <p class="lead muted" style="margin:0 0 8px">Meninggal di usia ${o.age} tahun karena ${esc(o.cause)}.</p>
    <div class="tags">${o.tags.map((t) => `<span class="pill">${t}</span>`).join("") || `<span class="pill gray">Hidup yang sederhana</span>`}</div>
    <div class="card"><dl class="kv">
      <dt>Pendidikan</dt><dd>${o.edu}</dd>
      <dt>Pekerjaan</dt><dd>${esc(o.job)}</dd>
      <dt>Pasangan</dt><dd>${o.spouse ? esc(o.spouse) : "—"}</dd>
      <dt>Anak</dt><dd>${o.kids.length ? esc(o.kids.join(", ")) : "—"}</dd>
      <dt>Warisan</dt><dd>${rupiah(o.worth)}</dd>
      <dt>Julukan</dt><dd>"${esc(Legacy.epithet(S).label)}"</dd>
      ${S.dynasty?.generation > 1 ? `<dt>Generasi</dt><dd>ke-${S.dynasty.generation} keluarga ${esc(S.dynasty.name)}</dd>` : ""}
    </dl></div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
      ${(() => { const h = heirs(S); return h.length ? `<div class="section-title" style="text-align:left">Lanjutkan sebagai anak</div>${h.map((k) => `<button class="btn block" data-heir="${k.id}">👪 ${esc(k.name)} (${k.age} th)</button>`).join("")}` : ""; })()}
      ${store.get(SNAP, []).some((x) => x.name === S.name) ? `<button class="btn ghost block" data-act="mesin">⏳ Mesin waktu: kembali ke tahun sebelumnya</button>` : ""}
      <button class="btn ${heirs(S).length ? "ghost" : ""} block" data-act="new">Mulai hidup baru</button>
      <button class="btn ghost block" data-act="readlife">📖 Baca kisah hidupnya</button>
    </div></section></div>`;
}

// ---------- sheets ----------
let lastSheetKey = null;
function renderModal() {
  const prevSheet = $modal.querySelector(".sheet");
  const prevTop = prevSheet ? prevSheet.scrollTop : 0;
  const key = sheet ? `${sheet.kind}:${sheet.id ?? ""}` : S?.queue?.[0]?.id ?? null;
  renderModalInner();
  const now = $modal.querySelector(".sheet");
  if (now && key === lastSheetKey) now.scrollTop = prevTop;
  lastSheetKey = key;
}
function renderModalInner() {
  if (S && S.alive && S.queue.length) {
    const q = S.queue[0];
    $toast.classList.remove("show"); // never cover a new question with the previous result
    $modal.innerHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true">
      <div class="event-ic">${EVENT_IC[q.id] ?? q.icon ?? "📅"}</div>
      <p class="small muted" style="margin:0 0 4px">Usia ${S.age} · ${currentYear(S)}</p>
      <p class="lead">${esc(q.text)}</p>
      <div class="choices">${q.choices.map((c, i) => `<button class="choice" data-choose="${i}">${esc(c)}</button>`).join("")}</div>
    </div></div>`;
    return;
  }
  if (!sheet) { $modal.innerHTML = ""; return; }
  let inner = "";
  if (sheet.kind === "person") {
    const p = S.people.find((x) => x.id === sheet.id);
    if (!p) { sheet = null; $modal.innerHTML = ""; return; }
    const acts = p.alive ? personActions(S, p) : [];
    inner = `<div class="row" style="padding-top:0"><div class="face ${p.gender}" style="width:54px;height:54px;font-size:18px">${esc(initials(p.name))}</div>
      <div class="grow"><h2 class="serif">${esc(p.name)}</h2><div class="sub">${roleOf(p)} · ${p.alive ? `${p.age} th` : "almarhum"} · ${ETHNIC[p.ethnic]?.label ?? ""}${p.job ? ` · ${esc(p.job)}` : ""}</div>${(() => { const c = callOf(S, p) ?? (["ayah", "ibu"].includes(p.role) ? parentCall(S.ethnic, p.role) : null); return c ? `<div class="sub">Kamu memanggilnya <b>${esc(c)}</b></div>` : ""; })()}</div></div>
      ${p.alive ? `<div class="small muted">Kedekatan ${p.rel}/100</div><div class="meter relbar" style="margin-bottom:8px"><i style="width:${p.rel}%"></i></div>` : ""}
      ${p.alive && ["gebetan", "pacar", "pasangan", "kenalan", "selingkuhan"].includes(p.role) && p.compat != null ? `<div class="small muted" style="margin-bottom:12px">Kecocokan ${p.compat}% · kepercayaan ${p.trust ?? 70}/100${p.rich ? " · 💎 orang berada" : ""}${p.celeb ? " · ⭐ selebritas" : ""}${p.city && p.city !== S.place ? ` · 📍 tinggal di ${esc(p.city)} (LDR)` : ""}${p.open ? " · hubungan terbuka" : ""}</div>` : ""}
      ${p.estranged ? `<div class="small" style="color:var(--bad);margin-bottom:12px">Hubungan sudah diputus.</div>` : ""}
      ${energyDots()}
      <div class="choices" style="margin-top:12px">${acts.map((a) => `<button class="choice" data-interact="${a.id}" data-pid="${p.id}">${esc(a.label)}</button>`).join("") || `<p class="muted">Semoga tenang di sisi-Nya.</p>`}</div>`;
  } else if (sheet.kind === "story") {
    const st = sheet.story;
    const effects = (st.result.match(/[+-]\d+ [A-Z][a-zA-Z ]+?(?=,|$)/g) ?? []).map((e) => e.trim());
    const money = st.result.match(/Rp [\d.,]+ (?:rb|jt|M)/);
    inner = `<div class="story">
      <div class="row" style="padding:0 0 4px"><div class="face ${st.who.gender}" style="width:52px;height:52px;font-size:17px">${esc(initials(st.who.name))}</div>
        <div class="grow"><p class="small muted" style="margin:0">${esc(st.who.label ?? ROLE[st.who.role] ?? "")} · ${esc(st.who.call)}</p><h2 class="serif" style="margin:2px 0 0">${esc(st.title)}</h2></div></div>
      <p class="scene">${esc(st.scene)}</p>
      ${st.moments?.length ? `<ul class="moments">${st.moments.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
      <div class="dialog">${st.lines.map((l) => `<div class="say ${l.who === "kamu" ? "me" : "them"}"><span>${l.who === "kamu" ? "Kamu" : esc(st.who.call)}</span>${esc(l.text)}</div>`).join("")}</div>
      <div class="outcome">${st.delta ? `<span class="chip ${st.delta > 0 ? "up" : "down"}">${st.delta > 0 ? "+" : ""}${st.delta} kedekatan</span>` : ""}${money ? `<span class="chip">${esc(money[0])}</span>` : ""}${effects.map((e) => `<span class="chip ${e.startsWith("+") ? "up" : "down"}">${esc(e)}</span>`).join("")}</div>
      <div class="choices" style="margin-top:14px">${sheet.pid ? `<button class="choice" data-person="${sheet.pid}">Lanjut</button>` : ""}<button class="choice" data-act="close">Tutup</button></div>
    </div>`;
  } else if (sheet.kind === "buyitem") {
    const x = Life.shopList(S).find((i) => i.id === sheet.id);
    const fx = Object.entries(x.once ?? {}).map(([k, v]) => `+${v} ${STAT_LABEL[k]}`).concat(Object.entries(x.yearly ?? {}).map(([k, v]) => `+${v} ${STAT_LABEL[k]}/tahun`));
    const mp = Math.round(x.price * 0.9);
    inner = `<div class="row" style="padding-top:0"><span style="font-size:34px">${x.icon}</span><div class="grow"><h2 class="serif">${esc(x.label)}</h2>
        <div class="sub">${x.promo ? `<s>${rupiah(x.base)}</s> <b>${rupiah(x.price)}</b> · ${x.promo.label}` : rupiah(x.price)}${x.consumable ? " · habis pakai" : x.collect ? " · barang koleksi" : ` · awet ±${x.life} tahun`}</div></div></div>
      <div class="outcome" style="margin:10px 0">${fx.map((e) => `<span class="chip up">${esc(e)}</span>`).join("")}${x.upkeep ? `<span class="chip down">Biaya ${rupiah(x.upkeep)}/th</span>` : ""}</div>
      ${x.note ? `<p class="small muted">${esc(x.note)}</p>` : ""}
      <div class="choices">
        <button class="choice" data-m="buyItem" data-args='${esc(JSON.stringify([x.id, "resmi"]))}' ${S.money >= x.price ? "" : "disabled"}>🏬 Toko resmi · ${rupiah(x.price)}</button>
        <button class="choice" data-m="buyItem" data-args='${esc(JSON.stringify([x.id, "marketplace"]))}' ${S.money >= mp ? "" : "disabled"}>🛒 Marketplace · ${rupiah(mp)} <small class="muted">Risiko barang KW atau penipuan</small></button>
        ${S.age >= 18 ? `<button class="choice" data-m="buyItem" data-args='${esc(JSON.stringify([x.id, "paylater"]))}'>💳 PayLater · cicil ${rupiah(x.price * 1.12)} + bunga</button>` : ""}
        <button class="choice" data-act="close">Batal</button>
      </div>`;
  } else if (sheet.kind === "kampanye") {
    const o = Pol.OFFICE[sheet.id];
    sheet.budget ??= 1; sheet.promises ??= [];
    const cost = o.cost * sheet.budget;
    inner = `<h2 class="serif">Kampanye ${esc(o.label)}</h2><p class="small muted">Lawanmu kandidat petahana dengan basis massa yang kuat. Atur anggaran dan pilih sampai tiga janji kampanye.</p>
      <div class="section-title">Anggaran kampanye</div><div class="pills">${[[0.5, "Hemat"], [1, "Standar"], [2, "Jor-joran"]].map(([v, l]) => `<button class="pillbtn ${sheet.budget === v ? "on" : ""}" data-camp="budget:${v}">${l} · ${rupiah(o.cost * v)}</button>`).join("")}</div>
      <div class="section-title">Janji kampanye (${sheet.promises.length}/3)</div><div class="pills">${Pol.PROMISES.map(([k, l]) => `<button class="pillbtn ${sheet.promises.includes(k) ? "on" : ""}" data-camp="promise:${k}">${l}</button>`).join("")}</div>
      <p class="small muted" style="margin-top:10px">Janji yang tidak ditepati akan menurunkan kepuasan publik selama menjabat.</p>
      <button class="btn block" style="margin-top:12px" data-m="runCampaign" data-args="${esc(JSON.stringify([o.id, sheet.budget, sheet.promises]))}" ${S.money >= cost ? "" : "disabled"}>Daftar ke KPU & mulai kampanye</button>
      ${S.money < cost ? `<div class="sub" style="color:var(--bad);margin-top:6px">Dana belum cukup.</div>` : ""}
      <button class="btn ghost block" style="margin-top:8px" data-act="close">Batal</button>`;
  } else if (sheet.kind === "trip") {
    const d = Life.DESTINATIONS.find((x) => x.id === sheet.id);
    const comps = Life.companions(S);
    sheet.style ??= "standar"; sheet.comp ??= comps[0].id;
    if (!comps.some((c) => c.id === sheet.comp)) sheet.comp = comps[0].id;
    const cost = Life.tripCost(S, d.id, sheet.style, sheet.comp);
    inner = `<div class="row" style="padding-top:0"><span style="font-size:34px">${d.icon}</span><div class="grow"><h2 class="serif">${esc(d.label)}</h2><div class="sub">${esc(d.sights.join(" · "))}</div></div></div>
      <div class="section-title">Gaya liburan</div>
      <div class="pills">${Object.entries(Life.TRIP_STYLES).map(([k, v]) => `<button class="pillbtn ${sheet.style === k ? "on" : ""}" data-tripopt="style:${k}">${v.label}</button>`).join("")}</div>
      <div class="section-title">Pergi dengan</div>
      <div class="pills">${comps.map((c) => `<button class="pillbtn ${sheet.comp === c.id ? "on" : ""}" data-tripopt="comp:${c.id}">${esc(c.label)}</button>`).join("")}</div>
      <div class="card" style="margin-top:14px"><div class="row" style="padding:0"><div class="grow"><div class="sub">Total biaya</div><div class="title">${rupiah(cost)}</div></div>
        <button class="btn" data-m="takeTrip" data-args='${esc(JSON.stringify([d.id, sheet.style, sheet.comp]))}' ${S.money >= cost ? "" : "disabled"}>Berangkat ✈️</button></div>
        ${S.money < cost ? `<div class="sub" style="color:var(--bad);margin-top:6px">Uangmu belum cukup.</div>` : ""}</div>
      <button class="btn ghost block" style="margin-top:12px" data-act="close">Batal</button>`;
  } else if (sheet.kind === "menu") {
    inner = `<h2 class="serif">Menu</h2>
      <div class="choices" style="margin-top:12px">
        <button class="choice" data-act="profil">🪪 Profil & status</button>
        <button class="choice" data-act="silsilah">🌳 Silsilah keluarga</button>
        <button class="choice" data-act="statistik">📊 Statistik hidup</button>
        <button class="choice" data-act="wasiat">📜 Wasiat</button>
        <button class="choice" data-act="tantangan">🎯 Tantangan</button>
        <button class="choice" data-act="pencapaian">🏅 Pencapaian & julukan</button>
        <button class="choice" data-act="mesin">⏳ Mesin waktu</button>
        <button class="choice" data-act="sutradara">🎬 Mode sutradara</button>
        <button class="choice" data-act="graves">🏆 Papan peringkat & riwayat</button>
        <button class="choice" data-act="cloud">💾 Simpanan & akun (slot, cadangan${Cloud.enabled() ? ", cloud" : ""})</button>
        <button class="choice" data-act="restart">🔁 Akhiri & mulai hidup baru</button>
        <button class="choice" data-act="close">Tutup</button>
      </div>
      <p class="small muted" style="margin-top:14px">Permainan tersimpan otomatis di browser ini${Cloud.enabled() && Cloud.opts().auto ? " dan dicadangkan ke cloud" : ""}.</p>`;
  } else if (sheet.kind === "graves") {
    sheet.sort ??= "baru";
    sheet.scope ??= "lokal";
    const global = sheet.scope === "global";
    if (global && sheet.rowsFor !== sheet.sort) loadFame();
    const g = global ? (sheet.rows ?? []) : graves();
    const sorted = global ? g : [...g].sort((a, b) => (sheet.sort === "kaya" ? b.worth - a.worth : sheet.sort === "umur" ? b.age - a.age : 0));
    inner = `<h2 class="serif">Papan peringkat</h2>
      ${Cloud.enabled() ? `<div class="seg" style="margin-top:10px">${[["lokal", "Perangkat ini"], ["global", "🌏 Semua pemain"]].map(([k, l]) => `<button class="${sheet.scope === k ? "on" : ""}" data-scope="${k}">${l}</button>`).join("")}</div>` : ""}
      <div class="pills" style="margin:10px 0">${[["baru", "Terbaru"], ["kaya", "Terkaya"], ["umur", "Terpanjang umur"]].map(([k, l]) => `<button class="pillbtn ${sheet.sort === k ? "on" : ""}" data-sortg="${k}">${l}</button>`).join("")}</div>
      ${sorted.length ? `<div class="card">${sorted.map((o, i) => `<div class="row"><b style="width:22px">${sheet.sort === "baru" ? "" : i + 1}</b><div class="grow"><div class="title">${esc(o.name)} <span class="muted small">${o.years}${o.generation > 1 ? ` · gen ${o.generation}` : ""}</span></div><div class="sub">${o.julukan ? `"${esc(o.julukan.label)}" · ` : ""}${esc(o.job)} · ${rupiah(o.worth)} · ${esc(o.cause)}</div></div></div>`).join("")}</div>` : `<p class="muted">${global ? (sheet.err ? `Papan global tidak bisa dimuat: ${esc(sheet.err)}` : sheet.rowsFor === sheet.sort ? "Belum ada." : "Memuat…") : "Belum ada."}</p>`}
      ${global ? `<p class="small muted">Setiap kehidupan yang berakhir tercatat di sini${Cloud.opts().fame ? "" : " (pencatatan dari perangkat ini sedang mati)"}.</p>` : ""}
      <button class="btn ghost block" style="margin-top:14px" data-act="close">Tutup</button>`;
  } else if (sheet.kind === "impian") {
    const mine = Object.fromEntries((S.dreams ?? []).map((x) => [x.id, x]));
    const open = (S.dreams ?? []).filter((x) => !x.done).length;
    inner = `<h2 class="serif">Impian hidup</h2><p class="small muted">Pilih sampai ${Nus.MAX_DREAMS} impian yang sedang dikejar (${open}/${Nus.MAX_DREAMS}). Mencapainya memberi kebahagiaan besar dan tercatat di riwayat hidupmu.</p>
      <div class="choices">${Nus.DREAMS.map((d) => { const m = mine[d.id]; return `<button class="choice ${m ? "on" : ""}" data-m="setDream" data-args='${esc(JSON.stringify([d.id]))}' ${m?.done || (!m && open >= Nus.MAX_DREAMS) ? "disabled" : ""}>${m?.done ? "✅" : m ? "🎯" : d.icon} ${esc(d.label)}${m?.done ? ` · tercapai usia ${m.at}` : m ? " · sedang dikejar (ketuk untuk melepas)" : ""}</button>`; }).join("")}</div>
      <button class="btn ghost block" style="margin-top:14px" data-act="close">Selesai</button>`;
  } else if (sheet.kind === "cloud") {
    const o = Cloud.opts();
    const when = Cloud.status.last ? new Date(Cloud.status.last).toLocaleString("id-ID") : null;
    const sl = slots();
    const slotHtml = sl.saves.map((raw, i) => {
      const active = i === sl.active;
      const x = active ? S : raw ? (() => { try { return JSON.parse(raw); } catch { return null; } })() : null;
      const label = x ? `${esc(x.name)} · ${x.age} th${x.alive === false ? " · sudah meninggal" : ""}` : "Kosong";
      return `<div class="row slotrow"><span style="font-size:22px">${active ? "▶️" : x ? "💾" : "➕"}</span><div class="grow"><div class="title">Slot ${i + 1}${active ? " · sedang dimainkan" : ""}</div><div class="sub">${label}</div></div>
        ${active ? "" : `<button class="btn ${x ? "" : "ghost"}" data-slot="${i}">${x ? "Main" : "Hidup baru"}</button>${x ? `<button class="btn ghost" data-slotdel="${i}" aria-label="Hapus slot ${i + 1}">🗑️</button>` : ""}`}</div>`;
    }).join("");
    const cloudHtml = Cloud.enabled() ? `<div class="section-title">☁️ Simpan cloud</div>
      <p class="small muted">Semua slot, riwayat, dan pencapaian dicadangkan dengan kode rahasia ini. Catat kodenya untuk melanjutkan di perangkat lain. Siapa pun yang tahu kode ini bisa membuka simpananmu.</p>
      <div class="card" style="margin:10px 0"><div class="sub">Kode cloud kamu</div><div class="title" style="font-family:ui-monospace,monospace;letter-spacing:.5px;word-break:break-all">${esc(Cloud.code())}</div>
        <div class="row" style="padding:8px 0 0"><button class="btn ghost" data-act="cloud-copy">Salin kode</button><button class="btn" data-act="cloud-up" ${Cloud.status.busy ? "disabled" : ""}>${Cloud.status.busy ? "Menyimpan…" : "Simpan sekarang"}</button></div>
        <div class="sub" style="margin-top:6px">${Cloud.status.error ? `<span style="color:var(--bad)">Gagal: ${esc(Cloud.status.error)}</span>` : when ? `Terakhir tersimpan ${esc(when)}` : "Belum disimpan dari sesi ini."}</div></div>
      <div class="choices">
        <button class="choice ${o.auto ? "on" : ""}" data-cloudopt="auto">${o.auto ? "✅" : "⬜"} Cadangkan otomatis setiap kali permainan tersimpan</button>
        <button class="choice ${o.fame ? "on" : ""}" data-cloudopt="fame">${o.fame ? "✅" : "⬜"} Catat kehidupan yang berakhir di papan peringkat global (nama tokoh, umur, pekerjaan, harta)</button>
      </div>
      <div class="section-title">Pulihkan dari kode cloud</div>
      <p class="small muted">Menimpa semua simpanan di perangkat ini dengan simpanan dari kode tersebut.</p>
      <input class="name-input" id="cloud-code" placeholder="HYR-XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" style="width:100%">
      <button class="btn block" style="margin-top:8px" data-act="cloud-restore">Pulihkan</button>` : "";
    inner = `<h2 class="serif">Simpanan & akun</h2>
      <div class="section-title">Slot kehidupan</div>
      <p class="small muted">Mainkan sampai ${SLOT_COUNT} kehidupan berbeda secara bergantian. Pindah slot menyimpan hidup yang sedang dimainkan.</p>
      <div class="card">${slotHtml}</div>
      <div class="section-title">File cadangan</div>
      <p class="small muted">Unduh semua simpanan (slot, riwayat, pencapaian) sebagai file, atau buka file cadangan untuk memulihkannya. Membuka file menimpa simpanan di perangkat ini.</p>
      <div class="row" style="padding:0"><button class="btn ghost grow" data-act="export">⬇️ Unduh cadangan</button><button class="btn ghost grow" data-act="import">⬆️ Buka file cadangan</button></div>
      <input type="file" id="import-file" accept="application/json,.json" hidden>
      ${cloudHtml}
      <button class="btn ghost block" style="margin-top:14px" data-act="${S ? "cloud-back" : "close"}">${S ? "← Menu" : "Tutup"}</button>`;
  } else if (sheet.kind === "profil") {
    const b = (l, v, max = 100) => `<div class="stat"><label><span>${l}</span><span>${v}</span></label><div class="meter"><i style="width:${(v / max) * 100}%"></i></div></div>`;
    inner = `<h2 class="serif">${esc(S.name)}</h2>
      <p class="small muted">${S.gender === "L" ? "Laki-laki" : "Perempuan"} · lahir ${S.birthDate ?? S.birthYear} (${S.weton.name}) · ${S.age} th · ${esc(S.place)}, ${S.country ?? "Indonesia"} · ${ETHNIC[S.ethnic].label}</p>
      <div class="section-title">Atribut</div>
      <div class="stats" style="grid-template-columns:repeat(2,1fr)">${STAT_KEYS.map((k) => b(STAT_LABEL[k], S.stats[k])).join("")}${Legacy.traitLines(S).map(([, l, v]) => b(l, v)).join("")}</div>
      <div class="section-title">Status</div>
      <div class="card"><dl class="kv small">${Legacy.statusLines(S).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "silsilah") {
    const t = Legacy.familyTree(S);
    const chip = (p) => `<span class="pill ${p.gender === "P" ? "" : "gray"}">${esc(p.name)}${p.age != null ? ` · ${p.age}` : ""}</span>`;
    const lvl = (title, list) => (list.length ? `<div class="tree-row"><div class="small muted">${title}</div><div class="tags" style="justify-content:flex-start;margin:4px 0 10px">${list.map(chip).join("")}</div></div>` : "");
    inner = `<h2 class="serif">Silsilah keluarga ${esc(S.dynasty?.name ?? "")}</h2>
      ${t.ancestors.length ? `<div class="card" style="margin:10px 0"><div class="small muted">Leluhur (generasi sebelumnya)</div>${t.ancestors.map((a, i) => `<div class="row" style="padding:6px 0"><b>${i + 1}</b><div class="grow"><div class="title">${esc(a.name)} <span class="muted small">${a.years}</span></div><div class="sub">"${esc(a.julukan)}" · ${esc(a.job)} · ${rupiah(a.worth)}</div></div></div>`).join("")}</div>` : ""}
      ${lvl("Kakek & nenek", t.grand)}${lvl("Orang tua", t.parents)}${lvl("Paman & bibi", t.uncles)}
      <div class="tree-row"><div class="small muted">Kamu (generasi ke-${S.dynasty?.generation ?? 1})</div><div class="tags" style="justify-content:flex-start;margin:4px 0 10px"><span class="pill">⭐ ${esc(S.name)} · ${S.age}</span>${t.spouse.map(chip).join("")}</div></div>
      ${lvl("Saudara kandung", t.siblings)}${lvl("Sepupu", t.cousins)}${lvl("Anak", t.kids)}${lvl("Cucu", t.grandkids)}
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "statistik") {
    inner = `<h2 class="serif">Statistik hidup</h2><div class="card" style="margin-top:10px"><dl class="kv small">${Legacy.lifeStatLines(S).map(([k, v]) => `<dt>${k}</dt><dd>${typeof v === "number" ? v.toLocaleString("id-ID") : esc(v)}</dd>`).join("")}</dl></div>
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "wasiat") {
    const kids = heirs(S);
    const shares = Legacy.estateShares(S);
    inner = `<h2 class="serif">Wasiat</h2><p class="small"><b>Wasiat saat ini:</b> ${esc((Legacy.WILL_OPTIONS.find(([k]) => k === (S.will?.type ?? "rata")) ?? [])[1] ?? "")}${S.will ? "" : " (bawaan)"}</p><p class="small muted">Menentukan pembagian harta saat kamu meninggal. Ahli waris utama menerima usaha, properti, kendaraan, dan koleksi. Kamu bisa melanjutkan hidup sebagai salah satu anakmu.</p>
      <div class="choices">${Legacy.WILL_OPTIONS.map(([k, l]) => `<button class="choice ${S.will?.type === k ? "on" : ""}" data-will="${k}" data-heirid="${S.will?.heir ?? ""}">${S.will?.type === k ? "✅ " : ""}${l}</button>`).join("")}</div>
      ${kids.length ? `<div class="section-title">Ahli waris utama (usaha & properti)</div><div class="pills">${kids.map((k) => `<button class="pillbtn ${(S.will?.heir ?? kids.sort((a, b) => b.age - a.age)[0].id) === k.id ? "on" : ""}" data-will="${S.will?.type ?? "rata"}" data-heirid="${k.id}">${esc(k.name.split(" ")[0])}</button>`).join("")}</div>` : `<p class="small muted">Kamu belum punya anak.</p>`}
      ${shares.length ? `<div class="section-title">Perkiraan pembagian saat ini</div><div class="card"><dl class="kv small">${shares.map((x) => `<dt>${esc(x.name)}</dt><dd>${rupiah(x.share)}</dd>`).join("")}</dl></div>` : ""}
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "tantangan") {
    const done = store.get(CHAL, {});
    const w = Legacy.weeklyChallenge();
    const cur = S?.challenge && Legacy.CHALLENGES.find((c) => c.id === S.challenge.id);
    inner = `<h2 class="serif">Tantangan</h2>
      ${cur ? `<div class="card" style="margin:10px 0"><b>${S.challenge.done ? "✅" : "🎯"} ${esc(cur.label)}</b><div class="sub">${esc(cur.desc)}</div>${cur.goals.map(([g], i) => `<div class="sub">${S.challenge.met?.[i] ? "✔️" : "⬜"} ${esc(g)}</div>`).join("")}</div>` : `<p class="small muted">Hidup ini tidak sedang menjalani tantangan. Pilih tantangan saat memulai hidup baru.</p>`}
      <div class="section-title">Tantangan minggu ini</div><div class="card"><b>⭐ ${esc(w.label)}</b><div class="sub">${esc(w.desc)}</div></div>
      <div class="section-title">Arsip tantangan</div>
      <div class="card">${Legacy.CHALLENGES.map((c) => `<div class="row" style="padding:6px 0"><div class="grow"><div class="title">${done[c.id] ? "🏆" : "🔒"} ${esc(c.label)}</div><div class="sub">${esc(c.desc)}${done[c.id] ? ` · selesai ${done[c.id]}×` : ""}</div></div></div>`).join("")}</div>
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "pencapaian") {
    const have = store.get(ACHV, {});
    const col = store.get(JULUKAN, {});
    const cats = [...new Set(Legacy.ACHIEVEMENTS.map((a) => a.cat))];
    inner = `<h2 class="serif">Pencapaian</h2><p class="small muted">${Object.keys(have).length}/${Legacy.ACHIEVEMENTS.length} terbuka, dikumpulkan dari semua kehidupan.</p>
      ${cats.map((c) => `<div class="section-title">${c}</div><div class="card">${Legacy.ACHIEVEMENTS.filter((a) => a.cat === c).map((a) => `<div class="row" style="padding:6px 0"><span style="font-size:20px">${have[a.id] ? "🏅" : "🔒"}</span><div class="grow"><div class="title">${have[a.id] || !a.hidden ? esc(a.label) : "???"}</div><div class="sub">${have[a.id] || !a.hidden ? esc(a.desc) : "Pencapaian tersembunyi"}${have[a.id] ? ` · oleh ${esc(have[a.id].by)}` : ""}</div></div></div>`).join("")}</div>`).join("")}
      <div class="section-title">Koleksi julukan</div>
      <div class="card">${Legacy.EPITHET_LIST.map((e) => `<div class="row" style="padding:6px 0"><span style="font-size:20px">${col[e.id] ? "🎗️" : "🔒"}</span><div class="grow"><div class="title">${col[e.id] ? esc(e.label) : "???"}</div><div class="sub">${esc(e.desc)}${col[e.id] ? ` · ${col[e.id]}×` : ""}</div></div></div>`).join("")}</div>
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "mesin") {
    const snaps = store.get(SNAP, []).filter((x) => x.name === S.name);
    inner = `<h2 class="serif">Mesin waktu</h2><p class="small muted">Kembali ke awal tahun sebelumnya dan ambil keputusan berbeda. Tersimpan sampai 6 tahun terakhir.</p>
      <div class="choices">${snaps.map((x, i) => `<button class="choice" data-rewind="${store.get(SNAP, []).indexOf(x)}">⏳ Kembali ke usia ${x.age}</button>`).reverse().join("") || `<p class="muted">Belum ada tahun yang tersimpan.</p>`}</div>
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "sutradara") {
    const keys = [...STAT_KEYS.map((k) => [k, STAT_LABEL[k], S.stats[k]]), ...Legacy.traitLines(S)];
    inner = `<h2 class="serif">Mode sutradara</h2><p class="small muted">Atur atribut karaktermu sesukamu. Kehidupan yang diubah di sini tidak bisa membuka pencapaian.</p>
      <div class="card">${keys.map(([k, l, v]) => `<div class="row" style="padding:6px 0"><div class="grow"><div class="sub">${l}</div><input type="range" min="0" max="100" value="${v}" id="god-${k}" style="width:100%"></div><button class="btn ghost" data-god="${k}:set">Pakai</button></div>`).join("")}</div>
      ${S.flags.sutradara ? `<p class="small" style="color:var(--bad)">Hidup ini sudah diubah lewat mode sutradara.</p>` : ""}
      <button class="btn ghost block" style="margin-top:14px" data-tab="menu">← Menu</button>`;
  } else if (sheet.kind === "confirm-restart") {
    inner = `<h2 class="serif">Akhiri hidup ini?</h2><p class="lead">Kehidupan ${esc(S.name)} akan dicatat di riwayat dan kamu memulai hidup baru.</p>
      <div class="choices"><button class="choice" data-act="restart-yes">Ya, mulai baru</button><button class="choice" data-act="close">Batal</button></div>`;
  }
  $modal.innerHTML = `<div class="overlay" data-act="close-overlay"><div class="sheet" role="dialog" aria-modal="true">${inner}</div></div>`;
}

function loadFame() {
  const want = sheet.sort;
  sheet.rowsFor = want;
  Cloud.topFame(want === "baru" ? "baru" : want).then((rows) => {
    if (sheet?.kind !== "graves" || sheet.sort !== want) return;
    sheet.rows = rows.map((r) => ({ ...r, worth: Number(r.worth), julukan: r.julukan ? { label: r.julukan } : null }));
    sheet.err = null; renderModal();
  }, (e) => { if (sheet?.kind === "graves") { sheet.err = e.message; renderModal(); } });
}

// Where the player was looking: kept across re-renders so a tap never throws them back to the top.
// "keep" (default), "top" after switching tab/sub-tab, "bottom" after a new year in the diary.
let scrollMode = "keep";
const segMemory = {};
function render() {
  const before = document.getElementById("content");
  const top = before ? before.scrollTop : 0;
  document.querySelectorAll(".seg-tabs[data-key]").forEach((el) => { segMemory[el.dataset.key] = el.scrollLeft; });
  const openFolds = new Set([...document.querySelectorAll("#content details.fold[open] > summary")].map((x) => x.textContent.trim()));
  const closedFolds = new Set([...document.querySelectorAll("#content details.fold:not([open]) > summary")].map((x) => x.textContent.trim()));
  if (!S || (!S.alive && !S.readingDead)) {
    if (S && !S.alive) renderDeath();
    else renderStart();
  } else renderGame();
  renderModal();
  // restore folds the player opened or closed
  if (scrollMode === "keep") document.querySelectorAll("#content details.fold > summary").forEach((x) => { const t = x.textContent.trim(); if (openFolds.has(t)) x.parentElement.open = true; else if (closedFolds.has(t)) x.parentElement.open = false; });
  // sub-tab strips keep their horizontal position, and the active one is always in view
  document.querySelectorAll(".seg-tabs[data-key]").forEach((el) => {
    if (segMemory[el.dataset.key] != null) el.scrollLeft = segMemory[el.dataset.key];
    const on = el.querySelector("button.on");
    if (on) {
      const l = on.offsetLeft - el.offsetLeft, r = l + on.offsetWidth;
      if (l < el.scrollLeft + 8 || r > el.scrollLeft + el.clientWidth - 8) el.scrollLeft = Math.max(0, l - (el.clientWidth - on.offsetWidth) / 2);
    }
  });
  // the content area always leaves room for the dock, whatever its height
  const dock = document.querySelector(".dock");
  if (dock) document.documentElement.style.setProperty("--dock-h", `${dock.offsetHeight}px`);
  const c = document.getElementById("content");
  if (c) {
    if (scrollMode === "bottom" || (scrollMode === "top" && tab === "hidup")) c.scrollTop = c.scrollHeight;
    else if (scrollMode === "top") c.scrollTop = 0;
    else c.scrollTop = top;
  }
  scrollMode = "keep";
}

// ---------- events ----------
function afterChange(msg) {
  if (S?.alive) { const d = Nus.checkDreams(S); if (d.length) msg = `${d.join(" ")}${msg ? ` ${msg}` : ""}`; }
  save();
  const got = unlockAchievements();
  if (got.length) msg = `🏅 Pencapaian baru: ${got.map((a) => a.label).join(", ")}${msg ? `. ${msg}` : ""}`;
  if (msg) toast(msg);
  if (S && !S.alive && !S.buried) { S.buried = true; bury(obituary(S)); save(); }
  render();
}

document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-act],[data-tab],[data-do],[data-choose],[data-person],[data-interact],[data-apply],[data-work],[data-buy],[data-sell],[data-gender],[data-heir],[data-rewind],[data-will],[data-god],[data-sortg],[data-scope],[data-cloudopt],[data-slot],[data-slotdel],[data-rename],[data-campaign],[data-camp],[data-goto],[data-gig],[data-adopt],[data-borrow],[data-repay],[data-m],[data-sub],[data-crime],[data-shop],[data-trip],[data-tripopt]");
  if (!t) return;
  const d = t.dataset;
  if (d.gender !== undefined) { startForm.gender = d.gender; renderStart(); return; }
  if (d.goto) { const [t2, s2] = d.goto.split(":"); tab = t2; if (s2) sub[{ tim: "tim", harta: "harta", kerja: "kerja", kegiatan: "aktivitas" }[t2]] = s2; sheet = null; scrollMode = "top"; render(); return; }
  if (d.campaign) { sheet = { kind: "kampanye", id: d.campaign }; renderModal(); return; }
  if (d.camp) { const [k, v] = d.camp.split(":"); if (k === "budget") sheet.budget = Number(v); else { sheet.promises = sheet.promises.includes(v) ? sheet.promises.filter((x) => x !== v) : [...sheet.promises, v].slice(-3); } renderModal(); return; }
  if (d.rename) { const r = manage(S, "renameBusiness", d.rename, document.getElementById(`rename-${d.rename}`)?.value ?? ""); afterChange(r.msg); return; }
  if (d.sortg) { sheet.sort = d.sortg; renderModal(); return; }
  if (d.scope) { sheet.scope = d.scope; sheet.rowsFor = null; sheet.rows = null; sheet.err = null; renderModal(); return; }
  if (d.slot !== undefined) { switchSlot(Number(d.slot)); sheet = null; tab = "hidup"; scrollMode = "top"; renderModal(); render(); toast(S ? `▶️ Slot ${Number(d.slot) + 1}: ${S.name}` : `Slot ${Number(d.slot) + 1} kosong. Mulai hidup baru!`); return; }
  if (d.slotdel !== undefined) { if (sheet.confirmDel === d.slotdel) { deleteSlot(Number(d.slotdel)); sheet.confirmDel = null; toast("Slot dikosongkan."); } else { sheet.confirmDel = d.slotdel; toast("Ketuk 🗑️ sekali lagi untuk menghapus slot ini."); } renderModal(); return; }
  if (d.cloudopt) { Cloud.setOpt(d.cloudopt, !Cloud.opts()[d.cloudopt]); renderModal(); return; }
  if (d.heir) { const n = continueAs(S, d.heir); if (n) { S = n; store.set(SNAP, []); tab = "hidup"; sheet = null; scrollMode = "top"; afterChange(""); } return; }
  if (d.rewind !== undefined) { const snap = store.get(SNAP, [])[Number(d.rewind)]; if (snap) { S = JSON.parse(snap.data); S.flags.mesinWaktu = (S.flags.mesinWaktu ?? 0) + 1; store.set(SNAP, store.get(SNAP, []).slice(0, Number(d.rewind))); sheet = null; tab = "hidup"; scrollMode = "top"; afterChange(`⏳ Kembali ke usia ${S.age}.`); } return; }
  if (d.will) { const r = manage(S, "setWill", d.will, d.heirid || null); afterChange(r.msg); return; }
  if (d.god) { const [k, v] = d.god.split(":"); const val = Number(document.getElementById(`god-${k}`).value); if (S.stats[k] !== undefined) S.stats[k] = val; else S.traits[k] = val; S.flags.sutradara = true; void v; save(); renderModal(); return; }
  if (d.tab) {
    if (d.tab === "menu") { sheet = { kind: "menu" }; renderModal(); return; }
    if (tab !== d.tab) scrollMode = "top"; tab = d.tab; render(); return;
  }
  if (d.choose !== undefined) { const out = choose(S, Number(d.choose)); afterChange(out); return; }
  if (d.do) { const r = doAction(S, d.do); afterChange(r.msg); return; }
  if (d.person) { sheet = { kind: "person", id: d.person }; renderModal(); return; }
  if (d.interact) {
    const r = interact(S, d.pid, d.interact);
    save();
    if (r.story) sheet = { kind: "story", story: r.story, pid: d.pid };
    else toast(r.msg);
    if (S && !S.alive && !S.buried) { S.buried = true; bury(obituary(S)); save(); }
    render();
    return;
  }
  if (d.apply) { const r = applyJob(S, d.apply); afterChange(r.msg); return; }
  if (d.work) { const r = work(S, d.work); afterChange(r.msg); return; }
  if (d.buy) { const r = buy(S, d.buy); afterChange(r.msg); return; }
  if (d.sell) { const r = sell(S, d.sell); afterChange(r.msg); return; }
  if (d.gig) { const r = gig(S, d.gig); afterChange(r.msg); return; }
  if (d.adopt) { const r = adopt(S, d.adopt); afterChange(r.msg); return; }
  if (d.sub) { const [k, v] = d.sub.split(":"); if (sub[k] !== v && k !== "bet") scrollMode = "top"; sub[k] = v; render(); return; }
  if (d.m) {
    const r = manage(S, d.m, ...JSON.parse(d.args || "[]"));
    if (r.story) { save(); sheet = { kind: "story", story: r.story }; render(); return; }
    if (sheet && ["buyitem", "trip", "kampanye"].includes(sheet.kind) && r.ok) sheet = null;
    afterChange(r.msg);
    return;
  }
  if (d.shop) { sheet = { kind: "buyitem", id: d.shop }; renderModal(); return; }
  if (d.trip) { sheet = { kind: "trip", id: d.trip }; renderModal(); return; }
  if (d.tripopt) { const [k, v] = d.tripopt.split(":"); sheet[k] = v; renderModal(); return; }
  if (d.crime) { const r = crime(S, d.crime); afterChange(r.msg); return; }
  if (d.borrow) { const r = borrow(S, d.borrow, Number(d.amount)); afterChange(r.msg); return; }
  if (d.repay) { const r = repay(S, d.repay, d.amt === "all" ? "all" : Number(d.amt)); afterChange(r.msg); return; }
  switch (d.act) {
    case "ageup": {
      if (!S.alive || S.queue.length) return;
      snapshot();
      ageUp(S);
      tab = "hidup";
      scrollMode = "bottom";
      afterChange("");
      return;
    }
    case "toggle-stats": store.set("hyrup.dock.v1", dockCompact() ? "full" : "compact"); render(); return;
    case "continue": scrollMode = "top"; render(); return;
    case "new": S = null; save(); scrollMode = "top"; render(); return;
    case "readlife": S.readingDead = true; tab = "hidup"; scrollMode = "top"; render(); return;
    case "graves": sheet = { kind: "graves" }; renderModal(); return;
    case "cloud": sheet = { kind: "cloud" }; renderModal(); return;
    case "impian": sheet = { kind: "impian" }; renderModal(); return;
    case "export": exportAll(); toast("⬇️ File cadangan diunduh."); return;
    case "import": document.getElementById("import-file")?.click(); return;
    case "cloud-back": sheet = { kind: "menu" }; renderModal(); return;
    case "cloud-copy": navigator.clipboard?.writeText(Cloud.code()).then(() => toast("Kode disalin."), () => toast(Cloud.code())); return;
    case "cloud-up": save(); renderModal(); Cloud.upload().then(() => toast("☁️ Tersimpan di cloud."), (e) => toast(`Gagal menyimpan: ${e.message}`)).finally(() => sheet?.kind === "cloud" && renderModal()); return;
    case "cloud-restore": {
      const c = document.getElementById("cloud-code")?.value ?? "";
      Cloud.restore(c).then((ok) => {
        if (!ok) { toast("Kode itu tidak punya simpanan."); return; }
        S = load(); if (S) migrate(S);
        sheet = null; tab = "hidup"; scrollMode = "top"; renderModal(); render(); toast("☁️ Simpanan dipulihkan.");
      }, (e) => toast(`Gagal: ${e.message}`));
      return;
    }
    case "profil": case "silsilah": case "statistik": case "wasiat": case "tantangan": case "pencapaian": case "mesin": case "sutradara": sheet = { kind: d.act }; renderModal(); return;
    case "restart": sheet = { kind: "confirm-restart" }; renderModal(); return;
    case "restart-yes": {
      if (S.alive) { S.alive = false; S.cause = "mengakhiri cerita lebih awal"; bury(obituary(S)); }
      S = null; sheet = null; save(); render(); return;
    }
    case "close": sheet = null; renderModal(); return;
    case "close-overlay": if (ev.target === t) { sheet = null; renderModal(); } return;
  }
});

document.addEventListener("change", (ev) => {
  if (ev.target.id === "import-file" && ev.target.files?.[0]) {
    ev.target.files[0].text().then((t) => { importAll(t); sheet = null; tab = "hidup"; scrollMode = "top"; renderModal(); render(); toast("⬆️ Cadangan dipulihkan."); Cloud.scheduleUpload(); }).catch((e) => toast(`Gagal membuka file: ${e.message}`));
    return;
  }
  if (ev.target.id === "f-eth") { startForm.ethnic = ev.target.value; startForm.place = ""; renderStart(); }
  if (ev.target.id === "f-place") startForm.place = ev.target.value;
  if (ev.target.id === "f-chal") startForm.challenge = ev.target.value;
});
document.addEventListener("toggle", (ev) => { if (ev.target.classList?.contains("ringkasan")) store.set("hyrup.ringkasan.v1", ev.target.open); }, true);
document.addEventListener("input", (ev) => { if (ev.target.id === "f-name") startForm.name = ev.target.value; });
document.addEventListener("submit", (ev) => {
  if (ev.target.id !== "start") return;
  ev.preventDefault();
  const opts = {};
  if (startForm.name.trim()) opts.name = startForm.name.trim().slice(0, 40);
  if (startForm.gender) opts.gender = startForm.gender;
  if (startForm.ethnic) opts.ethnic = startForm.ethnic;
  if (startForm.place) opts.place = startForm.place;
  if (startForm.challenge) opts.challenge = startForm.challenge;
  store.set(SNAP, []);
  S = newLife(opts);
  tab = "hidup";
  scrollMode = "top";
  sheet = null;
  afterChange("");
});

// When reading a finished life, the dock becomes a "back to obituary" bar
document.addEventListener("click", (ev) => {
  if (ev.target.closest("[data-act='back-obit']")) { delete S.readingDead; render(); }
});

render();
