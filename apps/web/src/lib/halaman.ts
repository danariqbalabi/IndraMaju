import type { NamaIkon } from "@/components/ikon";

// Daftar halaman aplikasi: dipakai dock, bilah menu, pencarian, judul jendela, dan tautan antarhalaman.

export type ItemDock = { href: string; label: string; ikon: NamaIkon };

/** alur inti, selalu di dock */
export const HALAMAN: ItemDock[] = [
  { href: "/peta", label: "Peta audit", ikon: "map-pin" },
  { href: "/pra-cek", label: "Pra-cek PBG", ikon: "calc" },
  { href: "/simulator", label: "Simulator sawah", ikon: "sawah" },
  { href: "/lapor", label: "Lapor", ikon: "camera" },
  { href: "/lacak", label: "Lacak laporan", ikon: "hash" },
];

/** halaman pelengkap, di panel "Lainnya" */
export const LAINNYA: ItemDock[] = [
  { href: "/izin-janggal", label: "Izin janggal", ikon: "file-alert" },
  { href: "/integritas", label: "Integritas log", ikon: "shield-check" },
  { href: "/instansi", label: "Kinerja instansi", ikon: "chart" },
  { href: "/data", label: "Data terbuka", ikon: "download" },
];

export const PORTAL: ItemDock = { href: "/portal", label: "Portal hak jawab", ikon: "pena" };

export const SEMUA_HALAMAN = [...HALAMAN, ...LAINNYA, PORTAL];

/** halaman yang sedang dibuka, untuk judul jendela dan tanda aktif */
export function halamanDari(path: string) {
  return SEMUA_HALAMAN.find((h) => path === h.href || path.startsWith(`${h.href}/`));
}
