import Link from "next/link";
import { ArrowRight, BookMarked, Calculator, Library, ScanSearch, Share2, ShieldCheck, Sparkles, Star } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { LabelBadge, StatusBadge } from "@/components/ui/badge";
import { SYSTEMS, FUTURE_SYSTEMS } from "@/modules/registry";
import { calculateAll } from "@/modules/engine";
import { DEMO_PROFILES } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { WesternWheel } from "@/components/charts/western-wheel";
import { characterProfile } from "@/services/character";
import { sL } from "@/modules/core/i18n";
import { getT } from "@/i18n/server";
import { sysFamily, sysName } from "@/modules/registry";
import type { WesternData } from "@/modules/astrology-western";

const STEPS = (t: (id: string, en: string) => string) => [
  { icon: Calculator, title: t("Perhitungan presisi", "Precise calculation"), text: t("Efemeris astronomi, musim matahari, kalender Imlek & Jawa, dan rumus terdokumentasi. Teruji dan berversi — AI tidak pernah menghitung posisi.", "Astronomical ephemeris, solar terms, Chinese & Javanese calendars and documented formulas. Tested and versioned — AI never calculates positions.") },
  { icon: ScanSearch, title: t("Riset daring", "Online research"), text: t("Mesin riset mencari sumber metodologi dan tafsiran, menghormati robots.txt, mengklasifikasi kualitas A–F dan hanya menyimpan kutipan pendek.", "The research engine finds methodology and interpretation sources, respects robots.txt, grades quality A–F and stores only short excerpts.") },
  { icon: ShieldCheck, title: t("Verifikasi", "Verification"), text: t("Tautan rusak, duplikat dan sumber komunitas terdeteksi. Klaim tanpa sumber yang bisa ditelusuri tetap BELUM TERVERIFIKASI.", "Broken links, duplicates and community sources are detected. Claims without a traceable source stay UNVERIFIED.") },
  { icon: Sparkles, title: t("Kesimpulan karakter", "Character conclusion"), text: t("Hasil semua sistem disintesis jadi gambaran karakter yang jelas — arketipe, kekuatan, dan ruang bertumbuh, lengkap dengan dasar perhitungannya.", "All system results are synthesised into a clear character portrait — archetype, strengths and room to grow, with the basis of every point.") },
  { icon: Share2, title: t("Bagikan ke Story", "Share to Story"), text: t("Kartu PNG bergaya kaca untuk Instagram, WhatsApp & TikTok — tanpa tanggal lahir, zodiak, shio, atau weton yang bisa membocorkan data pribadimu.", "Glass-style PNG cards for Instagram, WhatsApp & TikTok — with no birth date, zodiac, Chinese animal or weton that could leak your personal data.") },
];

function GlassStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <linearGradient id="gs" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#c4b5fd" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.8" />
        </linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <path d="M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z" fill="url(#gs)" filter="url(#glow)" opacity="0.6" />
      <path d="M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z" fill="url(#gs)" stroke="white" strokeOpacity="0.8" strokeWidth="0.8" />
    </svg>
  );
}

