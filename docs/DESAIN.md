# Desain frontend

Tampilan mengikuti `Brief-Desain-IndraMaju.pdf`, dengan logo sebagai sumber warna dan bentuk. Lokasi berkas relatif terhadap `apps/web/src`.

## Yang berbeda dari brief

| Brief | Yang dipakai | Alasan |
| --- | --- | --- |
| Kuning `#ffb52e` | `#fdc130` | Sama persis dengan kuning di logo |
| Instrument Serif miring di judul | Poppins untuk semua teks | Huruf logo sudah miring dan ekspresif; satu huruf yang bulat dan mudah dibaca |
| Adegan 4 (dua layar) dan 5 (tiga peran) terpisah | Digabung jadi korsel: roda peran di kiri, laptop dan HP di kanan | Lebih sedikit teks, layarnya asli |
| Hamparan sawah berperspektif di semua adegan | Terasering dari udara; perspektif hanya di penutup | Aplikasinya memang memeriksa petak: tunjuk satu, petaknya terang. Penutupnya turun dari peta ke pematang |
| Dock di bawah dan jendela bertombol mangga | Satu menu berlabel: di atas untuk laptop, di bawah untuk HP | Dock isinya ikon tanpa nama, dan jendela di dalam browser membingungkan orang yang baru pertama buka |
| Istilah resmi di layar (PBG, KDB, sempadan, hak jawab) | Bahasa sehari-hari; istilah resminya di keterangan kecil dan data unduhan | Pembacanya warga Indramayu yang belum tahu apa-apa soal aturan |
| Warna latar beda tiap bagian | Satu latar untuk seluruh beranda | Tidak ada garis sambungan saat digulir |

## Peta berkas

| Bagian | Berkas |
| --- | --- |
| Token warna, huruf, gerak | `app/globals.css` |
| Logo diam dan bergerak | `components/logo.tsx`, `public/merek/` |
| Kaca: `kaca`, `kaca-madu`, `kaca-gading`, `kotak`, `melayang` | `app/globals.css`; titik cahaya yang mengikuti kursor di `components/cahaya.tsx` |
| Sawah dari udara (hero, sawah jadi atap, sungai, simulator, latar aplikasi) | `components/sawah/kisi.ts` (menggambar), `components/sawah/kisi-sawah.tsx` (React) |
| Sawah dari pematang (penutup) | `components/sawah/lukis.ts`, `components/sawah/hamparan.tsx` |
| Penutup beranda: lima bangunan contoh yang bisa diketuk, siang jadi malam saat digulir | `components/beranda/coba-cek.tsx`, `bangunan.tsx`, `kartu-tanah.tsx`, `padi-malam.tsx` |
| Adegan beranda | `components/beranda/` |
| Lembar, bentuk mangga, perahu | `components/ui/` |
| Penggeser mangga (berayun, tetap `<input type="range">`) | `components/ui/geser.tsx` |
| Nama dan urutan halaman di menu, pencarian, dan kaki | `lib/halaman.ts` |
| Nama sehari-hari untuk status dan alasan dari mesin | `lib/bahasa.ts` |
| Pin dan motif padi di peta | `components/peta/pin.ts`, `components/peta/peta-leaflet.tsx` |

## Aturan yang dijaga

- Kuning untuk tindakan, gading untuk pilihan aktif. Status selalu ikon dan teks, bukan warna saja.
- Label "Dataset simulasi" ada di bilah menu setiap halaman; adegan 2 dan simulator menyebut rata-rata kabupaten 2025.
- `kaca` memburamkan latar, jadi hanya untuk benda kecil (tombol, menu). Kotak isi memakai `kotak` yang tidak memburamkan, supaya gulir ringan.
- Adegan 1 dan 2 memakai satu kanvas yang diam (`beranda/pembuka.tsx`). Bagian baru di beranda jangan diberi warna latar sendiri.
- Di simulator satu petak = 0,1 ha dan hamparannya tepat 500 petak (50 ha), jadi gambar dan angkanya selalu sama.
- Hasil cek dibuka dengan satu kalimat putusan, baru rinciannya; yang bermasalah di urutan atas.
- Judul langsung: beranda menyebut ini aplikasi apa, tiap halaman menyebut nama fitur lalu gunanya. Tidak ada judul berupa pertanyaan atau teka-teki.
- Bahasa: santai, pendek, pakai "kamu". Tetap sebut "diduga", jangan "melanggar" atau "ilegal" sebagai kepastian.
- Di HP menu bawah menutup 64px terakhir; tombol utama jangan ditaruh menempel di dasar layar.
- Hasil di penutup beranda dihitung mesin yang sama dengan halaman Cek tanah, bukan teks tempelan. Letak bangunannya hiasan, bukan peta.
- Semua angka dari `packages/engine` atau API, tidak ada angka tempelan.
- Kanvas berhenti saat tidak terlihat. Bila pengguna memilih gerak dikurangi, gambar diam dan penggeser tetap bekerja.
- Layar di beranda (`public/layar`) adalah tangkapan aplikasi asli. Tiap berkas dinamai menurut fiturnya dan semuanya mengikuti Kasus A. Bila diambil ulang, ganti nama berkasnya supaya cache tidak menampilkan gambar lama.
