# IndraMaju

**Cek dulu tanahnya, sebelum sawahnya hilang.**

[![CI](https://github.com/danariqbalabi/IndraMaju/actions/workflows/ci.yml/badge.svg)](https://github.com/danariqbalabi/IndraMaju/actions/workflows/ci.yml)

**Buka aplikasinya: [indramaju.vercel.app](https://indramaju.vercel.app)** (tanpa akun)

![Halaman depan IndraMaju](apps/web/src/app/opengraph-image.jpg)

IndraMaju membantu warga Indramayu mengecek apakah sebuah tanah boleh dibangun. Pilih titik di peta, lalu aplikasi memeriksa empat hal: sawah lindung dan zona, jarak ke sungai, jarak ke pantai, dan kepadatan bangunan. Setiap hasil menyebut hitungan dan pasalnya. Bangunan yang mencurigakan bisa dilaporkan, dan setiap keputusan dinas tercatat di log yang perubahannya ketahuan.

Karya untuk **IT Competition 2026, cabang Web Development** (HIMATIF Politeknik Negeri Indramayu), subtema **Pelayanan Publik**.

## Coba dalam tiga menit

1. **Cek tanah.** Buka [Proyek A](https://indramaju.vercel.app/peta?proyek=a), klaster rumah di atas sawah lindung. Lihat empat hasil ceknya dan pasal yang dipakai.
2. **Lapor.** Kirim laporan di [halaman Lapor](https://indramaju.vercel.app/lapor), lalu simpan kode laporannya.
3. **Jadi petugas.** Dari layar sesudah melapor, coba peran Dinas: periksa laporanmu dan putuskan. Keputusannya muncul di halaman laporan.
4. **Uji catatannya.** Di [Catatan keputusan](https://indramaju.vercel.app/integritas), ubah satu catatan dan lihat rantainya putus.

Semua bangunan, izin, dan laporan awal adalah data simulasi.

## Fitur

| | Fitur | Halaman |
|---|---|---|
| F1 | Peta cek tanah, dengan area demo perkotaan Indramayu dan pesisir Kandanghaur | `/peta` |
| F2 | Mesin empat pemeriksaan: status, skor risiko 0-100, alasan dan pasalnya | `/peta` |
| F3 | Hitung sawah hilang: luas sawah menjadi gabah, beras, dan jumlah orang | `/simulator` |
| F4 | Izin janggal: izin aktif yang bertentangan dengan aturan | `/izin-janggal` |
| F5 | Lapor, lacak dengan kode, dan hak jawab pemilik | `/lapor`, `/lacak`, `/portal` |
| F6 | Log keputusan berantai, titik simpan bertanda tangan, data terbuka CSV | `/integritas`, `/data` |
| F7 | Cek syarat izin sebelum mengajukan, dimulai dari status sawah | `/pra-cek` |
| F8 | Rapor kecepatan dinas menanggapi laporan | `/instansi` |
| | Cara pakai untuk warga, pengembang, dan dinas | `/panduan` |

Status ditentukan **aturan tertulis di kode**, tidak pernah oleh AI. Hasilnya dugaan yang perlu diperiksa dinas, bukan putusan hukum.

## Menjalankan di komputer sendiri

Butuh Node.js 20 atau lebih baru.

```bash
git clone https://github.com/danariqbalabi/IndraMaju.git
cd IndraMaju
npm install
npm run dev --workspace @indramaju/web     # http://localhost:3000
```

Tanpa Supabase, cek titik di peta, syarat izin, dan hitung sawah sudah jalan karena datanya ikut di repo. Daftar bangunan contoh, laporan, hak jawab, dan log butuh Supabase.

Pemeriksaan yang juga dijalankan CI:

```bash
npm run lint
npm run build
npm test            # 111 tes: mesin aturan, simulator, data, server, dan SQL di Postgres
```

<details>
<summary><b>Menyalakan penyimpanan (Supabase)</b></summary>

1. Buat proyek Supabase baru.
2. Di SQL editor, jalankan berurutan:
   1. `supabase/migrations/20261225000000_skema_awal.sql`
   2. `supabase/migrations/20261225010000_rantai_dan_batas.sql`
   3. `supabase/migrations/20261226000000_moderasi_dan_kunci_status.sql`
   4. `supabase/seed.sql`
3. Salin `.env.example` menjadi `.env` di akar repo dan isi nilainya; petunjuknya ada di berkas itu. Kunci penanda tangan dibuat dengan `npm run keygen`.
4. Di Vercel, masukkan variabel yang sama. Cron harian di `apps/web/vercel.json` memanggil `/api/audit/checkpoint`.
5. Uji dari ujung ke ujung: `node --env-file=.env --import tsx scripts/smoke-test.mts`. Tambahkan `--tulis` untuk uji tulis; data ujinya dihapus lagi.

</details>

<details>
<summary><b>Mengembalikan data demo</b></summary>

Peran demo terbuka untuk siapa saja, jadi kasus contoh bisa ditutup pengunjung. Untuk kembali ke kondisi awal, jalankan seluruh isi `supabase/reset-demo.sql` di SQL editor. Semua laporan, keputusan, log, dan titik simpan di database dihapus lalu diisi ulang.

Titik simpan lama di branch `audit-anchors` tidak dihapus, jadi reset tetap terlihat dari luar. Panggil `/api/audit/checkpoint` sekali lagi sesudahnya supaya log yang baru ikut disegel.

</details>

<details>
<summary><b>Membangun ulang data peta</b></summary>

Data di `public/data` sudah ikut di repo. Untuk membuatnya lagi:

```bash
npm run data:osm      # ambil sungai, pantai, kecamatan, dan nama desa dari OpenStreetMap (butuh internet)
npm run data:build    # GeoJSON ringan, zona simulasi, lima kasus contoh, supabase/seed.sql dan reset-demo.sql
```

`data:build` berhenti dengan galat bila kasus A sampai E menghasilkan status yang berbeda dari tabel PRD bagian 7. Batas kabupaten dibuat terpisah dengan `node scripts/build-batas.mjs`.

</details>

## Isi repo

```
apps/web          Next.js: halaman dan route API (tipis, memanggil packages/server)
packages/engine   mesin aturan TypeScript murni, simulator sawah, verifikasi log
packages/server   handler API, rantai log, titik simpan, batas kirim, privasi foto
supabase/         migrasi, data contoh, dan reset demo
public/data       sungai, garis pantai, nama tempat, zona simulasi, kasus contoh
scripts/          pengambil data OSM, pembangun data, kunci, smoke test
docs/             dokumen di bawah ini
```

Mesin aturan berjalan di browser supaya cepat dan bisa diperiksa siapa saja. Server menyimpan data, menghitung ulang hasil cek laporan, menjaga rantai log, dan menandatangani titik simpan.

| Dokumen | Isi |
|---|---|
| [PRD](docs/PRD-IndraMaju.pdf) | masalah, pengguna, dan ruang lingkup produk |
| [Brief desain](docs/Brief-Desain-IndraMaju.pdf) dan [DESAIN.md](docs/DESAIN.md) | arah tampilan, yang berubah dari brief, dan peta berkas frontend |
| [API.md](docs/API.md) | semua endpoint, batas, dan bentuk galat |
| [SUMBER-ATURAN.md](docs/SUMBER-ATURAN.md) | sumber setiap angka dan data, serta yang belum dicocokkan |
| [DECISIONS.md](docs/DECISIONS.md) | keputusan teknis dan alasannya |

## Aturan yang dipakai

Angkanya ada di [packages/engine/src/rules.ts](packages/engine/src/rules.ts).

| Pemeriksaan | Aturan | Dasar |
|---|---|---|
| Sawah lindung | tidak boleh jadi bangunan | UU 41/2009 Pasal 44 dan 50 |
| Perlindungan setempat | selalu perlu diperiksa, karena hunian di sana bersyarat | Perbup 50/2023 Lampiran V |
| Jarak ke sungai | bertanggul 3 m; tanpa tanggul 10, 15, atau 30 m menurut kedalaman | Permen PUPR 28/PRT/M/2015, kriteria perkotaan |
| Jarak ke pantai | minimal 100 m dari titik pasang tertinggi | Perpres 51/2016 Pasal 1 angka 2 |
| Kepadatan (KDB) | luas tapak dibagi luas lahan, dibanding batas zona | RDTR Perbup 50/2023; RTRW Perda 9/2024 di luar RDTR |

**Skor risiko:** `R = 35z + 30s + 20p + 15k` (zona, sungai, pantai, kepadatan).

| Keadaan | Status resmi | Tulisan di layar |
|---|---|---|
| Aturan keras dilanggar, tanpa izin aktif | Indikasi Pelanggaran | Diduga melanggar |
| Aturan keras dilanggar, izinnya aktif | Indikasi Maladministrasi Perizinan | Izinnya janggal |
| Skor 40 ke atas, atau belum ada izin | Perlu Verifikasi | Perlu dicek lagi |
| Selain itu | Patuh | Sesuai aturan |

**Hitung sawah:** 1.583.262 ton gabah / 124.517 ha = 12,72 ton per ha; × 0,576 = 7,33 ton beras; / 92,4 kg per orang = 79 orang per ha per tahun.

## Batasan yang harus diketahui

**Data**

- **Poligon sawah lindung adalah simulasi.** Poligon LP2B resmi belum ditemukan dalam versi terbuka. Aturannya asli, poligonnya digambar tim. Formatnya GeoJSON, jadi data resmi tinggal dimasukkan.
- **Proyek, izin, dan laporan awal adalah rekaan**, koordinatnya digeser, tanpa nama pengembang atau warga.
- **Di luar poligon zona, hasilnya tidak pernah "aman".** Layar menulis bahwa jenis lahannya belum ada di data dan tidak memberi angka risiko. Kepadatannya dibandingkan dengan batas RTRW 60% sebagai perkiraan kasar.
- **Garis pantai OpenStreetMap bukan garis pasang tertinggi**, jadi hasil jarak pantai selalu perkiraan kasar.
- **Kedalaman dan tanggul sungai adalah asumsi** per jenis alur. Lebar sungai diukur dari poligon air OpenStreetMap bila ada (Cimanuk, Kali Eretan, dan lainnya). Ruas lain memakai asumsi, jadi jaraknya bisa meleset di sungai yang lebar.
- **Kecamatan ditentukan dari titik pusat terdekat**, karena OpenStreetMap hanya punya 5 dari 31 batas kecamatan Indramayu.
- **Tanda "belum dicocokkan"** di layar berarti angkanya belum dibandingkan dengan dokumen asli. Yang tersisa: tarif retribusi dan data hitung sawah.
- **Tarif retribusi PBG tidak ditampilkan** sampai lampiran Perda 1/2025 terbaca.

**Sistem**

- **Peran demo terbuka untuk siapa saja.** Karena itu, peran Dinas hanya bisa membuka foto dan cerita yang dikirim dari perangkat yang sama. Kiriman lain dan dokumen hak jawab diperiksa tim lewat dasbor Supabase sebelum tampil.
- **Log hanya terlindungi sampai titik simpan terakhir.** Catatan sesudahnya sudah berantai tetapi belum bertanda tangan.
- Pencarian jalan dan alamat memakai layanan publik Photon. Nama desa dan kecamatan disimpan di aplikasi, jadi tetap ketemu saat Photon mati.
- Libur nasional belum dihitung pada tenggat 5 hari kerja.
- Tidak terhubung ke SIMBG, OSS, atau basis data BPN.

## Log keputusan dan kunci

Setiap perubahan status dirantai dengan hash SHA-256 (JCS). Server menandatangani ujung rantai dengan Ed25519, lalu menerbitkannya ke [branch `audit-anchors`](https://github.com/danariqbalabi/IndraMaju/tree/audit-anchors/audit-anchors). Yang gagal terbit dicoba lagi pada panggilan berikutnya. Browser memverifikasi dengan kunci publik yang tertanam di kode, bukan kunci kiriman server:

```
30e0f108d1b4273a10f5a1b8fb4f34123371011856c110f3033481cd4c5c8210
```

Kunci privat hanya ada di variabel lingkungan Vercel dan penyimpanan tim.

## Pemakaian AI

Asisten pemrograman AI (Claude Code) dipakai untuk membantu menulis kode, tes, dan dokumen. Seluruh keputusan produk, aturan, dan angka ditetapkan tim, dan setiap anggota bisa menjelaskan mesin aturan, simulator, dan log keputusan. AI tidak pernah menentukan status di dalam aplikasi.

## Tim dan lisensi data

Danar (backend) dan Kwien (frontend), Universitas Indonesia.

Sungai, garis pantai, batas kabupaten, dan nama tempat: OpenStreetMap contributors, ODbL; lima titik kecamatan dari Wikipedia bahasa Indonesia, CC BY-SA. Data contoh dan ekspor CSV: CC BY 4.0.
