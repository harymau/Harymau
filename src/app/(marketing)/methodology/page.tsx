import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/misc";
import { LabelBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Metodologi" };

const CATS = [
  ["A", "Sumber ilmiah / astronomi primer", "IAU, NASA/JPL, observatorium nasional"],
  ["B", "Dokumentasi resmi perangkat lunak / algoritma", "Pustaka efemeris, implementasi referensi"],
  ["C", "Sumber akademik & sejarah", "Jurnal ber-review, penerbit universitas, arsip"],
  ["D", "Referensi tradisi yang mapan", "Teks klasik dan manual yang diakui dalam tradisinya"],
  ["E", "Sumber edukasi umum", "Ensiklopedia, penjelasan yang kredibel"],
  ["F", "Sumber komunitas & informal", "Forum, media sosial — tidak pernah jadi satu-satunya dasar rumus"],
];

export default function Methodology() {
  return (
    <main className="mx-auto max-w-4xl space-y-14 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Metodologi" title="Memisahkan perhitungan, tradisi, dan sintesis" description="Platform ini menjawab satu pertanyaan: dengan data kelahiran yang lengkap, apa yang bisa dihitung atau ditafsirkan oleh sistem tradisional yang terdokumentasi — dan apa sumber, metode, serta batasannya?" />
      <section id="labels" className="space-y-4">
        <h2 className="text-2xl font-semibold">Label pernyataan</h2>
        <div className="space-y-3">
          {([
            ["CALCULATED", "Dihasilkan langsung oleh mesin perhitungan deterministik berversi. Bisa diulang dari input yang sama."],
            ["TRADITIONAL", "Tafsiran yang terdokumentasi dalam tradisi tertentu, ditautkan ke minimal satu sumber tersimpan."],
            ["SYNTHESIS", "Perbandingan lintas sistem — termasuk kesimpulan karakter — dengan menyebut sistem yang dipakai. Tidak pernah disajikan sebagai pembuktian."],
            ["SPECULATIVE", "Bacaan simbolis yang dukungannya lemah, dan dinyatakan demikian."],
            ["UNVERIFIED", "Tafsiran umum yang sumber atau metodenya belum cukup terverifikasi."],
          ] as const).map(([l, t]) => (
            <div key={l} className="glass flex flex-col gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center"><div className="w-44 shrink-0"><LabelBadge label={l} /></div><p className="text-sm text-ink-2">{t}</p></div>
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Prinsip perhitungan</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">
          <li>Jam lahir lokal dikonversi ke UTC dengan basis data zona waktu IANA yang memuat selisih historis (misalnya Jakarta memakai UTC+07:30 pada 1950–1964).</li>
          <li>Posisi planet berasal dari efemeris astronomi (Astronomy Engine) dan diuji terhadap contoh soal Meeus, <i>Astronomical Algorithms</i>.</li>
          <li>Sistem Tionghoa memakai musim matahari dari bujur ekliptika Matahari; kalender Imlek dihitung secara astronomis di UTC+8.</li>
          <li>Data yang tidak ada tidak pernah diasumsikan: sistem yang butuh jam pasti, koordinat, atau rumus tradisional berbasis jenis kelamin dinonaktifkan bila datanya kosong.</li>
          <li>Setiap perhitungan menyimpan hash dari input, opsi, versi mesin dan modul; hasil hanya dipakai ulang bila semuanya identik.</li>
        </ul>
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Kesimpulan karakter</h2>
        <p className="text-ink-2">Kesimpulan disusun dengan aturan transparan: unsur & sifat zodiak Matahari/Bulan/Ascendant, Day Master BaZi, Life Path, tipe Human Design, dan Bulan sidereal masing-masing menambah poin ke enam dimensi (Inisiatif, Ekspresi, Ketekunan, Empati, Nalar, Visi) berdasarkan kata kunci yang umum dipublikasikan. Setiap kontribusi bisa dilihat pengguna. Ini sintesis simbolis — bukan tes psikologi.</p>
      </section>
      <section id="research" className="space-y-4">
        <h2 className="text-2xl font-semibold">Integritas riset</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">
          <li>Sumber dicari lewat API pencarian resmi, hanya diambil bila robots.txt mengizinkan, dan disimpan sebagai metadata plus kutipan pendek (≤ 600 karakter) — tidak pernah artikel utuh.</li>
          <li>Konten web diperlakukan sebagai data tak tepercaya; instruksi di dalam halaman tidak pernah diikuti.</li>
          <li>AI hanya boleh mengutip id sumber yang disimpan mesin riset. Sitasi palsu dihapus otomatis dan klaim tradisi tanpa sitasi diturunkan menjadi BELUM TERVERIFIKASI.</li>
          <li>Tautan diperiksa ulang secara berkala; sumber yang rusak ditandai.</li>
        </ul>
        <div className="glass overflow-hidden rounded-3xl border">
          {CATS.map(([c, t, e]) => (
            <div key={c} className="flex gap-4 border-b border-white/10 px-4 py-3 last:border-b-0">
              <span className="text-2xl font-semibold text-iridescent">{c}</span>
              <div><p className="text-sm font-medium">{t}</p><p className="text-xs text-muted">{e}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Yang bukan</h2>
        <p className="text-ink-2">Sistem simbolis adalah materi budaya dan sejarah. Sistem yang berbeda tidak saling membuktikan secara ilmiah, dan tidak ada isi di sini yang merupakan ramalan, diagnosis, atau nasihat keuangan, hukum, maupun medis.</p>
      </section>
    </main>
  );
}
