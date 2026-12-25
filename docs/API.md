# API

Handler ada di `packages/server/src/handlers.ts` (tanpa framework); route Next.js di `apps/web/src/app/api` hanya meneruskan. Tipe permintaan dan respons ada di `packages/engine/types.ts`. Galat selalu berbentuk `{ "error": "kode", "pesan": "kalimat untuk pengguna" }`.

Tanpa akun. Peran demo dikirim lewat header `x-demo-role: warga | dinas | pengembang`. Warga memberi hak jawab sebagai pemilik rumah. Peran `dinas` juga mengirim `x-device-id` (id acak perangkat) supaya foto yang belum disetujui hanya terbuka di perangkat pengirimnya. Endpoint tulis dibatasi per perangkat dan per IP (hash bergaram, IP tidak disimpan mentah).

## Baca

| Metode dan jalur | Isi |
|---|---|
| `GET /api/projects?kecamatan=` | daftar proyek contoh, diurut skor |
| `GET /api/projects/{id}` | proyek + izin + riwayat status + hak jawab |
| `GET /api/permits/flagged?kecamatan=` | izin janggal beserta alasan ("indikasi yang perlu diverifikasi instansi") |
| `GET /api/reports?status=&project_id=` | laporan publik tanpa device_hash dan tanpa foto yang belum disetujui, memuat `hasil_cek`; dengan `x-demo-role: dinas` memuat antrean dan status moderasi foto. Foto perangkat lain ditandai `foto_terkunci` |
| `GET /api/reports/{kode}` | pelacakan lewat kode lacak (`IM-XXXX-XXXX`) beserta riwayat |
| `GET /api/audit/log?from_seq=` | seluruh entri log audit, tanpa batas 1000 baris |
| `GET /api/audit/checkpoints` | titik simpan bertanda tangan dan kunci publik |
| `GET /api/stats/agencies` | kinerja instansi: laporan, persen tepat SLA, waktu tanggap, hak jawab (P1) |
| `GET /api/export/{proyek,laporan,izin-janggal}.csv` | data terbuka CC BY 4.0 |

## Tulis

| Metode dan jalur | Peran | Isi |
|---|---|---|
| `POST /api/reports` | siapa pun | multipart: `titik` (`[lng,lat]` di Kabupaten Indramayu), `jenis`, `deskripsi` (maks 1000), `device_id`, `foto?` (JPEG maks 3 MB). Server menghitung dan menyimpan `hasil_cek` di titik itu. Balasan `201 { kode_lacak, status }`. Maks 3 laporan per perangkat per hari |
| `POST /api/reports/{id}/claim` | dinas | mulai verifikasi, SLA 5 hari kerja berjalan |
| `POST /api/reports/{id}/verify` | dinas | `{ keputusan: klarifikasi \| selesai \| ditindaklanjuti, catatan }` |
| `POST /api/reports/{id}/foto` | dinas | `{ setujui: boolean }`, dengan `x-device-id` perangkat pengirim (selain itu `403 foto_terkunci`). Foto baru tampil publik setelah disetujui; bila ditolak file dihapus |
| `POST /api/projects/{id}/verify` | dinas | `{ keputusan: verifikasi_dinas \| selesai \| ditindaklanjuti, catatan }` |
| `POST /api/replies` | dinas, pengembang, warga | hak jawab, multipart: `project_id`, `peran` (`dinas`, `pengembang`, atau `pemilik_rumah` untuk warga), `jenis_dokumen`, `ringkasan`, `dokumen?` (PDF/JPEG/PNG maks 4 MB, di bawah batas body Vercel 4,5 MB). Dokumen pemilik rumah tidak dibuka ke publik (`dokumen_tertutup`) |
| `POST /api/audit/checkpoint` | cron | `Authorization: Bearer $CRON_SECRET`; menandatangani kepala rantai lalu menerbitkannya ke branch `audit-anchors`. Setiap panggilan juga menerbitkan titik simpan yang dulu gagal |

Jenis laporan: `bangunan_dekat_sungai`, `tanpa_izin`, `alih_fungsi_sawah`, `relokasi_belum_jelas`, `pungutan_tidak_resmi`, `lainnya`. Instansi penanggung jawab diisi otomatis dari jenis (alih fungsi sawah ke Dinas Pertanian, selain itu ke DPUPR). Pembagian ini bagian dari simulasi dan perlu dikonfirmasi bila dipakai sungguhan.

Teks bebas (`deskripsi`, `catatan`, `ringkasan`) ditolak `400` bila memuat tautan, email, nomor telepon, NIK, atau kata kasar. Isi berkas dicocokkan dengan jenisnya, bukan hanya tipe kiriman browser.

## Berkas

Bucket `bukti` dan `dokumen` privat. Database menyimpan path; API memberi tautan bertanda tangan yang berlaku 1 jam di `foto_url` dan `dokumen_url`.

Foto dari perangkat lain dimoderasi tim: buka berkasnya di Supabase (Storage, bucket `bukti`), lalu di SQL editor jalankan `update reports set foto_disetujui = true where kode_lacak = 'IM-XXXX-XXXX';`. Cara ini tidak menambah entri log audit, karena log hanya ditulis lewat API.

## Kode status

`400` input tidak valid, `403` peran salah, `404` tidak ditemukan, `409` status tidak sesuai atau sudah final, `429` terlalu sering, `500` kesalahan server (tanpa detail).

## Dihitung di browser, bukan di API

Pemeriksaan empat aturan, skor, pra-cek, dan simulator sawah hilang memakai `@indramaju/engine` langsung di browser agar cepat dan bisa diperiksa siapa saja: `cekKepatuhan`, `praCekPBG`, `peringatanLokasi`, `hitungSawahHilang`, `langkahHitungSawah`, `verifikasiRantai`.
