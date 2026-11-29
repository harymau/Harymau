// UI layer: renders the state with plain DOM + event delegation, saves to localStorage.
import { rupiah } from "./util.js";
import { ETHNIC, EDU_LABEL, MAJORS, SCHOOL } from "./data.js";
import { STAT_KEYS, STAT_LABEL, lifeStage, netWorth, currentYear } from "./core.js";
import {
  ENERGY, newLife, ageUp, choose, availableActions, doAction, personActions, interact,
  jobBoard, applyJob, WORK_ACTIONS, work, shop, buy, sell, obituary, loanOptions, borrow, repay, totalDebt,
  CATEGORIES, gigBoard, gig, adopt, PETS, SKILLS, formatFollowers, migrate,
} from "./engine.js";

const SAVE = "urip.save.v1";
const GRAVE = "urip.makam.v1";
const $app = document.getElementById("app");
const $modal = document.getElementById("modal-root");
const $toast = document.getElementById("toast");

let S = load();
if (S) migrate(S);
let tab = "hidup";
let sheet = null; // { kind: "person", id } | { kind: "menu" } | { kind: "graves" }
let startForm = { name: "", gender: "", ethnic: "", place: "" };

// ---------- storage ----------
function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.v === 1 ? s : null; } catch { return null; }
}
function save() {
  try { S ? localStorage.setItem(SAVE, JSON.stringify(S)) : localStorage.removeItem(SAVE); } catch { /* private mode: play without saving */ }
}
function graves() {
  try { return JSON.parse(localStorage.getItem(GRAVE)) ?? []; } catch { return []; }
}
function bury(o) {
  try { localStorage.setItem(GRAVE, JSON.stringify([o, ...graves()].slice(0, 30))); } catch { /* ignore */ }
}

