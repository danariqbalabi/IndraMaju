# Keputusan backend

Ringkas, dengan alasannya. Perubahan rumus atau angka harus lewat Danar.

1. **Status ditentukan aturan tertulis di kode, bukan AI.** Status menyangkut hak orang; aturan bisa diuji dan dijelaskan.
2. **Mesin berjalan di browser.** Cepat (< 2 detik), bisa diperiksa siapa saja. Server hanya menyimpan data, menjaga rantai log, dan menandatangani titik simpan.
3. **Sempadan pantai selalu berlabel indikasi kasar.** Garis OpenStreetMap bukan garis pasang tertinggi.
4. **Hunian lama di area berisiko memakai kalimat pendampingan.** Status teknis sama dengan aturan umum, tetapi layar tidak menuduh warga bantaran (PRD 6.3).
5. **Zona sawah lindung simulasi, aturannya asli.** Format GeoJSON, jadi poligon resmi tinggal dimasukkan.
6. **Retribusi tanpa angka.** Tarif Indramayu belum terbaca; menulis angka Semarang akan salah.
7. **Kecamatan lewat titik pusat.** OpenStreetMap hanya memuat 5 dari 31 batas kecamatan Indramayu; menggambar batas sendiri berisiko dianggap fakta.
8. **Log audit tidak dikunci dengan trigger.** Pemegang service role tetap bisa mengubah tabel; yang dijamin adalah deteksi lewat checkpoint Ed25519 di repo publik. Trigger hanya akan memberi rasa aman palsu dan mempersulit pembersihan uji.
9. **Browser memverifikasi dengan kunci publik yang tertanam di kode**, bukan kunci kiriman server.
10. **Satu migrasi bersih, bukan tambalan.** Proyek Supabase baru, jadi skema ditulis ulang dari awal (`jarak_pantai_m` menggantikan `lereng_persen`).
11. **Kunci Ed25519 baru.** Kunci karya lama tidak dipakai ulang.
12. **Karena waktu:** F8 (kinerja instansi) ikut dari karya lama dan jalan; F9 (simulator genangan pasang laut) belum dikerjakan; F10 (retribusi) ditahan.
13. **Di luar poligon zona tidak pernah disebut aman.** Status sawah lindung ditulis "belum terpetakan" dan pra-cek paling baik "perlu kajian". KDB dibandingkan dengan RTRW 60% sebagai indikasi kasar, bukan aturan keras, karena zona sebenarnya tidak diketahui.
14. **Foto yang belum disetujui terikat ke perangkat pengirim.** Peran Dinas di demo tanpa login, jadi tanpa batas ini siapa pun bisa membuka dan menyetujui foto orang lain. Juri tetap bisa mencoba alur penuh dengan mengirim laporan sendiri.
15. **Dokumen pemilik rumah tidak dibuka ke publik.** Isinya bisa sertifikat atau KTP. Ringkasannya tetap publik.
16. **Hasil cek laporan dihitung server**, memakai salinan data yang sama dengan browser (dijaga tes), supaya pelapor tidak bisa mengirim hasil palsu.
17. **Titik simpan terbit di branch `audit-anchors`.** Branch terpisah tidak memicu deploy ulang produksi.
18. **Hak akses tabel ditulis eksplisit di migrasi.** Proyek Supabase baru tidak lagi memberikannya otomatis.
