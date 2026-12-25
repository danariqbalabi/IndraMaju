# Sketsa lo-fi frontend

Cabang `frontend` berisi sketsa, bukan desain jadi. Susunan, alur, teks, dan logika sudah jalan; tampilannya sengaja abu-abu. Desain jadi dikerjakan dari sini mengikuti `Brief-Desain-IndraMaju.pdf`.

## Cara membaca sketsa

- Kotak berarsir bergaris putus-putus = gambar atau animasi yang belum dibuat. Tulisannya menyebut isinya.
- "Catatan desain K…" = petunjuk untuk tugas itu di PRD. Hapus begitu bagiannya selesai.
- Semua angka, form, peta, dan log memakai API sungguhan. Jangan diganti angka tempelan.

## Yang perlu dikerjakan

| Tugas | Yang ada sekarang | Berkas |
| --- | --- | --- |
| K1 token, logo, jendela | Token abu-abu, logo oval, jendela dengan tiga tombol yang sudah berfungsi (belum bisa digeser), lembar konfirmasi | `app/globals.css`, `components/logo.tsx`, `components/sketsa/jendela.tsx`, `components/sketsa/lembar.tsx` |
| K2 adegan 1 dan 4 | Judul, kotak cari, tempat gambar sawah, tempat laptop dan HP | `app/(landing)/page.tsx` |
| K3 sawah jadi atap | 60 petak SVG, penggeser 0 sampai 12 ha, angka dari engine. Belum digerakkan gulir | `components/sawah/hamparan.tsx`, `components/beranda/sawah-jadi-atap.tsx` |
| K4 perahu Cimanuk | Enam perhentian dengan tautan ke kasus contoh, tempat gambar sungai | `app/(landing)/page.tsx` |
| K5 dock, pin, skor | Dock dengan label, pin berikon, mangga skor yang terisi. Tile belum membesar | `components/dock.tsx`, `components/peta/pin.ts`, `components/app/hasil-cek.tsx` |
| K6 panel hasil | Panel di kiri peta; di HP jadi lembar bawah tiga tinggi. Belum tumbuh dari pin | `components/peta/peta-audit.tsx`, `components/peta/panel-peta.tsx` |
| K7 simulator | Penggeser, jumlah orang, gabah, beras, tanda orang. Digit belum bergerak | `components/simulator/simulator.tsx`, `components/app/gerak.tsx` |
| K8 ganti token di halaman lain | Semua halaman sudah memakai nama token yang sama. Tempat gambar perahu (kosong) dan mangga matang (terkirim) sudah ada; kijang (memuat) belum | `components/app/keadaan.tsx`, `components/lapor/form-lapor.tsx` |

Lokasi berkas di tabel relatif terhadap `apps/web/src`.

## Warna dari brief

Ganti nilai di blok `:root` pada `globals.css`; nama token jangan diubah karena dipakai semua komponen.

| Token | Nama di brief | Nilai |
| --- | --- | --- |
| `--color-bg-canvas` | Biru Paoman | `#0d1b2e` |
| `--color-bg-surface` | Paoman muda | `#14263d` |
| `--color-text-primary` | Kain gading | `#f7f1e1` |
| `--color-text-secondary` | Kabut | `#b4bfcd` |
| `--color-accent-default`, tombol | Kuning mangga | `#ffb52e` |
| `--color-status-patuh-fg` | Hijau cengkir | `#8fce7a` |
| `--color-status-pelanggaran-fg` | Merah gincu | `#ff8a75` |
| `--color-status-verifikasi-fg` | Biru langit | `#7cc4f5` |
| `--color-status-maladmin-fg` | Merah muda topeng | `#f29bc6` |
| `--color-status-ketidaksesuaian-fg` | Ungu terong | `#c3a6ff` |

Warna zona di peta ada di `components/peta/peta-tipe.ts`.

## Yang jangan hilang

- Label "Dataset simulasi" di setiap halaman, dan "Ilustrasi. Angka dari rata-rata kabupaten 2025." di adegan 2.
- Status selalu ikon dan teks, bukan warna saja.
- Tombol jendela dan dock bisa dipakai dari keyboard; gerak mati saat pengguna memilih gerak dikurangi.
- `packages/engine` dan `apps/web/src/app/api` tidak diubah dari cabang ini.
