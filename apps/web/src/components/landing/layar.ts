// Tangkapan layar asli aplikasi untuk adegan laptop + HP di beranda.
// Diambil dari /peta?proyek=a (laptop 1440×902, HP 390×823 @2x), disimpan sebagai WebP di public/layar.
// Ambil ulang setelah tampilan aplikasi berubah supaya layar di beranda tetap sama dengan aslinya.
export const LAYAR = {
  laptop: "/layar/laptop-peta.webp",
  hp: "/layar/hp-peta.webp",
} as const;
