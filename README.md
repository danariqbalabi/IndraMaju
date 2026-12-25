# IndraMaju

**Cek dulu tanahnya, sebelum sawahnya hilang.**

IndraMaju adalah platform web untuk mengecek apakah sebuah lokasi di Indramayu boleh dibangun. Pengguna memilih titik di peta, lalu mesin aturan memeriksa empat hal: sawah lindung dan zona, sempadan sungai, sempadan pantai, serta kepadatan bangunan (KDB). Setiap hasil menyebut rumus dan pasalnya. Laporan warga dan jawaban instansi tercatat di log yang perubahannya bisa dideteksi.

Karya untuk **IT Competition 2026, cabang Web Development** (HIMATIF Politeknik Negeri Indramayu), subtema **Pelayanan Publik**.

- Produk: [docs/PRD-IndraMaju.pdf](docs/PRD-IndraMaju.pdf)
- Desain: [docs/Brief-Desain-IndraMaju.pdf](docs/Brief-Desain-IndraMaju.pdf)

## Yang bisa dilakukan

| | Fitur | Prioritas |
|---|---|---|
| F1 | Peta cek lokasi (dua area demo: perkotaan Indramayu dan pesisir Kandanghaur) | P0 |
| F2 | Mesin empat pemeriksaan: status, skor risiko 0-100, empat baris hasil | P0 |
| F3 | Simulator sawah hilang: luas sawah menjadi gabah, beras, dan jumlah orang | P0 |
| F4 | Izin janggal: izin aktif yang bertentangan dengan aturan | P0 |
| F5 | Lapor, lacak, dan hak jawab dengan kode lacak | P0 |
| F6 | Log audit berantai, titik simpan bertanda tangan, data terbuka CSV | P0 |
| F7 | Pra-cek izin yang dimulai dari status sawah | P0 |
| F8 | Kinerja instansi | P1 |

Status ditentukan **aturan tertulis di kode**, tidak pernah oleh AI. Bahasanya selalu "indikasi yang perlu diverifikasi instansi", bukan putusan hukum.

## Memasang dari nol

Butuh Node.js 20 atau lebih baru.

```bash
git clone https://github.com/danariqbalabi/IndraMaju.git
cd IndraMaju
npm install
npm test            # 103 tes: mesin aturan, simulator, data contoh, server, dan SQL di Postgres
npm run lint
npm run build
npm run dev --workspace @indramaju/web     # http://localhost:3000
```

Tanpa Supabase pun, mesin aturan, peta, dan simulator sudah jalan di browser karena memakai data di `public/data`. Fitur yang menyimpan data (lapor, hak jawab, log) butuh Supabase.

### Menyalakan penyimpanan (Supabase)

1. Buat proyek Supabase baru.
2. Di SQL editor jalankan berurutan: `supabase/migrations/20261225000000_skema_awal.sql`, `supabase/migrations/20261225010000_rantai_dan_batas.sql`, `supabase/migrations/20261226000000_moderasi_dan_kunci_status.sql`, lalu `supabase/seed.sql`.
3. Salin `.env.example` menjadi `.env` dan isi nilainya (petunjuk ada di berkasnya). Kunci penanda tangan dibuat dengan `npm run keygen`.
4. Di Vercel, masukkan variabel yang sama. Cron harian di `apps/web/vercel.json` memanggil `/api/audit/checkpoint`.
5. Uji end to end: `node --env-file=.env --import tsx scripts/smoke-test.mts` (tambah `--tulis` untuk uji tulis; data uji dihapus lagi).

### Mengembalikan data demo

Peran demo terbuka untuk siapa saja, jadi kasus contoh bisa ditutup pengunjung. Untuk kembali ke kondisi awal, jalankan seluruh isi `supabase/reset-demo.sql` di SQL editor. Semua laporan, keputusan, log, dan titik simpan di database dihapus lalu diisi ulang. Titik simpan lama di branch `audit-anchors` tidak dihapus, jadi reset tetap terlihat dari luar.

### Membangun ulang data

Data di `public/data` sudah ikut di repo. Untuk membuatnya lagi:

```bash
npm run data:osm      # ambil sungai, garis pantai, pusat kecamatan dari OpenStreetMap (butuh internet)
npm run data:build    # GeoJSON ringan, zona simulasi, lima kasus contoh, supabase/seed.sql dan reset-demo.sql
```

`data:build` berhenti dengan galat bila kasus A sampai E menghasilkan status yang berbeda dari tabel PRD bagian 7.

## Isi repo

```
apps/web          Next.js: halaman dan route API (tipis, memanggil packages/server)
packages/engine   mesin aturan TypeScript murni + simulator sawah + verifikasi log (diuji)
packages/server   handler API, rantai log, checkpoint, rate limit, privasi foto
supabase/         migrasi dan data contoh
public/data       sungai, garis pantai, zona simulasi, kasus contoh
scripts/          pengambil data OSM, pembangun data, kunci, smoke test
audit-anchors/    titik simpan log audit yang ditandatangani (diterbitkan ke branch audit-anchors)
docs/             PRD, brief desain, API, sumber aturan, keputusan
```

Mesin aturan berjalan di browser agar cepat dan bisa diperiksa siapa saja. Server hanya menyimpan data, menjaga rantai log, dan menandatangani titik simpan.

## Aturan yang dipakai

