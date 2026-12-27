# Sumber aturan dan daftar cek (D9)

Setiap angka di `packages/engine/src/rules.ts` punya sumber. Kolom **Status** jujur soal apa yang sudah dicocokkan dengan dokumen asli. Nilai yang belum cocok diberi tanda "belum dicocokkan" di layar.

## Aturan mesin

| Aturan | Nilai | Sumber | Status |
|---|---|---|---|
| Sawah lindung (LP2B) dilarang dialihfungsikan | zona P-1 simulasi dianggap berstatus LP2B dan melanggar aturan keras | UU 41/2009 Pasal 44 ayat (1)-(3), diubah UU 6/2023 Pasal 124 angka 1, dimaknai Putusan MK 112/PUU-XXIII/2025 | terverifikasi |
| Izin di sawah lindung | batal demi hukum kecuali kepentingan umum; pejabat dapat dipidana 1-5 tahun | UU 41/2009 Pasal 50 ayat (1) dan Pasal 73 | terverifikasi |
| Sempadan sungai | bertanggul 3 m; tanpa tanggul 10 / 15 / 30 m | Permen PUPR 28/PRT/M/2015 (kriteria perkotaan) | terverifikasi |
| Sempadan sungai perdesaan | belum dipakai | Permen PUPR 28/PRT/M/2015 | belum dicocokkan |
| Jarak sempadan khusus RDTR/RTRW | tidak ada; hanya syarat bangunan (KDH 40%, tinggi 12 m) | Perbup 50/2023 Pasal 49 ayat (7) dan Lampiran IX; Perda 9/2024 Pasal 159 | terverifikasi |
| Sempadan pantai | minimal 100 m dari titik pasang tertinggi; pita ke 150 m adalah keputusan tim | Perpres 51/2016 Pasal 1 angka 2 | terverifikasi |
| KDB R-2 | 80% | Perbup 50/2023 Lampiran VI | terverifikasi |
| KDB R-3 dan R-4 | 70% | Perbup 50/2023 Lampiran VI | terverifikasi |
| KDB K-1 dan K-2 | 90% | Perbup 50/2023 Lampiran VI | terverifikasi |
| KDB P-1 | 20% | Perbup 50/2023 Lampiran VI; di luar RDTR Perda 9/2024 Pasal 147 ayat (2) huruf d | terverifikasi |
| KDB PS | 10% | Perbup 50/2023 Lampiran VI (PRD menulis Lampiran V, itu keliru) | terverifikasi |
| KDB permukiman perdesaan di luar RDTR | 60% | Perda 9/2024 Pasal 152 ayat (3) huruf d | terverifikasi |
| KDB industri di luar RDTR | 60% | Perda 9/2024 Pasal 150 huruf d | terverifikasi |
| KDB di luar poligon zona | 60% sebagai pembanding kasar | Perda 9/2024 Pasal 150 dan 152 | keputusan tim, zona sebenarnya tidak diketahui |
| KDB zona rawan banjir RB-1 | 70% | **tidak ada di PRD maupun RDTR**; Lampiran IX hanya menambah KDH 10% di rawan banjir tinggi | berlabel `nilai_contoh` |
| Toleransi KDB izin vs terukur | 10 poin | keputusan tim | keputusan |
| Skor | `R = 35z + 30s + 20p + 15k`, ambang 40 | PRD 6.3 | keputusan tim |

### Catatan soal sawah lindung

- **Tidak semua zona P-1 adalah LP2B.** Di RDTR, LP2B hanya 35,61 ha (SWP D Blok D.2 dan D.3). Di P-1 yang bukan LP2B atau LSD, bangunan masih bisa diizinkan dengan syarat B4 (Lampiran V), dan RTRW mengizinkan rumah tinggal tunggal di luar LP2B (Pasal 147 ayat (2) huruf b). Karena itu poligon P-1 di aplikasi diberi nama "berstatus LP2B".
- **Pasal 44 ayat (2) sudah berubah.** UU 6/2023 menambahkan Proyek Strategis Nasional sebagai pengecualian. Putusan MK 112/PUU-XXIII/2025, diucapkan 22 Desember 2026, mewajibkan lahan pengganti yang setara ([salinan putusan](https://peraturan.bpk.go.id/DownloadUjiMateri/270/putusan_mkri_112_PUU-XXIII_2025.pdf)).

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

Sebagian berita dibaca lewat ringkasan hasil pencarian: buka ulang tautannya sebelum dikutip di proposal. Sampai itu dilakukan, sumber simulator di layar bertanda "belum dicocokkan" (`packages/engine/src/sawah.ts`).

## Yang masih harus dikerjakan manusia (D9)

- [x] Cocokkan aturan dengan PDF asli (25 Des 2026): UU 41/2009, Perpres 51/2016, Perbup 50/2023, Perda 9/2024.
- [x] Pasal sempadan pantai: Perpres 51/2016 Pasal 1 angka 2.
- [x] Jarak sempadan khusus: RDTR dan RTRW tidak menetapkan angka sendiri.
- [x] Zona PS diturunkan dari aturan keras menjadi Perlu Verifikasi, karena Lampiran V mengizinkan hunian dengan syarat B5 (keputusan Danar, 25 Des 2026). KDB di atas 10% tetap melanggar.
- [ ] Baca lampiran Perda Kabupaten Indramayu 1/2025 mulai halaman 52 untuk tarif PBG. Sampai terbaca, F10 tidak ditampilkan.
- [x] Tautan `DASAR.retribusi` langsung ke Perda 1/2025 di peraturan.bpk.go.id (27 Des 2026).
- [ ] Jalankan ulang skrip hujan rencana di koordinat Indramayu bila F9 dikerjakan (belum ada kode F9).
- [ ] Cari poligon LP2B resmi (belum ditemukan versi terbuka). Bila ada, ganti poligon P-1 di `scripts/build-zona.ts`.
- [ ] Verifikasi asumsi atribut sungai (kedalaman, tanggul) pada ruas yang dipakai demo. Tepi air dari poligon OSM belum tentu sama dengan tepi palung di lapangan.

## Data spasial

| Data | Sumber | Sifat |
|---|---|---|
| Sungai, garis pantai, pusat kecamatan | OpenStreetMap contributors (ODbL), diambil lewat Overpass, disederhanakan | asli, disederhanakan |
| Jarak garis tengah ke tepi sungai (offset) | median terukur dari poligon permukaan air OpenStreetMap per ruas (`offset_sumber: osm`): Cimanuk 27-40 m, Kali Eretan 16 m. Ruas tanpa poligon air memakai asumsi 2-3 m (`offset_sumber: asumsi`) | terukur sebagian, sisanya **simulasi** |
| Batas kabupaten | OpenStreetMap contributors (ODbL), disederhanakan `scripts/build-batas.mjs`; hanya untuk menolak titik di luar Indramayu, bukan batas resmi | asli, disederhanakan |
| Nama desa dan kecamatan untuk pencarian (`tempat.json`) | OpenStreetMap contributors (ODbL); titik Arahan, Cantigi, Kedokan Bunder, Losarang, dan Terisi dari Wikipedia bahasa Indonesia (CC BY-SA) karena belum ada di OSM | asli, titik perkiraan pusat |
| Kedalaman dan tanggul sungai | asumsi per jenis alur di `scripts/build-data.mjs` | **simulasi** |
| Poligon zona dan sawah lindung | digambar tim di `scripts/build-zona.ts` | **simulasi** |
| Izin, proyek, laporan awal | rekaan tim di `scripts/build-seed.mts` | **simulasi** |
