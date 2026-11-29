# Urip — Simulasi Hidup Nusantara

Game web simulasi kehidupan dengan kearifan lokal Indonesia. Satu ketukan **+1 Tahun** = satu tahun hidup.

- Lahir di keluarga Jawa, Sunda, Batak, Minang, Bugis, Bali, Betawi, atau Tionghoa-Indonesia. Nama mengikuti adat: urutan kelahiran Bali (Wayan, Made, Nyoman, Ketut), marga Batak, dan seterusnya.
- Weton dan neptu dihitung dari tanggal lahir. Bisa juga cek "weton jodoh" (ditampilkan sebagai tradisi, bukan kepastian).
- Sekolah SD → SMP → SMA/SMK, lalu kuliah (PTN/swasta, beasiswa KIP), BLK, atau merantau.
- Kerja: ojol, guru honorer, ASN lewat seleksi, programmer, pekerja migran, kreator konten, dan lainnya. Ada lembur, naik jabatan, PHK, THR, dan pensiun.
- Relasi: orang tua, saudara, teman, gebetan, ta'aruf, lamaran dengan adat masing-masing suku (uang panai, sinamot, seserahan, baralek…), anak, cucu.
- Kejadian acak: lomba 17-an, sunatan, tawuran, KKN, "mama minta pulsa", pinjol, kondangan, "kapan nikah?", banjir, gempa, viral, arisan, dan lainnya.
- Harta: motor, mobil, emas, tanah, rumah, warung kopi, kos-kosan, kredit dengan DP 20%.

## Menjalankan

Tidak perlu build. Situs ini statis (HTML, CSS, dan JavaScript modules).

```bash
python3 -m http.server 5173   # lalu buka http://localhost:5173
```

Deploy: upload folder ini ke hosting statis mana pun, misalnya Vercel (Framework preset: **Other**, tanpa build command), Netlify, atau GitHub Pages.

## Tes

```bash
npm test                        # mensimulasikan ratusan kehidupan acak lewat mesin game
node tests/play.e2e.mjs         # memainkan satu kehidupan penuh di browser (butuh server di port 5173)
```

## Struktur

- `js/data.js` — suku, nama, kota, adat pernikahan, pekerjaan, jurusan, aset, weton
- `js/events.js` — kejadian acak beserta pilihannya
- `js/engine.js` — aturan permainan (tanpa DOM, bisa dites di Node)
- `js/ui.js` — tampilan dan penyimpanan otomatis di `localStorage`

Semua tokoh dan kejadian fiktif.