export default async function Landing() {
  const { lang, t } = await getT();
  const en = lang === "en";
  const sId = (x: string) => sL(en, x);
  const sample = DEMO_PROFILES[0];
  const run = calculateAll(toBirthInput(sample.form), { targetYear: 2026, lang });
  const western = run.results.find((r) => r.systemId === "western")!.data as WesternData;
  const sidereal = (run.results.find((r) => r.systemId === "jyotish")!.data as { grahas: { sign: string }[] }).grahas[0].sign;
  const ch = characterProfile(run);
  const families = Array.from(new Set(SYSTEMS.map((s) => sysFamily(s, lang))));

  return (
    <main className="overflow-x-hidden">
      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 md:px-6 md:pt-24">
        <GlassStar className="animate-float pointer-events-none absolute right-2 top-10 h-32 w-32 opacity-80 md:right-10 md:h-64 md:w-64 md:opacity-100" />
        <GlassStar className="pointer-events-none absolute right-52 top-4 hidden h-20 w-20 opacity-70 md:block" />
        <GlassStar className="pointer-events-none absolute right-12 top-72 hidden h-14 w-14 opacity-60 md:block" />
        <div className="relative max-w-3xl space-y-7 animate-in">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-ink-2 backdrop-blur">
            <span className="rounded-full bg-gradient-to-r from-violet-500 to-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white">{t("BARU", "NEW")}</span>
            {t("Kesimpulan karakter + kartu Story yang aman dibagikan", "Character conclusion + Story cards that are safe to share")}
          </p>
          <h1 className="text-5xl font-semibold leading-[1.02] md:text-7xl">
            {en ? <>Know your character<br />from <span className="text-iridescent">14 birth</span><br />traditions.</> : <>Kenali karaktermu<br />dari <span className="text-iridescent">14 tradisi</span><br />kelahiran.</>}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-ink-2">
            {t("Astrologi Barat & Weda, BaZi, Zi Wei, weton Jawa, numerologi, kalender Maya — dihitung presisi, dihubungkan ke sumbernya, lalu disimpulkan jadi satu gambaran karakter yang jujur.", "Western & Vedic astrology, BaZi, Zi Wei, Javanese weton, numerology, the Maya calendar — calculated precisely, linked to sources, then distilled into one honest character portrait.")}
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/calculator" size="lg">{t("Coba gratis", "Try it free")} <ArrowRight className="h-4 w-4" /></ButtonLink>
            <ButtonLink href="/sample-report" size="lg" variant="outline">{t("Lihat contoh laporan", "See a sample report")}</ButtonLink>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {(["CALCULATED", "TRADITIONAL", "SYNTHESIS", "SPECULATIVE", "UNVERIFIED"] as const).map((l) => <LabelBadge key={l} label={l} />)}
          </div>
        </div>
      </section>

      {/* Preview cards */}
      <section className="mx-auto grid max-w-6xl gap-5 px-4 md:grid-cols-[1.2fr_1fr] md:px-6">
        <div className="glass rounded-[2rem] border p-6 ring-iridescent">
          <div className="mb-4 flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-violet-300" /> {t("Kesimpulan · profil contoh fiktif", "Conclusion · fictional sample profile")}</span>
            <LabelBadge label="SYNTHESIS" />
          </div>
          <p className="text-3xl font-semibold md:text-4xl"><span className="text-iridescent">{ch.archetype}</span></p>
          <p className="mt-2 text-ink-2">{ch.tagline}</p>
          <div className="mt-6 space-y-2.5">
            {ch.scores.map((s) => (
              <div key={s.key} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-ink-2">{s.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-violet-400 to-sky-400" style={{ width: `${s.score}%` }} /></div>
              </div>
            ))}
          </div>
          <p className="mt-6 line-clamp-4 text-sm leading-relaxed text-muted">{ch.summary}</p>
        </div>
        <div className="glass flex flex-col rounded-[2rem] border p-5">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>{t("Perhitungan langsung", "Live calculation")}</span>
            <span className="font-mono">{run.context.utcISO.slice(0, 16).replace("T", " ")} UTC</span>
          </div>
          <div className="flex flex-1 items-center justify-center"><WesternWheel data={western} size={360} /></div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {run.results.filter((r) => ["bazi", "primbon"].includes(r.systemId)).map((r) => (
              <div key={r.systemId} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
                <p className="font-medium text-ink">{r.name.split(" (")[0]}</p>
                <p className="truncate text-muted">{r.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Traditions strip */}
      <section className="mx-auto mt-14 max-w-6xl px-4 md:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm text-muted">
          {(en ? ["Western Astrology", "Jyotish", "BaZi", "Zi Wei Dou Shu", "Javanese Weton", "Numerology", "Maya Calendar", "Human Design"] : ["Astrologi Barat", "Jyotish", "BaZi", "Zi Wei Dou Shu", "Weton Jawa", "Numerologi", "Kalender Maya", "Human Design"]).map((x) => (
            <span key={x} className="inline-flex items-center gap-1.5"><Star className="h-3.5 w-3.5 text-violet-300/70" />{x}</span>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto mt-14 grid max-w-6xl gap-4 px-4 sm:grid-cols-2 md:grid-cols-4 md:px-6">
        {[
          ["0", t("posisi planet yang dihitung AI", "planet positions calculated by AI")],
          [`${SYSTEMS.length}`, t("modul perhitungan berversi", "versioned calculation modules")],
          ["A–F", t("klasifikasi kualitas sumber", "source quality grades")],
          ["100%", t("gratis — laporan & kartu Story", "free — reports & Story cards")],
        ].map(([n, txt]) => (
          <div key={txt} className="glass rounded-3xl border p-5">
            <p className="text-4xl font-semibold text-iridescent">{n}</p>
            <p className="mt-1 text-sm text-ink-2">{txt}</p>
          </div>
        ))}
      </section>

      {/* Systems */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">{t("Sistem yang didukung", "Supported systems")}</p>
            <h2 className="mt-2 text-3xl font-semibold md:text-5xl">{t("Setiap sistem,", "Every system,")} <span className="text-muted">{t("dengan status yang jujur", "with an honest status")}</span></h2>
          </div>
          <Link href="/systems" className="text-sm text-calc hover:underline">{t("Katalog & metodologi lengkap →", "Full catalogue & methodology →")}</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {families.map((f) => (
            <div key={f} className="glass rounded-3xl border p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">{f}</p>
              <ul className="space-y-1.5">
                {SYSTEMS.filter((s) => sysFamily(s, lang) === f).map((s) => (
                  <li key={s.id}>
                    <Link href={`/systems/${s.id}`} className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 hover:bg-white/5">
                      <span className="text-sm text-ink">{sysName(s, lang)}</span>
                      <StatusBadge status={s.version.startsWith("0.") || s.id === "nine-star-ki" ? "partial" : "available"} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="glass rounded-3xl border border-dashed p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">{t("Dalam riset", "In research")}</p>
            <ul className="space-y-1.5">
              {FUTURE_SYSTEMS.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-2 py-1.5 text-sm text-muted">{sysName(s, lang)} <StatusBadge status={s.status} /></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 md:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">{t("Cara kerja", "How it works")}</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold md:text-5xl">{t("Dari akta kelahiran ke", "From birth certificate to a")} <span className="text-iridescent">{t("profil yang bisa ditelusuri", "traceable profile")}</span></h2>
        <div className="mt-10 grid gap-4 md:grid-cols-5">
          {STEPS(t).map((s, i) => (
            <div key={s.title} className="glass relative rounded-3xl border p-5">
              <span className="absolute right-4 top-3 text-4xl font-semibold text-white/10">{i + 1}</span>
              <span className="inline-flex rounded-2xl bg-gradient-to-br from-violet-500/40 to-sky-500/30 p-2.5 ring-1 ring-white/20"><s.icon className="h-5 w-5 text-white" /></span>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Principles */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-20 md:grid-cols-2 md:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">{t("Yang tidak akan kami lakukan", "What we will never do")}</p>
          <h2 className="mt-2 text-3xl font-semibold md:text-4xl">{t("Berbasis riset. Bukan situs ramalan.", "Research-based. Not a fortune-telling site.")}</h2>
          <ul className="mt-6 space-y-4 text-sm leading-relaxed text-ink-2">
            <li className="flex gap-3"><BookMarked className="h-5 w-5 shrink-0 text-violet-300" />{t("Tidak ada asumsi diam-diam: jam lahir yang tidak diketahui menonaktifkan sistem yang membutuhkannya; jenis kelamin tidak pernah ditebak dari nama.", "No silent assumptions: an unknown birth time disables the systems that need it; sex is never guessed from a name.")}</li>
            <li className="flex gap-3"><Library className="h-5 w-5 shrink-0 text-violet-300" />{t("Tidak ada sitasi palsu: AI hanya boleh mengutip sumber yang benar-benar disimpan mesin riset.", "No fake citations: AI may only cite sources actually stored by the research engine.")}</li>
            <li className="flex gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-violet-300" />{t("Bukan ramalan yang disamarkan sebagai fakta, dan bukan nasihat medis, keuangan, atau hukum.", "No predictions dressed up as facts, and no medical, financial or legal advice.")}</li>
          </ul>
        </div>
        <div className="glass rounded-[2rem] border p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-muted">{t("Contoh — perbedaan ditampilkan, bukan disembunyikan", "Example — differences are shown, not hidden")}</p>
          <div className="mt-4 space-y-4 text-sm">
            <div><LabelBadge label="CALCULATED" /><p className="mt-1.5">{t("Matahari tropis", "Tropical Sun")} {sId(western.points[0].sign)} vs sidereal {sId(sidereal)}: {t("bedanya adalah ayanamsa — pilihan definisi, bukan perbedaan pendapat tentang langit.", "the difference is the ayanamsa — a definitional choice, not a disagreement about the sky.")}</p></div>
            <div><LabelBadge label="SYNTHESIS" /><p className="mt-1.5 text-ink-2">{t("Kesimpulan karakter disusun dengan aturan transparan dan selalu menyebut sistem yang dipakai.", "The character conclusion is built with transparent rules and always names the systems used.")}</p></div>
            <div><LabelBadge label="UNVERIFIED" /><p className="mt-1.5 text-ink-2">{t("Kata kunci umum tanpa sumber terverifikasi diberi label sampai riset menautkan sumbernya.", "Common keywords without a verified source stay labelled until research links a source.")}</p></div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="glass relative overflow-hidden rounded-[2rem] border px-8 py-12 ring-iridescent">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/30 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-semibold md:text-4xl">{t("Temukan karaktermu sekarang.", "Discover your character now.")}</h2>
              <p className="mt-2 text-ink-2">{t("Gratis. Simpan profil, buat laporan lengkap, dan bagikan kartu karaktermu ke Story.", "Free. Save profiles, create full reports and share your character card to your Story.")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/calculator" variant="gold" size="lg">{t("Hitung sekarang", "Calculate now")}</ButtonLink>
              <ButtonLink href="/sample-report" variant="outline" size="lg">{t("Contoh laporan", "Sample report")}</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
