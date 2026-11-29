import { SectionHeading } from "@/components/ui/misc";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("Privasi", "Privacy") };
}

export default async function Privacy() {
  const { t } = await getT();
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-ink-2 md:px-6">
      <SectionHeading eyebrow={t("Privasi", "Privacy")} title={t("Data kelahiranmu tetap milikmu", "Your birth data stays yours")} />
      <ul className="glass list-disc space-y-3 rounded-3xl border p-6 pl-10">
        <li>{t("Profil kelahiran, perhitungan, dan laporan bersifat privat dan dilindungi row-level security PostgreSQL: hanya akunmu yang bisa membacanya.", "Birth profiles, calculations and reports are private and protected by PostgreSQL row-level security: only your account can read them.")}</li>
        <li>{t("Kalkulator gratis tidak menyimpan apa pun.", "The free calculator stores nothing.")}</li>
        <li>{t("Atribut sensitif tidak pernah ditebak dari nama atau tempat lahir. Jenis kelamin opsional dan hanya dipakai metode yang rumus tradisionalnya membutuhkan.", "Sensitive attributes are never inferred from a name or birthplace. Sex is optional and only used by methods whose traditional formula requires it.")}</li>
        <li>{t("Kartu Story hanya memuat gambaran karakter (arketipe, dimensi sifat, kata kunci). Tanggal, jam, tempat lahir, zodiak, shio, weton, dan nama lengkap tidak pernah dicetak, sehingga tanggal lahirmu tidak bisa ditebak dari gambar. Gambar dibuat saat diminta dan tidak disimpan.", "Story cards contain only the character portrait (archetype, trait dimensions, keywords). Birth date, time, place, zodiac, Chinese animal, weton and full name are never printed, so your birthday cannot be guessed from the image. Images are generated on request and not stored.")}</li>
        <li>{t("Bila AI diaktifkan, yang dikirim ke penyedia AI pilihanmu adalah hasil perhitungan — bukan email atau id akunmu.", "When AI is enabled, only calculation results are sent to your chosen AI provider — never your email or account id.")}</li>
        <li>{t("Data aplikasi ini disimpan di schema database tersendiri", "This app's data lives in its own database schema")} (<code>birth_intel</code>), {t("terpisah dari aplikasi lain yang memakai proyek Supabase yang sama.", "separate from other apps using the same Supabase project.")}</li>
        <li>{t("Kamu bisa mengubah atau menghapus profil kapan saja, dan menghapus semua data aplikasi ini dari Pengaturan. Akun login bersama tidak ikut terhapus, sehingga aplikasi lain tetap berjalan.", "You can edit or delete profiles at any time, and delete all of this app's data from Settings. The shared login account is not deleted, so other apps keep working.")}</li>
        <li>{t("Kunci API dan kredensial layanan hanya ada di server dan tidak pernah dikirim ke browser.", "API keys and service credentials live only on the server and are never sent to the browser.")}</li>
      </ul>
    </main>
  );
}
