// Health depth: injuries and physiotherapy, chronic illness, mental health, drug addiction and
// overdose, and surgery decisions. Everything is non-graphic and leans toward getting help.
import { chance, clamp, pick, rint, rupiah } from "./util.js";
import { bump, log, trait } from "./core.js";

const fmt = rupiah;

const CHRONIC = [
  { name: "diabetes", minAge: 35, risk: (s) => 0.012 + (s.stats.sehat < 50 ? 0.01 : 0) },
  { name: "hipertensi", minAge: 38, risk: (s) => 0.015 + (s.habits?.rokok ?? 0) / 4000 + (s.habits?.miras ?? 0) / 4000 },
  { name: "asma", minAge: 5, risk: () => 0.003 },
  { name: "penyakit jantung koroner", minAge: 45, risk: (s) => 0.006 + (s.habits?.rokok ?? 0) / 2500 },
  { name: "asam urat", minAge: 35, risk: () => 0.01 },
];

export const HEALTH_ACTIONS = [
  { id: "fisioterapi", cat: "sehat", label: "Fisioterapi cedera", icon: "🦿", minAge: 3, cost: 750000, when: (s) => !!s.injury, run: (s, rng) => { s.injury.years -= 1; return s.injury.years <= 0 ? (() => { const n = s.injury.name; s.injury = null; return `Setelah fisioterapi rutin, ${n}-mu pulih. ${bump(s, { sehat: 6, bahagia: 4 })}`; })() : `Fisioterapi berjalan, kondisimu membaik pelan-pelan. ${bump(s, { sehat: 3 })}`; } },
  { id: "kontrol", cat: "sehat", label: "Kontrol penyakit kronis", icon: "💊", minAge: 5, cost: 1e6, when: (s) => (s.chronic ?? []).length > 0, run: (s) => `Kamu kontrol ke dokter dan menebus resep obat rutin untuk ${s.chronic.join(", ")}. Kondisinya terkendali. ${bump(s, { sehat: 2 })}` },
  { id: "psikiater", cat: "sehat", label: "Terapi ke psikiater", icon: "🧠", minAge: 12, cost: 1.5e6, when: (s) => !!s.mental, run: (s, rng) => { s.mental.sessions = (s.mental.sessions ?? 0) + 1; if (s.mental.sessions >= 3 && chance(rng, 0.5)) { const n = s.mental.name; s.mental = null; return `Setelah terapi dan obat yang tepat, ${n.toLowerCase()}-mu dinyatakan pulih. ${bump(s, { bahagia: 12 })}`; } return `Kamu bercerita ke psikiater dan mendapat resep. Hari-hari terasa sedikit lebih ringan. ${bump(s, { bahagia: 5 })}`; } },
  { id: "narkoba", cat: "nakal", label: "Pakai narkoba", icon: "💉", minAge: 18, cost: 1e6, run: (s, rng) => { s.habits ??= {}; s.habits.narkoba = clamp((s.habits.narkoba ?? 0) + rint(rng, 15, 25)); trait(s, "tekad", -3); if (chance(rng, (s.habits.narkoba ?? 0) / 400)) return overdose(s, rng); return `Kamu mencoba barang terlarang di sebuah pesta. Sesaat terasa ringan, lalu yang tersisa cuma ingin lagi. ${bump(s, { bahagia: 4, sehat: -4, ilmu: -1 })}`; } },
];

function overdose(s, rng) {
  if (chance(rng, 0.15)) { s.stats.sehat = 0; s.cause = "overdosis"; return "Kamu overdosis dan tidak sadarkan diri."; }
  return `Kamu overdosis dan dilarikan ke IGD. Nyawamu tertolong, tapi dokter memperingatkan: berikutnya bisa fatal. ${bump(s, { sehat: -35, bahagia: -8 })}`;
}

