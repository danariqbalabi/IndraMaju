// Video cara pakai di /panduan. Kosongkan `youtube` untuk menyembunyikan pemutarnya.
// `youtube` = id 11 huruf dari tautannya, mis. https://youtu.be/AbCdEfGhIjK -> "AbCdEfGhIjK".
// `detik` = saat tiap bagian mulai; sesuaikan dengan video jadinya.

export const VIDEO: { youtube: string; bab: { nama: string; detik: number }[] } = {
  youtube: "gl5rwadGAEE",
  bab: [
    { nama: "Perkenalan", detik: 0 },
    { nama: "Warga", detik: 34 },
    { nama: "Pengembang", detik: 116 },
    { nama: "Dinas", detik: 148 },
    { nama: "Penutup", detik: 188 },
  ],
};
