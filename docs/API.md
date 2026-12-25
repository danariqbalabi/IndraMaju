# API

Handler ada di `packages/server/src/handlers.ts` (tanpa framework); route Next.js di `apps/web/src/app/api` hanya meneruskan. Tipe permintaan dan respons ada di `packages/engine/types.ts`. Galat selalu berbentuk `{ "error": "kode", "pesan": "kalimat untuk pengguna" }`.

Tanpa akun. Peran demo dikirim lewat header `x-demo-role: warga | dinas | pengembang`. Endpoint tulis dibatasi per perangkat dan per IP (hash bergaram, IP tidak disimpan mentah).

## Baca

| Metode dan jalur | Isi |
|---|---|
| `GET /api/projects?kecamatan=` | daftar proyek contoh, diurut skor |
| `GET /api/projects/{id}` | proyek + izin + riwayat status + hak jawab |
| `GET /api/permits/flagged?kecamatan=` | izin janggal beserta alasan ("indikasi yang perlu diverifikasi instansi") |
| `GET /api/reports?status=&project_id=` | laporan publik tanpa device_hash dan tanpa foto yang belum disetujui; dengan `x-demo-role: dinas` memuat antrean dan status moderasi foto |
| `GET /api/reports/{kode}` | pelacakan lewat kode lacak (`IM-XXXX-XXXX`) beserta riwayat |
| `GET /api/audit/log?from_seq=` | seluruh entri log audit |
| `GET /api/audit/checkpoints` | titik simpan bertanda tangan dan kunci publik |
| `GET /api/stats/agencies` | kinerja instansi: laporan, persen tepat SLA, waktu tanggap, hak jawab (P1) |
| `GET /api/export/{proyek,laporan,izin-janggal}.csv` | data terbuka CC BY 4.0 |

## Tulis

| Metode dan jalur | Peran | Isi |
|---|---|---|
| `POST /api/reports` | siapa pun | multipart: `titik` (`[lng,lat]` di Kabupaten Indramayu), `jenis`, `deskripsi` (maks 1000), `device_id`, `foto?` (JPEG maks 3 MB). Balasan `201 { kode_lacak, status }`. Maks 3 laporan per perangkat per hari |
| `POST /api/reports/{id}/claim` | dinas | mulai verifikasi, SLA 5 hari kerja berjalan |
| `POST /api/reports/{id}/verify` | dinas | `{ keputusan: klarifikasi \| selesai \| ditindaklanjuti, catatan }` |
| `POST /api/reports/{id}/foto` | dinas | `{ setujui: boolean }`. Foto baru tampil publik setelah disetujui; bila ditolak file dihapus |
| `POST /api/projects/{id}/verify` | dinas | `{ keputusan: verifikasi_dinas \| selesai \| ditindaklanjuti, catatan }` |
| `POST /api/replies` | dinas, pengembang | hak jawab, multipart: `project_id`, `peran`, `jenis_dokumen`, `ringkasan`, `dokumen?` (PDF/JPEG/PNG maks 5 MB) |
| `POST /api/audit/checkpoint` | cron | `Authorization: Bearer $CRON_SECRET`; menandatangani kepala rantai lalu menerbitkannya ke `audit-anchors/` |

Jenis laporan: `bangunan_dekat_sungai`, `tanpa_izin`, `alih_fungsi_sawah`, `relokasi_belum_jelas`, `pungutan_tidak_resmi`, `lainnya`. Instansi penanggung jawab diisi otomatis dari jenis (alih fungsi sawah ke Dinas Pertanian, selain itu ke DPUPR). Pembagian ini bagian dari simulasi dan perlu dikonfirmasi bila dipakai sungguhan.

## Kode status

`400` input tidak valid, `403` peran salah, `404` tidak ditemukan, `409` status tidak sesuai atau sudah final, `429` terlalu sering, `500` kesalahan server (tanpa detail).

## Dihitung di browser, bukan di API

Pemeriksaan empat aturan, skor, pra-cek, dan simulator sawah hilang memakai `@indramaju/engine` langsung di browser agar cepat dan bisa diperiksa siapa saja: `cekKepatuhan`, `praCekPBG`, `peringatanLokasi`, `hitungSawahHilang`, `langkahHitungSawah`, `verifikasiRantai`.
