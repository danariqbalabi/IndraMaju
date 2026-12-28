import type { NamaIkon } from "@/components/ikon";

// Daftar halaman: satu sumber untuk menu atas, menu bawah di HP, pencarian, dan tautan antarhalaman.
// Namanya langsung menyebut fiturnya, `ket` menyebut untuk apa. Teks yang sama dipakai di beranda dan menu, jadi tidak ada dua penjelasan.

export type ItemHalaman = { href: string; label: string; /** untuk menu bawah yang sempit */ pendek?: string; ket: string; /** satu baris pendek, untuk menu Lainnya */ singkat?: string; ikon: NamaIkon };

/** yang paling sering dipakai warga */
export const UTAMA: ItemHalaman[] = [
  { href: "/peta", label: "Cek tanah", ket: "Cek apakah tanahnya sawah lindung atau terlalu dekat sungai", ikon: "map-pin" },
  { href: "/pra-cek", label: "Syarat izin", pendek: "Izin", ket: "Cek syarat izin bangunan sebelum mengajukan", ikon: "rumah" },
  { href: "/simulator", label: "Hitung sawah", ket: "Hitung berapa orang kehilangan beras kalau sawah dibangun", singkat: "Dampak sawah yang hilang", ikon: "sawah" },
  { href: "/lapor", label: "Lapor", ket: "Laporkan bangunan yang mencurigakan, tanpa akun", ikon: "camera" },
  { href: "/lacak", label: "Cek laporan", pendek: "Cek kode", ket: "Lihat laporanmu sudah diproses sampai mana", ikon: "clock" },
];

export const PANDUAN: ItemHalaman = { href: "/panduan", label: "Cara pakai", ket: "Langkah untuk warga, pengembang, dan dinas", singkat: "Video dan langkahnya", ikon: "info" };

export const LAINNYA: ItemHalaman[] = [
  { href: "/izin-janggal", label: "Izin janggal", ket: "Daftar bangunan yang izinnya tidak sesuai aturan", singkat: "Izin yang tidak sesuai", ikon: "file-alert" },
  { href: "/instansi", label: "Rapor dinas", ket: "Lihat seberapa cepat dinas menanggapi laporan", singkat: "Secepat apa dinas bekerja", ikon: "chart" },
  { href: "/integritas", label: "Catatan keputusan", ket: "Bukti keputusan dinas tidak bisa diubah diam-diam", singkat: "Bukti tidak diubah", ikon: "shield-check" },
  { href: "/portal", label: "Tanggapi laporan", ket: "Dinas memeriksa laporan, pemilik bangunan menjawab", singkat: "Untuk dinas dan pemilik", ikon: "pena" },
  { href: "/data", label: "Unduh data", ket: "Unduh data dan aturan yang dipakai aplikasi ini", singkat: "Data dan aturannya", ikon: "download" },
];

export const SEMUA_HALAMAN = [...UTAMA, PANDUAN, ...LAINNYA];

export function halamanDari(path: string) {
  return SEMUA_HALAMAN.find((h) => path === h.href || path.startsWith(`${h.href}/`));
}
