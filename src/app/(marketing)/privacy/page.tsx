import { SectionHeading } from "@/components/ui/misc";

export const metadata = { title: "Privasi" };

export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-ink-2 md:px-6">
      <SectionHeading eyebrow="Privasi" title="Data kelahiranmu tetap milikmu" />
      <ul className="glass list-disc space-y-3 rounded-3xl border p-6 pl-10">
        <li>Profil kelahiran, perhitungan, dan laporan bersifat privat dan dilindungi row-level security PostgreSQL: hanya akunmu yang bisa membacanya.</li>
        <li>Kalkulator gratis tidak menyimpan apa pun.</li>
        <li>Atribut sensitif tidak pernah ditebak dari nama atau tempat lahir. Jenis kelamin opsional dan hanya dipakai metode yang rumus tradisionalnya membutuhkan.</li>
        <li>Kartu Story hanya memuat gambaran karakter (arketipe, dimensi sifat, kata kunci). Tanggal, jam, tempat lahir, zodiak, shio, weton, dan nama lengkap tidak pernah dicetak, sehingga tanggal lahirmu tidak bisa ditebak dari gambar. Gambar dibuat saat diminta dan tidak disimpan.</li>
        <li>Bila AI diaktifkan, yang dikirim ke penyedia AI pilihanmu adalah hasil perhitungan — bukan email atau id akunmu.</li>
        <li>Data aplikasi ini disimpan di schema database tersendiri (<code>birth_intel</code>), terpisah dari aplikasi lain yang memakai proyek Supabase yang sama.</li>
        <li>Kamu bisa mengubah atau menghapus profil kapan saja, dan menghapus semua data aplikasi ini dari Pengaturan. Akun login bersama tidak ikut terhapus, sehingga aplikasi lain tetap berjalan.</li>
        <li>Kunci API dan kredensial layanan hanya ada di server dan tidak pernah dikirim ke browser.</li>
      </ul>
    </main>
  );
}
