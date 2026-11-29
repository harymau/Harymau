// Education depth: report cards and GPA, repeating a grade, exams, dropping out and expulsion,
// and postgraduate programmes (S2, MBA, profesi advokat, dokter spesialis, S3, S2 luar negeri).
import { chance, clamp, rint, rupiah } from "./util.js";
import { MAJORS } from "./data.js";
import { bump, log, parents, trait } from "./core.js";

const fmt = rupiah;

export const PROGRAMS = [
  { id: "s2", label: "S2 / magister", years: 2, fee: 25e6, ilmu: 60, req: (s) => s.edu.level === "s1", gives: { level: "s2" } },
  { id: "mba", label: "MBA (sekolah bisnis)", years: 2, fee: 90e6, ilmu: 65, req: (s) => s.edu.level === "s1" || s.edu.level === "s2", gives: { level: "s2", cert: "mba" }, note: "Membuka jalan ke kursi direktur" },
  { id: "pkpa", label: "Pendidikan profesi advokat", years: 1, fee: 15e6, ilmu: 55, req: (s) => s.edu.major === "hukum", gives: { cert: "advokat" }, note: "Syarat jadi pengacara" },
  { id: "spesialis", label: "Pendidikan dokter spesialis", years: 4, fee: 60e6, ilmu: 80, req: (s) => (s.edu.certs ?? []).includes("dokter"), gives: { cert: "spesialis" }, note: "Gaji dokter spesialis jauh lebih tinggi" },
  { id: "s3", label: "S3 / doktoral", years: 4, fee: 35e6, ilmu: 75, req: (s) => s.edu.level === "s2", gives: { level: "s3" }, note: "Jalan menjadi profesor" },
  { id: "s2ln", label: "S2 di luar negeri", years: 2, fee: 350e6, ilmu: 78, req: (s) => s.edu.level === "s1" && s.docs?.paspor, gives: { level: "s2", abroad: true }, note: "Butuh paspor; beasiswa bisa menanggung semuanya" },
];
export const PROGRAM = Object.fromEntries(PROGRAMS.map((p) => [p.id, p]));
export const isPostgrad = (stage) => !!PROGRAM[stage];

export function programList(s) {
  return PROGRAMS.map((p) => {
    const reason = s.edu.current ? "Sedang sekolah/kuliah" : !p.req(s) ? "Belum memenuhi syarat" : s.stats.ilmu < p.ilmu ? `Butuh Ilmu ${p.ilmu}` : "";
    return { ...p, ok: !reason, reason };
  });
}

export function enrollProgram(s, id, rng = Math.random) {
  const p = programList(s).find((x) => x.id === id);
  if (!p) return { ok: false, msg: "Program tidak ada." };
  if (!p.ok) return { ok: false, msg: p.reason };
  const prestige = (s.school?.achievements?.length ?? 0) + (s.flags.cumlaude ? 2 : 0);
  const scholarship = ["s2", "s3", "s2ln"].includes(id) && chance(rng, (s.stats.ilmu - 70) / 40 + prestige * 0.05);
  if (!scholarship && s.money < p.fee) return { ok: false, msg: `Biaya ${fmt(p.fee)}/tahun. Uangmu belum cukup, atau coba kejar beasiswa dengan nilai yang lebih tinggi.` };
  s.edu.current = { stage: id, yearsLeft: p.years, major: s.edu.major, campus: scholarship ? "beasiswa" : "mandiri", fee: scholarship ? 0 : p.fee };
  if (scholarship) s.flags.beasiswa = true;
  if (id === "s2ln") { s.flags.abroadStudy = true; s.flags.countries = [...new Set([...(s.flags.countries ?? []), rng() < 0.5 ? "Belanda" : "Australia"])]; }
  return { ok: true, msg: log(s, `Kamu diterima di program ${p.label}${scholarship ? " dengan beasiswa penuh" : `, biaya ${fmt(p.fee)}/tahun`}. ${bump(s, { bahagia: 5, nama: 2 })}`, "big") };
}

/** Called when a postgraduate stage ends. */
export function finishProgram(s, stage) {
  const p = PROGRAM[stage];
  s.edu.certs ??= [];
  if (p.gives.level) s.edu.level = p.gives.level;
  if (p.gives.cert) s.edu.certs.push(p.gives.cert);
  const title = { s2: "magister", mba: "MBA", pkpa: "advokat", spesialis: "dokter spesialis", s3: "doktor (Dr.)", s2ln: "magister lulusan luar negeri" }[stage];
  log(s, `Kamu lulus ${p.label} dan resmi menyandang gelar ${title}! ${bump(s, { bahagia: 10, nama: 6 })}`, "big");
}