// ---------- helpers ----------
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const initials = (n) => {
  const w = n.split(" ").filter(Boolean);
  const core = w.length > 2 ? w.filter((x) => !["I", "Ni", "Muhammad", "Siti", "Andi"].includes(x)) : w; // skip prefixes like "I Wayan"
  return (core.length ? core : w).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
};
let toastTimer;
function toast(msg) {
  $toast.textContent = msg;
  $toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove("show"), 3600);
}
const ROLE = { ayah: "Ayah", ibu: "Ibu", saudara: "Saudara", teman: "Teman", gebetan: "Gebetan", kenalan: "Kenalan", pacar: "Pacar", pasangan: "Pasangan", anak: "Anak", mantan: "Mantan", atasan: "Atasan", rekan: "Rekan kerja", peliharaan: "Peliharaan" };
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
      <h1 class="serif">Urip<span>.</span></h1>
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
      <button class="btn block" type="submit">Mulai hidup</button>
      ${g.length ? `<button class="btn ghost block" type="button" data-act="graves">🪦 Riwayat ${g.length} kehidupan sebelumnya</button>` : ""}
    </form>
    <footer class="credit">Semua tokoh dan kejadian fiktif. Weton & adat ditampilkan sebagai tradisi budaya, bukan kepastian.</footer></div>`;
}

// ---------- game screen ----------
function header() {
  const w = netWorth(S);
  return `<header class="top"><div class="kawung"></div>
    <div class="who">
      <div class="avatar">${esc(initials(S.name))}</div>
      <div style="min-width:0">
        <p style="margin:0 0 1px">${S.alive ? "Halo," : "Mengenang"}</p>
        <h1 class="serif">${esc(S.name)}</h1>
        <p>${S.age} th · ${lifeStage(S.age)} · ${S.weton.name} · ${ETHNIC[S.ethnic].label} · ${esc(S.place)} · ${currentYear(S)}</p>
      </div>
      <div class="purse"><b class="${S.money < 0 ? "neg" : ""}">${rupiah(S.money)}</b><span>uang tunai</span>${S.assets.length ? `<span>aset ${rupiah(w - S.money)}</span>` : ""}</div>
    </div></header>`;
}

function tabHidup() {
  const entries = S.log.slice(-60);
  return entries.map((y) => `
    <div class="year"><div class="age">${y.age}<small>${y.year}</small></div>
      <div class="lines">${y.lines.map((l) => `<div class="line ${l.tone}">${esc(l.text)}</div>`).join("")}</div>
    </div>`).join("") || `<p class="muted">Belum ada catatan.</p>`;
}

function energyDots() {
  return `<div class="energy glass">Waktu luang tahun ini <span class="dots">${Array.from({ length: ENERGY }, (_, i) => `<i class="dot ${i < S.energy ? "on" : ""}"></i>`).join("")}</span></div>`;
}

function tabKegiatan() {
  const acts = availableActions(S);
  return `${energyDots()}
    ${S.sick ? `<div class="card" style="margin-top:12px;border-color:var(--rose)"><b>🤒 Sedang sakit: ${esc(S.sick.name)}</b><div class="small muted">Berobat sebelum makin parah.</div></div>` : ""}
    ${CATEGORIES.map(([cat, title]) => {
      const list = acts.filter((a) => a.cat === cat);
      if (!list.length) return "";
      const extra = cat === "medsos" ? `<div class="card" style="margin-bottom:10px"><div class="row" style="padding:0"><span style="font-size:24px">📱</span><div class="grow"><div class="title">${formatFollowers(S.social.followers)} pengikut</div><div class="sub">${S.social.followers >= 10000 ? "Sudah bisa terima endorse" : S.social.followers >= 500 ? "Sudah bisa live streaming · endorse mulai 10 rb pengikut" : "Live mulai 500 pengikut · endorse mulai 10 rb"}. Rutin posting agar tidak turun.</div></div></div></div>` : "";
      return `<div class="section-title">${title}</div>${extra}<div class="grid">${list.map((a) => `<button class="tile" data-do="${a.id}" ${S.energy <= 0 || (a.cost && S.money < a.cost) ? "disabled" : ""}>
        <span class="ic">${a.icon}</span><b>${a.label}</b><span>${a.cost ? rupiah(a.cost) : "Gratis"}</span></button>`).join("")}</div>`;
    }).join("")}
    ${S.age < 5 ? `<p class="muted small" style="margin-top:14px">Masih balita — tekan <b>Satu Tahun</b> untuk tumbuh besar.</p>` : ""}`;
}

function tabKerja() {
  const cur = S.edu.current;
  const eduCard = cur
    ? `<div class="card"><div class="row"><span style="font-size:26px">🏫</span><div class="grow"><div class="title">${cur.stage === "kuliah" ? `Kuliah ${MAJORS.find((m) => m.id === cur.major).label} (${cur.campus})` : cur.stage === "s2" ? `Kuliah S2 (${cur.campus})` : `Sekolah ${SCHOOL[cur.stage].label}`}</div><div class="sub">${cur.yearsLeft} tahun lagi · Pendidikan terakhir: ${EDU_LABEL[S.edu.level]}</div></div></div></div>`
    : `<div class="card"><div class="row"><span style="font-size:26px">🎓</span><div class="grow"><div class="title">${EDU_LABEL[S.edu.level]}</div><div class="sub">${S.edu.major ? `Jurusan ${MAJORS.find((m) => m.id === S.edu.major).label}` : S.age < 7 ? "Mulai SD di usia 7" : "Tidak sedang sekolah"}</div></div></div></div>`;
  const job = S.job
    ? `<div class="card"><div class="row"><span style="font-size:26px">💼</span><div class="grow"><div class="title">${esc(S.job.title)}</div><div class="sub">${rupiah(S.job.salary)}/bulan · ${S.job.years} tahun</div><div class="meter"><i style="width:${S.job.perf}%"></i></div><div class="sub">Kinerja ${Math.round(S.job.perf)}/100</div></div></div>
        <div class="grid" style="margin-top:8px">${WORK_ACTIONS.map((w) => `<button class="tile" style="min-height:58px" data-work="${w.id}" ${w.id !== "resign" && S.energy <= 0 ? "disabled" : ""}><span class="ic">${w.icon}</span><b>${w.label}</b></button>`).join("")}</div></div>`
    : `<div class="card muted">Belum bekerja.${S.pension ? ` Uang pensiun ${rupiah(S.pension)}/bulan.` : ""}</div>`;
  const board = S.age >= 15 ? jobBoard(S) : [];
  const gigs = S.age >= 12 ? gigBoard(S) : [];
  const skills = `<div class="card">${Object.entries(SKILLS).map(([k, l]) => `<div class="row" style="padding:6px 0"><div class="grow"><div class="sub" style="display:flex;justify-content:space-between"><span>${l}</span><b>${S.skills[k] ?? 0}</b></div><div class="meter"><i style="width:${S.skills[k] ?? 0}%"></i></div></div></div>`).join("")}
    <div class="sub" style="margin-top:6px">Latih lewat tab Kegiatan. Keahlian membuka pekerjaan seperti chef, penyanyi, atlet, dan kerja sampingan.</div>
    <div class="sub" style="margin-top:4px">Dokumen: SIM ${S.docs.sim ? "✅" : "—"} · Paspor ${S.docs.paspor ? "✅" : "—"}</div></div>`;
  const gigHtml = gigs.length ? `<div class="section-title">Kerja sampingan</div><div class="grid">${gigs.map((g) => `<button class="tile" data-gig="${g.id}" ${g.ok && S.energy > 0 ? "" : "disabled"}><span class="ic">${g.icon}</span><b>${g.label}</b><span>${g.ok ? `${rupiah(Math.max(0, g.pay[0]))}–${rupiah(g.pay[1])}` : g.reason}</span></button>`).join("")}</div>` : "";
  return `<div class="section-title">Pendidikan</div>${eduCard}
    <div class="section-title">Pekerjaan</div>${job}
    <div class="section-title">Keahlian</div>${skills}
    ${gigHtml}
    ${board.length ? `<div class="section-title">Lowongan</div><div class="card">${board.map((j) => `
      <div class="row"><div class="grow"><div class="title">${j.title}</div><div class="sub">${rupiah(j.salary)}/bln${j.test ? " · lewat seleksi" : ""}${j.campaign ? " · lewat pemilu" : ""}${j.reason ? ` · <span style="color:var(--rose)">${j.reason}</span>` : ""}</div></div>
      <button class="btn ${j.ok ? "" : "ghost"}" data-apply="${j.id}" ${j.ok ? "" : "disabled"}>Lamar</button></div>`).join("")}</div>` : `<p class="muted small" style="margin-top:12px">Lowongan kerja terbuka mulai usia 15.</p>`}`;
}

function personRow(p) {
  return `<button class="row" style="width:100%;text-align:left" data-person="${p.id}">
    <div class="face ${p.gender} ${p.alive ? "" : "dead"}">${esc(initials(p.name))}</div>
    <div class="grow"><div class="title">${esc(p.name)}</div><div class="sub">${ROLE[p.role] ?? p.role} · ${p.alive ? `${p.age} th` : "almarhum"}${p.job ? ` · ${esc(p.job)}` : ""}</div>
      ${p.alive ? `<div class="meter relbar"><i style="width:${p.rel}%"></i></div>` : ""}</div>
    <span class="muted">›</span></button>`;
}

function tabRelasi() {
  const groups = [
    ["Keluarga", ["ayah", "ibu", "saudara"]],
    ["Asmara & pasangan", ["pasangan", "pacar", "gebetan", "kenalan"]],
    ["Anak", ["anak"]],
    ["Teman", ["teman"]],
    ["Kantor", ["atasan", "rekan"]],
    ["Peliharaan", ["peliharaan"]],
  ];
  const html = groups.map(([t, roles]) => {
    const list = S.people.filter((p) => roles.includes(p.role)).sort((a, b) => Number(b.alive) - Number(a.alive));
    return list.length ? `<div class="section-title">${t}</div><div class="card">${list.map(personRow).join("")}</div>` : "";
  }).join("");
  return `${energyDots()}${html}${S.age >= 17 && !S.people.some((p) => p.alive && ["pasangan", "pacar"].includes(p.role)) ? `<p class="muted small" style="margin-top:14px">Cari jodoh lewat tab <b>Kegiatan</b>.</p>` : ""}`;
}

function tabHarta() {
  const items = shop(S);
  return `<div class="card"><div class="kv">
      <dt>Uang tunai</dt><dd>${rupiah(S.money)}</dd>
      <dt>Total kekayaan</dt><dd>${rupiah(netWorth(S))}</dd>
      ${S.loan ? `<dt>Sisa kredit aset</dt><dd>${rupiah(S.loan)}</dd>` : ""}
      <dt>Total utang</dt><dd style="${totalDebt(S) ? "color:var(--bad)" : ""}">${rupiah(totalDebt(S))}</dd>
    </div></div>
    ${S.debts.length ? `<div class="section-title">Utangmu</div><div class="card">${S.debts.map((d) => `
      <div class="row"><div class="grow"><div class="title">${esc(d.label)}</div><div class="sub">Sisa ${rupiah(d.amount)}${d.rate ? ` · bunga ${Math.round(d.rate * 100)}%/th` : " · tanpa bunga"} · sejak usia ${d.since}</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${d.amount > 1e6 ? `<button class="btn ghost" data-repay="${d.id}" data-amt="${Math.round(d.amount / 4)}">Cicil ${rupiah(Math.round(d.amount / 4))}</button>` : ""}<button class="btn" data-repay="${d.id}" data-amt="all" ${S.money >= d.amount ? "" : "disabled"}>Lunasi</button></div></div>`).join("")}</div>` : ""}
    ${S.age >= 10 ? `<div class="section-title">Pinjam uang</div><div class="card">${loanOptions(S).map((l) => `
      <div class="row" style="align-items:flex-start"><span style="font-size:22px">${l.icon}</span><div class="grow"><div class="title">${l.label}</div><div class="sub">${l.ok ? l.note : `<span style="color:var(--bad)">${l.reason}</span>`}</div>
        ${l.ok ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${l.amounts.map((a) => `<button class="btn ghost" data-borrow="${l.id}" data-amount="${a}">${rupiah(a)}</button>`).join("")}</div>` : ""}</div></div>`).join("")}
      <div class="sub" style="margin-top:6px">Bisa juga pinjam atau minta uang ke keluarga dan teman yang sudah berpenghasilan lewat tab Relasi.</div></div>` : ""}
    ${S.assets.length ? `<div class="section-title">Milikmu</div><div class="card">${S.assets.map((a) => `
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

function statsDock() {
  const tabs = [["hidup", "Hidup"], ["kegiatan", "Kegiatan"], ["kerja", "Kerja"], null, ["relasi", "Relasi"], ["harta", "Harta"], ["menu", "Menu"]];
  return `<div class="dock">
    <div class="stats">${STAT_KEYS.map((k) => `<div class="stat ${k} ${S.stats[k] < 25 ? "low" : ""}"><label><span>${STAT_LABEL[k]}</span><span>${S.stats[k]}</span></label><div class="meter"><i style="width:${S.stats[k]}%"></i></div></div>`).join("")}</div>
    <nav class="tabs">${tabs.map((t) => t === null
      ? `<button class="ageup" data-act="ageup" aria-label="Tambah satu tahun"><big>+1</big>Tahun</button>`
      : `<button class="tab ${tab === t[0] ? "on" : ""}" data-tab="${t[0]}"><span class="ic">${icon(t[0])}</span>${t[1]}</button>`).join("")}</nav>
  </div>`;
}

function renderGame() {
  const body = { hidup: tabHidup, kegiatan: tabKegiatan, kerja: tabKerja, relasi: tabRelasi, harta: tabHarta }[tab]();
  $app.innerHTML = `${header()}<main class="content" id="content">${body}</main>${statsDock()}`;
  if (!S.alive) document.querySelector(".dock").innerHTML = `<div style="padding:12px 16px"><button class="btn block" data-act="back-obit">← Kembali ke kenang-kenangan</button></div>`;
  if (tab === "hidup") requestAnimationFrame(() => { const c = document.getElementById("content"); if (c) c.scrollTop = c.scrollHeight; });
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
    </dl></div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
      <button class="btn block" data-act="new">Mulai hidup baru</button>
      <button class="btn ghost block" data-act="readlife">📖 Baca kisah hidupnya</button>
    </div></section></div>`;
}

// ---------- sheets ----------
function renderModal() {
  if (S && S.alive && S.queue.length) {
    const q = S.queue[0];
    $toast.classList.remove("show"); // never cover a new question with the previous result
    $modal.innerHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true">
      <div class="event-ic">${EVENT_IC[q.id] ?? "📅"}</div>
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
      <div class="grow"><h2 class="serif">${esc(p.name)}</h2><div class="sub">${ROLE[p.role] ?? p.role} · ${p.alive ? `${p.age} th` : "almarhum"} · ${ETHNIC[p.ethnic]?.label ?? ""}${p.job ? ` · ${esc(p.job)}` : ""}</div></div></div>
      ${p.alive ? `<div class="small muted">Kedekatan ${p.rel}/100</div><div class="meter relbar" style="margin-bottom:16px"><i style="width:${p.rel}%"></i></div>` : ""}
      ${energyDots()}
      <div class="choices" style="margin-top:12px">${acts.map((a) => `<button class="choice" data-interact="${a.id}" data-pid="${p.id}">${esc(a.label)}</button>`).join("") || `<p class="muted">Semoga tenang di sisi-Nya.</p>`}</div>`;
  } else if (sheet.kind === "menu") {
    inner = `<h2 class="serif">Menu</h2>
      <div class="choices" style="margin-top:12px">
        <button class="choice" data-act="graves">🪦 Riwayat kehidupan</button>
        <button class="choice" data-act="restart">🔁 Akhiri & mulai hidup baru</button>
        <button class="choice" data-act="close">Tutup</button>
      </div>
      <p class="small muted" style="margin-top:14px">Permainan tersimpan otomatis di browser ini.</p>`;
  } else if (sheet.kind === "graves") {
    const g = graves();
    inner = `<h2 class="serif">Riwayat kehidupan</h2>${g.length ? `<div class="card" style="margin-top:12px">${g.map((o) => `<div class="row"><div class="grow"><div class="title">${esc(o.name)} <span class="muted small">${o.years}</span></div><div class="sub">${esc(o.job)} · ${rupiah(o.worth)} · ${esc(o.cause)}</div></div></div>`).join("")}</div>` : `<p class="muted">Belum ada.</p>`}
      <button class="btn ghost block" style="margin-top:14px" data-act="close">Tutup</button>`;
  } else if (sheet.kind === "confirm-restart") {
    inner = `<h2 class="serif">Akhiri hidup ini?</h2><p class="lead">Kehidupan ${esc(S.name)} akan dicatat di riwayat dan kamu memulai hidup baru.</p>
      <div class="choices"><button class="choice" data-act="restart-yes">Ya, mulai baru</button><button class="choice" data-act="close">Batal</button></div>`;
  }
  $modal.innerHTML = `<div class="overlay" data-act="close-overlay"><div class="sheet" role="dialog" aria-modal="true">${inner}</div></div>`;
}

function render() {
  if (!S || (!S.alive && !S.readingDead)) {
    if (S && !S.alive) renderDeath();
    else renderStart();
  } else renderGame();
  renderModal();
}

// ---------- events ----------
function afterChange(msg) {
  save();
  if (msg) toast(msg);
  if (S && !S.alive && !S.buried) { S.buried = true; bury(obituary(S)); save(); }
  render();
}

document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-act],[data-tab],[data-do],[data-choose],[data-person],[data-interact],[data-apply],[data-work],[data-buy],[data-sell],[data-gender],[data-gig],[data-adopt],[data-borrow],[data-repay]");
  if (!t) return;
  const d = t.dataset;
  if (d.gender !== undefined) { startForm.gender = d.gender; renderStart(); return; }
  if (d.tab) {
    if (d.tab === "menu") { sheet = { kind: "menu" }; renderModal(); return; }
    tab = d.tab; render(); const c = document.getElementById("content"); if (c && tab !== "hidup") c.scrollTop = 0; return;
  }
  if (d.choose !== undefined) { const out = choose(S, Number(d.choose)); afterChange(out); return; }
  if (d.do) { const r = doAction(S, d.do); afterChange(r.msg); return; }
  if (d.person) { sheet = { kind: "person", id: d.person }; renderModal(); return; }
  if (d.interact) { const r = interact(S, d.pid, d.interact); save(); toast(r.msg); render(); return; }
  if (d.apply) { const r = applyJob(S, d.apply); afterChange(r.msg); return; }
  if (d.work) { const r = work(S, d.work); afterChange(r.msg); return; }
  if (d.buy) { const r = buy(S, d.buy); afterChange(r.msg); return; }
  if (d.sell) { const r = sell(S, d.sell); afterChange(r.msg); return; }
  if (d.gig) { const r = gig(S, d.gig); afterChange(r.msg); return; }
  if (d.adopt) { const r = adopt(S, d.adopt); afterChange(r.msg); return; }
  if (d.borrow) { const r = borrow(S, d.borrow, Number(d.amount)); afterChange(r.msg); return; }
  if (d.repay) { const r = repay(S, d.repay, d.amt === "all" ? "all" : Number(d.amt)); afterChange(r.msg); return; }
  switch (d.act) {
    case "ageup": {
      if (!S.alive || S.queue.length) return;
      ageUp(S);
      tab = "hidup";
      afterChange("");
      return;
    }
    case "continue": render(); return;
    case "new": S = null; save(); render(); return;
    case "readlife": S.readingDead = true; tab = "hidup"; render(); return;
    case "graves": sheet = { kind: "graves" }; renderModal(); return;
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
  if (ev.target.id === "f-eth") { startForm.ethnic = ev.target.value; startForm.place = ""; renderStart(); }
  if (ev.target.id === "f-place") startForm.place = ev.target.value;
});
document.addEventListener("input", (ev) => { if (ev.target.id === "f-name") startForm.name = ev.target.value; });
document.addEventListener("submit", (ev) => {
  if (ev.target.id !== "start") return;
  ev.preventDefault();
  const opts = {};
  if (startForm.name.trim()) opts.name = startForm.name.trim().slice(0, 40);
  if (startForm.gender) opts.gender = startForm.gender;
  if (startForm.ethnic) opts.ethnic = startForm.ethnic;
  if (startForm.place) opts.place = startForm.place;
  S = newLife(opts);
  tab = "hidup";
  sheet = null;
  afterChange("");
});

// When reading a finished life, the dock becomes a "back to obituary" bar
document.addEventListener("click", (ev) => {
  if (ev.target.closest("[data-act='back-obit']")) { delete S.readingDead; render(); }
});

render();
