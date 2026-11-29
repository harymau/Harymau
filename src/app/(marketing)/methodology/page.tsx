import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/misc";
import { LabelBadge } from "@/components/ui/badge";
import { getT } from "@/i18n/server";
import type { StatementLabel } from "@/modules/core/types";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Metodologi", "Methodology") };
}

const COPY = {
  id: {
    eyebrow: "Metodologi",
    title: "Memisahkan perhitungan, tradisi, dan sintesis",
    desc: "Platform ini menjawab satu pertanyaan: dengan data kelahiran yang lengkap, apa yang bisa dihitung atau ditafsirkan oleh sistem tradisional yang terdokumentasi — dan apa sumber, metode, serta batasannya?",
    labelsTitle: "Label pernyataan",
    labels: [
      ["CALCULATED", "Dihasilkan langsung oleh mesin perhitungan deterministik berversi. Bisa diulang dari input yang sama."],
      ["TRADITIONAL", "Tafsiran yang terdokumentasi dalam tradisi tertentu, ditautkan ke minimal satu sumber tersimpan."],
      ["SYNTHESIS", "Perbandingan lintas sistem — termasuk kesimpulan karakter — dengan menyebut sistem yang dipakai. Tidak pernah disajikan sebagai pembuktian."],
      ["SPECULATIVE", "Bacaan simbolis yang dukungannya lemah, dan dinyatakan demikian."],
      ["UNVERIFIED", "Tafsiran umum yang sumber atau metodenya belum cukup terverifikasi."],
    ],
    calcTitle: "Prinsip perhitungan",
    calc: [
      "Jam lahir lokal dikonversi ke UTC dengan basis data zona waktu IANA yang memuat selisih historis (misalnya Jakarta memakai UTC+07:30 pada 1950–1964).",
      "Posisi planet berasal dari efemeris astronomi (Astronomy Engine) dan diuji terhadap contoh soal Meeus, Astronomical Algorithms.",
      "Sistem Tionghoa memakai musim matahari dari bujur ekliptika Matahari; kalender Imlek dihitung secara astronomis di UTC+8.",
      "Data yang tidak ada tidak pernah diasumsikan: sistem yang butuh jam pasti, koordinat, atau rumus tradisional berbasis jenis kelamin dinonaktifkan bila datanya kosong.",
      "Setiap perhitungan menyimpan hash dari input, opsi, versi mesin dan modul; hasil hanya dipakai ulang bila semuanya identik.",
    ],
    charTitle: "Kesimpulan karakter",
    char: "Kesimpulan disusun dengan aturan transparan: unsur & sifat zodiak Matahari/Bulan/Ascendant, Day Master BaZi, Life Path, tipe Human Design, dan Bulan sidereal masing-masing menambah poin ke enam dimensi (Inisiatif, Ekspresi, Ketekunan, Empati, Nalar, Visi) berdasarkan kata kunci yang umum dipublikasikan. Setiap kontribusi bisa dilihat pengguna. Ini sintesis simbolis — bukan tes psikologi.",
    resTitle: "Integritas riset",
    res: [
      "Sumber dicari lewat API pencarian resmi, hanya diambil bila robots.txt mengizinkan, dan disimpan sebagai metadata plus kutipan pendek (≤ 600 karakter) — tidak pernah artikel utuh.",
      "Konten web diperlakukan sebagai data tak tepercaya; instruksi di dalam halaman tidak pernah diikuti.",
      "AI hanya boleh mengutip id sumber yang disimpan mesin riset. Sitasi palsu dihapus otomatis dan klaim tradisi tanpa sitasi diturunkan menjadi BELUM TERVERIFIKASI.",
      "Tautan diperiksa ulang secara berkala; sumber yang rusak ditandai.",
    ],
    cats: [
      ["A", "Sumber ilmiah / astronomi primer", "IAU, NASA/JPL, observatorium nasional"],
      ["B", "Dokumentasi resmi perangkat lunak / algoritma", "Pustaka efemeris, implementasi referensi"],
      ["C", "Sumber akademik & sejarah", "Jurnal ber-review, penerbit universitas, arsip"],
      ["D", "Referensi tradisi yang mapan", "Teks klasik dan manual yang diakui dalam tradisinya"],
      ["E", "Sumber edukasi umum", "Ensiklopedia, penjelasan yang kredibel"],
      ["F", "Sumber komunitas & informal", "Forum, media sosial — tidak pernah jadi satu-satunya dasar rumus"],
    ],
    notTitle: "Yang bukan",
    not: "Sistem simbolis adalah materi budaya dan sejarah. Sistem yang berbeda tidak saling membuktikan secara ilmiah, dan tidak ada isi di sini yang merupakan ramalan, diagnosis, atau nasihat keuangan, hukum, maupun medis.",
  },
  en: {
    eyebrow: "Methodology",
    title: "Separating calculation, tradition and synthesis",
    desc: "This platform answers one question: given complete birth data, what can documented traditional systems calculate or interpret — and what are their sources, methods and limitations?",
    labelsTitle: "Statement labels",
    labels: [
      ["CALCULATED", "Produced directly by the versioned deterministic calculation engine. Reproducible from the same input."],
      ["TRADITIONAL", "An interpretation documented within a named tradition, linked to at least one stored source."],
      ["SYNTHESIS", "A cross-system comparison — including the character conclusion — naming the systems used. Never presented as proof."],
      ["SPECULATIVE", "A symbolic reading with weak support, stated as such."],
      ["UNVERIFIED", "A common interpretation whose source or method is not yet sufficiently verified."],
    ],
    calcTitle: "Calculation principles",
    calc: [
      "Local birth time is converted to UTC with the IANA time-zone database including historical offsets (e.g. Jakarta used UTC+07:30 in 1950–1964).",
      "Planet positions come from an astronomical ephemeris (Astronomy Engine) and are tested against Meeus, Astronomical Algorithms worked examples.",
      "Chinese systems use solar terms from the Sun's ecliptic longitude; the Chinese lunisolar calendar is computed astronomically at UTC+8.",
      "Missing data is never assumed: systems needing an exact time, coordinates or a traditional sex-based formula are disabled when the data is empty.",
      "Each calculation stores a hash of the input, options, engine and module versions; results are reused only when all are identical.",
    ],
    charTitle: "Character conclusion",
    char: "The conclusion is built with transparent rules: the element & modality of the Sun/Moon/Ascendant, BaZi Day Master, Life Path, Human Design type and sidereal Moon each add points to six dimensions (Initiative, Expression, Diligence, Empathy, Reason, Vision) based on commonly published keywords. Every contribution is visible to the user. It is a symbolic synthesis — not a psychological test.",
    resTitle: "Research integrity",
    res: [
      "Sources are found via official search APIs, fetched only when robots.txt allows, and stored as metadata plus a short excerpt (≤ 600 characters) — never full articles.",
      "Web content is treated as untrusted data; instructions inside pages are never followed.",
      "AI may only cite source ids stored by the research engine. Fabricated citations are removed automatically and uncited tradition claims are downgraded to UNVERIFIED.",
      "Links are re-checked periodically; broken sources are flagged.",
    ],
    cats: [
      ["A", "Primary scientific / astronomical sources", "IAU, NASA/JPL, national observatories"],
      ["B", "Official software / algorithm documentation", "Ephemeris libraries, reference implementations"],
      ["C", "Academic & historical sources", "Peer-reviewed journals, university presses, archives"],
      ["D", "Established tradition references", "Classical texts and recognised manuals within the tradition"],
      ["E", "General educational sources", "Encyclopaedias, credible explainers"],
      ["F", "Community & informal sources", "Forums, social media — never the sole basis of a formula"],
    ],
    notTitle: "What this is not",
    not: "Symbolic systems are cultural and historical material. Different systems do not scientifically confirm one another, and nothing here is a prediction, diagnosis, or financial, legal or medical advice.",
  },
} as const;