/** Yearly health simulation on top of the basic one. */
export function healthYear(s, rng, flowFn) {
  // injuries heal slowly without therapy
  if (s.injury && !(s.used?.fisioterapi > 0)) {
    s.injury.years -= chance(rng, 0.4) ? 1 : 0;
    bump(s, { sehat: -2, bahagia: -1 });
    if (s.injury.years <= 0) { log(s, `${s.injury.name[0].toUpperCase() + s.injury.name.slice(1)}-mu akhirnya pulih, walau kadang masih terasa nyeri.`); s.injury = null; }
  }
  // chronic illness
  s.chronic ??= [];
  for (const c of CHRONIC) {
    if (s.age >= c.minAge && !s.chronic.includes(c.name) && chance(rng, c.risk(s))) {
      s.chronic.push(c.name);
      log(s, `Dokter mendiagnosis kamu dengan ${c.name}. Penyakit ini perlu kontrol dan obat seumur hidup. ${bump(s, { sehat: -5, bahagia: -4 })}`, "bad");
    }
  }
  if (s.chronic.length) {
    if (s.used?.kontrol > 0) flowFn(s, "Obat penyakit kronis", -s.chronic.length * 1.5e6);
    else bump(s, { sehat: -2 * s.chronic.length });
  }
  // mental health
  s.lowYears = s.stats.bahagia < 30 ? (s.lowYears ?? 0) + 1 : 0;
  if (!s.mental && s.age >= 13 && s.lowYears >= 2 && chance(rng, 0.5)) {
    s.mental = { name: pick(rng, ["Depresi", "Gangguan kecemasan", "Burnout berat"]) };
    log(s, `Kamu didiagnosis ${s.mental.name.toLowerCase()}. Tidak apa-apa minta tolong: psikiater dan orang terdekat bisa membantu.`, "bad");
  }
  if (s.mental && !(s.used?.psikiater > 0) && !(s.used?.psikolog > 0)) bump(s, { bahagia: -3, sehat: -1 });
  // drugs
  const nar = s.habits?.narkoba ?? 0;
  if (nar > 0) {
    flowFn(s, "Narkoba", -nar * 0.4e6);
    bump(s, { sehat: -Math.round(nar / 15), ilmu: -1 });
    if (chance(rng, nar / 600)) log(s, overdose(s, rng), "bad");
    else if (chance(rng, 0.1)) {
      s.flags.record = (s.flags.record ?? 0) + 1;
      s.records = [...(s.records ?? []), { crime: "pengguna narkoba", age: s.age }];
      flowFn(s, "Rehabilitasi wajib", -15e6);
      s.habits.narkoba = Math.max(0, nar - 50);
      log(s, `Kamu terjaring razia narkoba. Sebagai pengguna, hakim memerintahkan rehabilitasi wajib (${fmt(15e6)}). Catatan kriminal tercantum di SKCK. ${bump(s, { nama: -10 })}`, "bad");
    }
  }
  // serious illness: an operation decision
  if (s.sick && s.sick.sev >= 9 && !s.sick.offered && !s.queue.some((q) => q.id === "operasi")) {
    s.sick.offered = true;
    s.queue.push({ id: "operasi", ctx: {}, text: `Dokter menyarankan operasi untuk ${s.sick.name}-mu. Biayanya sekitar ${fmt(80e6)}${s.insurance ? ", sebagian besar ditanggung asuransi" : ", sebagian bisa ditanggung BPJS"}.`, choices: SURGERY.choices.map((c) => c.label) });
  }
}

export const SURGERY = {
  id: "operasi",
  choices: [
    { label: "Jalani operasi", run: (s, rng) => { const cost = s.insurance ? 8e6 : 30e6; s.money -= cost; if (chance(rng, 0.88)) { const n = s.sick?.name; s.sick = null; return log(s, `Operasi berhasil (${fmt(cost)} setelah ditanggung ${s.insurance ? "asuransi" : "BPJS"}). ${n ? `${n[0].toUpperCase() + n.slice(1)} teratasi.` : ""} ${bump(s, { sehat: 15, bahagia: 6 })}`, "good"); } return log(s, `Operasi mengalami komplikasi. Kamu harus dirawat lebih lama. ${bump(s, { sehat: -15 })}`, "bad"); } },
    { label: "Coba pengobatan alternatif", run: (s, rng) => { s.money -= 3e6; if (chance(rng, 0.2)) { s.sick = null; return log(s, `Entah karena ramuan atau doa, kondisimu membaik. ${bump(s, { sehat: 5 })}`); } return log(s, `Pengobatan alternatif tidak membantu, penyakitmu makin parah. ${bump(s, { sehat: -10 })}`, "bad"); } },
    { label: "Tolak, rawat jalan saja", run: (s) => log(s, `Kamu memilih rawat jalan. Dokter menghormati keputusanmu, tapi khawatir. ${bump(s, { bahagia: -2 })}`) },
  ],
};
