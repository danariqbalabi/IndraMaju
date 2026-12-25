# Sumber aturan dan daftar cek (D9)

Setiap angka di `packages/engine/src/rules.ts` punya sumber. Kolom **Status** jujur soal apa yang sudah dicocokkan dengan dokumen asli. PRD bagian 6 menyebut nilai bertanda cek belum boleh tampil sebagai fakta, dan sebagian lain sudah terbaca lewat ekstraksi teks tetapi perlu dicocokkan sekali lagi dengan PDF asli.

## Aturan mesin

| Aturan | Nilai | Sumber | Status |
|---|---|---|---|
| Sawah lindung dilarang dibangun | zona P-1 melanggar aturan keras | UU 41/2009 Pasal 44 (alih fungsi hanya untuk kepentingan umum) | dari PRD, cocokkan PDF |
| Izin di sawah lindung | batal demi hukum kecuali kepentingan umum; pejabat dapat dipidana | UU 41/2009 Pasal 50 dan 73 | dari PRD, cocokkan PDF |
| Sempadan sungai | bertanggul 3 m; tanpa tanggul 10 / 15 / 30 m | Permen PUPR 28/PRT/M/2015 (kriteria perkotaan) | terverifikasi (dari karya sebelumnya) |
| Sempadan sungai perdesaan dan jarak khusus RDTR | belum dipakai | Lampiran Perbup 50/2023 | **cek**: buka lampiran di PDF asli |
| Sempadan pantai | minimal 100 m dari titik pasang tertinggi, pita ke 150 m | Perpres 51/2016 | dari PRD, cocokkan PDF dan nomor pasal |
| KDB R-2 | 80% | Perbup 50/2023 Lampiran VI | dari PRD, cocokkan PDF |
| KDB R-3 dan R-4 | 70% | Perbup 50/2023 Lampiran VI | dari PRD, cocokkan PDF |
| KDB K-1 dan K-2 | 90% | Perbup 50/2023 Lampiran VI | dari PRD, cocokkan PDF |
| KDB P-1 | 20% | Perbup 50/2023 Lampiran V | dari PRD, cocokkan PDF |
| KDB PS | 10% | Perbup 50/2023 Lampiran V | dari PRD, cocokkan PDF |
| KDB permukiman perdesaan di luar RDTR | 60% | Perda 9/2024 Pasal 152 | dari PRD, cocokkan PDF |
| KDB industri di luar RDTR | 60% | Perda 9/2024 Pasal 150 | dari PRD, cocokkan PDF |
| KDB di luar poligon zona | 60% sebagai pembanding kasar | Perda 9/2024 Pasal 150 dan 152 | keputusan tim, zona sebenarnya tidak diketahui |
| KDB zona rawan banjir RB-1 | 70% | **tidak ada di PRD**; angka contoh demo | berlabel `nilai_contoh`, ganti bila ada sumber |
| Toleransi KDB izin vs terukur | 10 poin | keputusan tim | keputusan |
| Skor | `R = 35z + 30s + 20p + 15k`, ambang 40 | PRD 6.3 | keputusan tim |

## Simulator sawah hilang

| Angka | Nilai | Sumber |
|---|---|---|
| Produksi padi Indramayu 2025 | 1.583.262 ton GKG | BPS lewat Jabar Ekspres, 27 Okt 2026 |
| Luas baku sawah | 124.517 ha | Bisnis.com, 6 Mei 2026 |
| Produksi beras nasional 2025 | 34,69 juta ton | ringkasan data BPS |
| Produksi padi nasional 2025 | 60,21 juta ton | BPS, 2 Feb 2026 |
| Konsumsi beras | 92,4 kg per orang per tahun (data 2024) | Kementan, Buletin Konsumsi Pangan 2025 |
| Penetapan LP2B | 92.888 ha | Media Indonesia, 19 Agu 2026 |
| Prediksi sawah hilang | 1.602,73 ha (2020-2030), **prediksi**, bukan kejadian | Tirto, Jul 2025, riset BRIN, BIG, dan UI |

Sebagian berita dibaca lewat ringkasan hasil pencarian: buka ulang tautannya sebelum dikutip di proposal. Sampai itu dilakukan, sumber simulator di layar bertanda "cek" (`packages/engine/src/sawah.ts`).

## Yang masih harus dikerjakan manusia (D9)

- [ ] Cocokkan semua baris "cocokkan PDF" di atas dengan PDF asli peraturannya, lalu ubah kolom status di sini, ubah `"cek"` menjadi `"terverifikasi"` di `DASAR` ([rules.ts](../packages/engine/src/rules.ts)), dan jalankan `npm run data:build`. Tanda "cek" di layar hilang dengan sendirinya.
- [ ] Cari nomor pasal sempadan pantai di Perpres 51/2016 dan tulis di `DASAR.pantai`.
- [ ] Buka lampiran Perbup 50/2023 untuk jarak sempadan khusus, lalu putuskan apakah dipakai.
- [ ] Baca lampiran Perda Kabupaten Indramayu 1/2025 mulai halaman 52 untuk tarif PBG. Sampai terbaca, F10 tidak ditampilkan.
- [ ] Ganti tautan `DASAR.retribusi` (sekarang beranda peraturan.bpk.go.id) dengan tautan langsung ke Perda.
- [ ] Jalankan ulang skrip hujan rencana di koordinat Indramayu bila F9 dikerjakan (belum ada kode F9).
- [ ] Cari poligon LP2B resmi (belum ditemukan versi terbuka). Bila ada, ganti poligon P-1 di `scripts/build-zona.ts`.
- [ ] Verifikasi asumsi atribut sungai (kedalaman, tanggul) pada ruas yang dipakai demo.

## Data spasial

| Data | Sumber | Sifat |
|---|---|---|
| Sungai, garis pantai, pusat kecamatan | OpenStreetMap contributors (ODbL), diambil lewat Overpass, disederhanakan | asli, disederhanakan |
| Atribut sungai (kedalaman, tanggul, offset) | asumsi per jenis alur di `scripts/build-data.mjs` | **simulasi** |
| Poligon zona dan sawah lindung | digambar tim di `scripts/build-zona.ts` | **simulasi** |
| Izin, proyek, laporan awal | rekaan tim di `scripts/build-seed.mts` | **simulasi** |