Angka ada di [packages/engine/src/rules.ts](packages/engine/src/rules.ts), sumbernya di [docs/SUMBER-ATURAN.md](docs/SUMBER-ATURAN.md).

- **Zona**: sawah lindung melanggar aturan keras (UU 41/2009 Pasal 44 dan 50); perlindungan setempat selalu perlu verifikasi karena hunian di sana bersyarat (Perbup 50/2023 Lampiran V).
- **Sempadan sungai**: bertanggul 3 m; tanpa tanggul 10, 15, atau 30 m menurut kedalaman (Permen PUPR 28/PRT/M/2015, kriteria perkotaan).
- **Sempadan pantai**: minimal 100 m dari titik pasang tertinggi (Perpres 51/2016 Pasal 1 angka 2).
- **KDB**: luas tapak dibagi luas lahan, dibanding batas zona (RDTR Perbup 50/2023; RTRW Perda 9/2024 di luar RDTR).
- **Skor**: `R = 35z + 30s + 20p + 15k`. Status: aturan keras dilanggar tanpa izin aktif → Indikasi Pelanggaran; dengan izin aktif → Indikasi Maladministrasi Perizinan; skor ≥ 40 atau belum ada izin → Perlu Verifikasi; selain itu Patuh.
- **Simulator sawah**: 1.583.262 ton GKG / 124.517 ha = 12,72 ton gabah per ha; × 0,576 = 7,33 ton beras; / 92,4 kg per orang = 79 orang per ha.

## Batasan yang harus diketahui

- **Poligon sawah lindung adalah simulasi.** Poligon LP2B resmi belum ditemukan dalam versi terbuka. Aturannya asli, poligonnya digambar tim, dan formatnya GeoJSON sehingga data resmi tinggal dimasukkan. Layar selalu memuat banner "Dataset simulasi".
- **Di luar poligon zona**, layar menulis "belum terpetakan", bukan aman. KDB-nya dibandingkan dengan batas RTRW 60% sebagai indikasi kasar.
- **Nilai bertanda "cek"** di layar belum dicocokkan dengan dokumen aslinya. Yang tersisa: tarif retribusi dan data simulator sawah.
- **Garis pantai dari OpenStreetMap bukan garis pasang tertinggi.** Hasil sempadan pantai selalu berlabel indikasi kasar.
- **Kedalaman dan tanggul sungai adalah asumsi simulasi** per jenis alur, karena OpenStreetMap tidak memuatnya. Lebar sungai diukur dari poligon air OpenStreetMap bila ada (Cimanuk, Kali Eretan, dan lainnya); ruas tanpa poligon memakai asumsi yang disebut di hasil cek, jadi jaraknya bisa meleset di sungai yang lebar.
- **Kecamatan:** OpenStreetMap hanya punya 5 dari 31 batas kecamatan Indramayu, jadi aplikasi memakai titik pusat kecamatan.
- **Proyek, izin, dan laporan awal adalah rekaan**, koordinatnya digeser, tanpa nama pengembang atau warga.
- **Tarif retribusi PBG tidak ditampilkan** sampai lampiran Perda 1/2025 terbaca; layar hanya menulis "Tarif resmi mengikuti Perda Kabupaten Indramayu".
- **Log audit** hanya terlindungi sampai titik simpan terakhir. Entri setelahnya sudah berantai tetapi belum tertanda tangan.
- **Peran demo terbuka untuk siapa saja**, jadi peran Dinas hanya bisa memoderasi foto dan keterangan yang dikirim dari perangkat yang sama. Kiriman lain dan dokumen hak jawab diperiksa tim lewat dasbor Supabase sebelum tampil.
- Libur nasional belum dihitung pada tenggat 5 hari kerja.
- Tidak terhubung ke SIMBG, OSS, atau basis data BPN, dan tidak memberi putusan hukum.

## Log audit dan kunci

Setiap perubahan status dirantai dengan hash SHA-256 (JCS). Server menandatangani kepala rantai dengan Ed25519 lalu menerbitkannya ke folder `audit-anchors/` di branch `audit-anchors` repo ini. Yang gagal terbit dicoba lagi pada panggilan berikutnya. Browser memverifikasi dengan kunci publik di bawah ini, bukan kunci yang dikirim server.

Kunci publik checkpoint:

```
30e0f108d1b4273a10f5a1b8fb4f34123371011856c110f3033481cd4c5c8210
```

Kunci privat hanya ada di variabel lingkungan Vercel dan penyimpanan tim.

## Pemakaian AI

Asisten pemrograman AI (Claude Code) dipakai untuk membantu menulis kode, tes, dan dokumen. Seluruh keputusan produk, aturan, dan angka ditetapkan tim, dan setiap anggota bisa menjelaskan mesin aturan, simulator, dan log audit. AI tidak pernah menentukan status kepatuhan di dalam aplikasi.

## Status frontend

Tampilan di cabang `frontend` masih sketsa lo-fi abu-abu. Cara membacanya, pembagian tugas, dan warna dari brief ada di [docs/SKETSA-LOFI.md](docs/SKETSA-LOFI.md).

## Tim

Danar (backend), Kwien (frontend), Universitas Indonesia.

## Lisensi data

Garis sungai dan pantai: OpenStreetMap contributors, ODbL. Data contoh dan ekspor CSV: CC BY 4.0.
