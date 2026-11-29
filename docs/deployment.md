# Setup & deployment

## 1. Local development
```bash
npm install
cp .env.example .env.local     # fill what you have; everything is optional
npm run dev                    # http://localhost:3000
npm test                       # unit + RLS integration tests (no network needed)
```
Without Supabase variables the dashboard runs in **demo mode** (fictional profiles, read-only).

## 2. Supabase (aman berbagi proyek dengan aplikasi lain)
Aplikasi ini **tidak menyentuh** tabel atau trigger aplikasi lain:
* semua tabel, fungsi, dan policy ada di schema sendiri **`birth_intel`** (tidak ada objek di `public`);
* **tidak ada trigger** pada `auth.users` — baris profil dibuat oleh aplikasi saat login pertama;
* cookie sesi memakai nama sendiri (`sb-birth-intel-auth`), sehingga tidak bentrok dengan aplikasi lain di domain yang sama;
* "Hapus data saya" hanya menghapus data di `birth_intel`; akun login bersama tetap ada.

Langkah:
1. Pakai proyek yang sudah ada (atau buat baru) → salin *Project URL*, *anon key*, *service_role key* ke env.
2. Jalankan `supabase/migrations/20261128000001_init.sql` lalu `supabase/seed.sql` di SQL Editor
   (atau `supabase db push`). Skrip hanya membuat schema `birth_intel`.
3. **Project Settings → Data API → Exposed schemas**: tambahkan `birth_intel` (biarkan schema lain tetap).
4. Auth → Providers → **Google**: aktifkan dengan OAuth client dari Google Cloud
   (Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`). Jika aplikasi lain sudah
   memakai Google login, cukup tambahkan URL aplikasi ini di langkah 5.
5. Auth → URL configuration → Redirect URLs: tambahkan `https://<domain>/auth/callback`
   dan `http://localhost:3000/auth/callback` (jangan hapus URL aplikasi lain).
6. Admin: isi `ADMIN_EMAILS=email@kamu.com` di env, lalu masuk — akun otomatis menjadi admin.
   Panel admin ada di **`https://<domain>/admin`**. Admin bisa menambah admin lain dari halaman Pengguna.

## 3. Google Cloud (optional)
* OAuth consent screen + OAuth client (Web) for Google sign-in.
* Enable **Places API (New)** and **Time Zone API**; create a server key restricted to those
  APIs → `GOOGLE_MAPS_SERVER_KEY`. Billing account required.
* Gemini: create a key in Google AI Studio → `GEMINI_API_KEY`.

## 4. Vercel
1. Import the GitHub repository; framework preset Next.js.
2. Add all variables from `.env.example` (Production + Preview). Set `NEXT_PUBLIC_APP_URL`.
3. `vercel.json` schedules `/api/cron/maintenance` daily; set `CRON_SECRET` (Vercel sends it as
   `Authorization: Bearer`).
4. Function max duration is 60 s per step. Hobby is fine for a free, non-commercial deployment.

## 5. Verification checklist
- `npm test` green; `npm run build` green.
- Masuk dengan Google (email ada di ADMIN_EMAILS) → buka `/admin` → status integrasi hijau.
- Buat profil → halaman profil menampilkan Kesimpulan & tombol "Bagikan ke Story".
- Generate report → steps progress → completed.
- Bagikan ke Story → PNG Story/Post/Persegi terunduh (atau menu bagikan terbuka di HP).
- `curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/maintenance`.
