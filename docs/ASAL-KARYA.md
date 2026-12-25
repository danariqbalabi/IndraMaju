# Asal karya

IndraMaju dikembangkan dari karya tim sendiri, **SEMARuANG** (Kota Semarang, Techcomfest 2027, [github.com/danariqbalabi/SEMARuANG](https://github.com/danariqbalabi/SEMARuANG)). Dokumen ini menuliskannya terbuka sesuai PRD bagian 1 dan bagian 8, dan dilampirkan pada jawaban tertulis ke kedua panitia (D1).

## Dipakai ulang sebagai rangka

| Bagian | Isi yang dipakai ulang |
|---|---|
| Struktur repo | monorepo `apps/web`, `packages/engine`, `packages/server`, `supabase`, `scripts` |
| Log audit | rantai hash SHA-256 dengan kanonikalisasi JCS, tanda tangan Ed25519, verifikasi di browser |
| Alur kasus | laporan, kode lacak, klaster sinyal anomali, SLA 5 hari kerja, hak jawab, moderasi foto |
| Privasi | hash perangkat bergaram, hapus EXIF, batas laporan per perangkat dan per IP |
| API | rangka handler tanpa framework dan route Next.js tipis |

## Dibuat ulang untuk Indramayu

| Bagian | Semarang | Indramayu |
|---|---|---|
| Masalah | transparansi izin bangunan | sawah lindung terancam, rumah berdiri di area berisiko |
| Pemeriksaan | zona, sempadan sungai, **lereng**, KDB | **sawah lindung** dan zona, sempadan sungai, **sempadan pantai**, KDB |
| Modul baru | | simulator sawah hilang (`sawah.ts`) |
| Dibuang | hidrologi, retribusi Kota Semarang, grid lereng DEMNAS | |
| Aturan | RDTR Semarang, Perda 14/2011 | UU 41/2009, Perda 9/2024, Perbup 50/2023, Perpres 51/2016 |
| Data | sungai Babon dan sekitarnya | sungai, garis pantai, dan pusat kecamatan Indramayu dari OpenStreetMap; zona dan lima kasus baru |
| Laporan | lima jenis | enam jenis, termasuk alih fungsi sawah dan relokasi belum jelas |
| Database | proyek Supabase lama | proyek baru, skema `jarak_pantai_m` menggantikan `lereng_persen` |
| Kunci log | Ed25519 lama | **kunci baru**, `audit-anchors/` dikosongkan |
| Tampilan | tema Semarang | identitas Indramayu (tugas frontend, lihat brief desain) |

## Bukti pemisahan

- Riwayat git repo ini dimulai dari commit "import mesin dasar"; seluruh perubahan sesudahnya terlihat per tahap.
- Tes `seed.test.ts` gagal bila data memuat kata Semarang, Semaruang, nama kecamatan Semarang, atau lereng.
- Kunci penanda tangan dan titik simpan tidak dibawa dari karya lama.
