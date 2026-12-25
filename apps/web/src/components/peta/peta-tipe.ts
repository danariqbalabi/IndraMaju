import type { LngLat } from "@indramaju/engine/types";

// Tipe & konstanta peta yang aman diimpor di server (tanpa Leaflet).

export type Lapisan = { zona: boolean; sempadan: boolean; proyek: boolean; laporan: boolean };
/** Titik laporan warga untuk lapisan klaster (dari GET /api/reports publik) */
export type TitikLaporan = { id: string; titik: LngLat; status: string; jenis: string };
export const WARNA_LAPORAN = "#1c1c1c";
export type Basemap = "jalan" | "satelit";
export type AksiPeta = { ke: LngLat; zoom?: number; id: number } | null;

/** Sketsa: zona dibedakan dari gelap-terang dan jenis garis. Warna jadinya menyusul (K8). */
export const GAYA_ZONA: Record<string, { warna: string; garis?: string }> = {
  sawah_lindung: { warna: "#3d3d3d" },
  perlindungan_setempat: { warna: "#3d3d3d", garis: "2 4" },
  rawan_banjir: { warna: "#6b6b6b", garis: "8 4" },
  permukiman: { warna: "#a0a0a0" },
  perdagangan_jasa: { warna: "#a0a0a0", garis: "8 4 2 4" },
};