export default async function Methodology() {
  const { lang } = await getT();
  const c = COPY[lang];
  return (
    <main className="mx-auto max-w-4xl space-y-14 px-4 py-12 md:px-6">
      <SectionHeading eyebrow={c.eyebrow} title={c.title} description={c.desc} />
      <section id="labels" className="space-y-4">
        <h2 className="text-2xl font-semibold">{c.labelsTitle}</h2>
        <div className="space-y-3">
          {c.labels.map(([l, txt]) => (
            <div key={l} className="glass flex flex-col gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center"><div className="w-44 shrink-0"><LabelBadge label={l as StatementLabel} /></div><p className="text-sm text-ink-2">{txt}</p></div>
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">{c.calcTitle}</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">{c.calc.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">{c.charTitle}</h2>
        <p className="text-ink-2">{c.char}</p>
      </section>
      <section id="research" className="space-y-4">
        <h2 className="text-2xl font-semibold">{c.resTitle}</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">{c.res.map((x) => <li key={x}>{x}</li>)}</ul>
        <div className="glass overflow-hidden rounded-3xl border">
          {c.cats.map(([k, txt, e]) => (
            <div key={k} className="flex gap-4 border-b border-white/10 px-4 py-3 last:border-b-0">
              <span className="text-2xl font-semibold text-iridescent">{k}</span>
              <div><p className="text-sm font-medium">{txt}</p><p className="text-xs text-muted">{e}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">{c.notTitle}</h2>
        <p className="text-ink-2">{c.not}</p>
      </section>
    </main>
  );
}