// ============================ Grades ============================
/** Yearly report card (school) or GPA (university). May lead to repeating a grade or drop-out. */
export function gradeYear(s, rng) {
  const cur = s.edu.current;
  if (!cur || isPostgrad(cur.stage)) return;
  const u = s.used ?? {};
  const study = (u.belajar ?? 0) + (u["sekolah:belajar_bareng"] ?? 0) + (u["sekolah:dekati_guru"] ?? 0);
  const score = clamp(Math.round(s.stats.ilmu * 0.6 + (s.traits?.disiplin ?? 50) * 0.25 + Math.min(4, study) * 3 - (u.bolos ?? 0) * 5 + (cur.examBoost ?? 0) + rint(rng, -8, 8) + 8));
  delete cur.examBoost;
  cur.grades ??= [];
  if (cur.stage === "kuliah") {
    const ipk = Math.max(0, Math.min(4, score / 24)).toFixed(2);
    cur.grades.push(Number(ipk));
    const avg = cur.grades.reduce((a, b) => a + b, 0) / cur.grades.length;
    cur.ipk = Number(avg.toFixed(2));
    if (Number(ipk) < 2) {
      cur.probation = (cur.probation ?? 0) + 1;
      if (cur.probation >= 2) {
        s.edu.current = null;
        s.flags.dropout = true;
        parents(s).forEach((p) => (p.rel = clamp(p.rel - 12)));
        log(s, `IP-mu di bawah 2 dua tahun berturut-turut. Kampus mengeluarkanmu (drop out). Orang tuamu sangat kecewa. ${bump(s, { bahagia: -12, nama: -5 })}`, "bad");
        return;
      }
      log(s, `IP tahun ini ${ipk.replace(".", ",")}. Kamu masuk masa percobaan akademik. Satu tahun lagi seperti ini, kamu bisa di-DO.`, "bad");
    } else log(s, `IP tahun ini ${ipk.replace(".", ",")} (IPK ${String(cur.ipk).replace(".", ",")}).`, Number(ipk) >= 3.5 ? "good" : "neutral");
    return;
  }
  const rank = Math.max(1, Math.min(36, Math.round(37 - score / 2.8 + rint(rng, -2, 2))));
  cur.grades.push(score);
  if (score < 48 && cur.yearsLeft > 0 && chance(rng, 0.6)) {
    cur.yearsLeft += 1;
    s.flags.repeated = (s.flags.repeated ?? 0) + 1;
    s.school && (s.school.pop = clamp(s.school.pop - 6));
    log(s, `Nilai rapormu rata-rata ${score}. Kamu tidak naik kelas dan harus mengulang setahun. Teman-temanmu naik duluan. ${bump(s, { bahagia: -8, nama: -2 })}`, "bad");
    return;
  }
  log(s, `Rapor tahun ini: rata-rata ${score}, ranking ${rank} dari 36.${rank <= 3 ? " Masuk tiga besar!" : ""}`, rank <= 3 ? "good" : "neutral");
  if (rank <= 3) { bump(s, { bahagia: 3 }); parents(s).forEach((p) => (p.rel = clamp(p.rel + 3))); }
}

/** At university graduation: cum laude if the GPA is high. */
export function graduationNote(s, cur) {
  if ((cur.ipk ?? 0) >= 3.5) { s.flags.cumlaude = true; return ` Kamu lulus cum laude dengan IPK ${String(cur.ipk).replace(".", ",")}!`; }
  return cur.ipk ? ` IPK akhirmu ${String(cur.ipk).replace(".", ",")}.` : "";
}

export function dropOut(s) {
  const cur = s.edu.current;
  if (!cur) return { ok: false, msg: "Kamu sedang tidak sekolah." };
  if (s.age < 15) return { ok: false, msg: "Masih wajib belajar." };
  s.edu.current = null;
  s.flags.dropout = true;
  parents(s).forEach((p) => (p.rel = clamp(p.rel - 15)));
  trait(s, "disiplin", -4);
  return { ok: true, msg: log(s, `Kamu memutuskan berhenti ${cur.stage === "kuliah" || isPostgrad(cur.stage) ? "kuliah" : "sekolah"}. Orang tuamu kecewa, tapi kamu ingin mencari jalan sendiri. ${bump(s, { bahagia: 2, nama: -3 })}`, "bad") };
}

export const majorLabel = (id) => MAJORS.find((m) => m.id === id)?.label ?? id;
