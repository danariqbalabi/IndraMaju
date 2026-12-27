# Keputusan backend

Ringkas, dengan alasannya. Perubahan rumus atau angka harus lewat Danar.

1. **Status ditentukan aturan tertulis di kode, bukan AI.** Status menyangkut hak orang; aturan bisa diuji dan dijelaskan.
2. **Mesin berjalan di browser.** Cepat (< 2 detik), bisa diperiksa siapa saja. Server hanya menyimpan data, menjaga rantai log, dan menandatangani titik simpan.
3. **Sempadan pantai selalu berlabel indikasi kasar.** Garis OpenStreetMap bukan garis pasang tertinggi.
4. **Hunian lama di area berisiko memakai kalimat pendampingan.** Status teknis sama dengan aturan umum, tetapi layar tidak menuduh warga bantaran (PRD 6.3).
5. **Zona sawah lindung simulasi, aturannya asli.** Format GeoJSON, jadi poligon resmi tinggal dimasukkan.
6. **Retribusi tanpa angka.** Tarif Indramayu belum terbaca; menulis angka daerah lain akan salah.
7. **Kecamatan lewat titik pusat.** OpenStreetMap hanya memuat 5 dari 31 batas kecamatan Indramayu; menggambar batas sendiri berisiko dianggap fakta.
8. **Log audit tidak dikunci dengan trigger.** Pemegang service role tetap bisa mengubah tabel; yang dijamin adalah deteksi lewat checkpoint Ed25519 di repo publik. Trigger hanya akan memberi rasa aman palsu dan mempersulit pembersihan uji.
9. **Browser memverifikasi dengan kunci publik yang tertanam di kode**, bukan kunci kiriman server.
10. **Migrasi ditambah, bukan disunting.** Berkas yang sudah dijalankan di produksi tidak diubah; perubahan skema masuk berkas baru.
11. **Kunci Ed25519 khusus proyek ini.** Tidak dipakai di tempat lain.
12. **Karena waktu:** F8 (kinerja instansi) sudah jalan; F9 (simulator genangan pasang laut) belum dikerjakan; F10 (retribusi) ditahan.
13. **Di luar poligon zona tidak pernah disebut aman.** Status sawah lindung ditulis "belum terpetakan" dan pra-cek paling baik "perlu kajian". KDB dibandingkan dengan RTRW 60% sebagai indikasi kasar, bukan aturan keras, karena zona sebenarnya tidak diketahui.
14. **Foto dan keterangan yang belum disetujui terikat ke perangkat pengirim.** Peran Dinas di demo tanpa login, jadi tanpa batas ini siapa pun bisa membuka dan menyetujui kiriman orang lain. Juri tetap bisa mencoba alur penuh dengan mengirim laporan sendiri.
15. **Dokumen hak jawab tertutup sampai diperiksa tim.** Tanpa login, siapa pun bisa mengunggah atas nama Pengembang atau Dinas. Dokumen pemilik rumah tidak pernah dibuka karena isinya bisa sertifikat atau KTP. Ringkasannya tetap publik, disaring dari tautan, data pribadi, dan kata kasar.
16. **Hasil cek laporan dihitung server**, memakai salinan data yang sama dengan browser (dijaga tes), supaya pelapor tidak bisa mengirim hasil palsu.
17. **Titik simpan terbit di branch `audit-anchors`.** Branch terpisah tidak memicu deploy ulang produksi.
18. **Hak akses tabel ditulis eksplisit di migrasi.** Proyek Supabase baru tidak lagi memberikannya otomatis.
19. **Perubahan status memeriksa status asal di dalam transaksi.** Dua petugas yang menekan tombol bersamaan menghasilkan satu entri log; yang kalah cepat mendapat 409.
20. **Offset sungai diukur dari poligon air OpenStreetMap** (median per ruas), bukan satu angka untuk semua sungai. Yang dipakai ruas paling menentukan, bukan garis tengah terdekat.
21. **Nama berkas titik simpan memuat potongan tanda tangan.** Setelah data demo di-reset, nomor urut yang sama terbit sebagai berkas baru dan tidak menimpa atau bentrok dengan bukti lama.
22. **Laporan yang dibiarkan tetap dihitung terlambat.** Kalau hanya yang diambil yang dihitung, instansi yang mengabaikan laporan justru terlihat bagus.
23. **Titik di laut dan di luar kabupaten tidak dinilai.** Aturan yang dipakai hanya berlaku di daratan Indramayu; memberi angka risiko di sana menyesatkan.
24. **Angka risiko disembunyikan kalau zonanya belum terpetakan.** Angka 0 mudah dibaca sebagai "aman", padahal datanya memang belum ada.
25. **Mulai memeriksa tidak butuh alasan, memutuskan wajib.** Alasan baru ada setelah diperiksa. Saat mulai, log mencatat aksinya saja.
26. **Rapor instansi baru menyebut "sering telat" mulai 5 laporan.** Dua laporan contoh tidak cukup untuk menilai siapa pun.
27. **Nama desa dan kecamatan disimpan di aplikasi.** Layanan alamat gratis (Photon) kadang mati, padahal pencarian adalah pintu masuk utama. Photon tetap dipakai untuk jalan dan alamat, dicoba ulang sekali bila gagal.
