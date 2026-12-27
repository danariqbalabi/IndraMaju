import type { LngLat } from "@indramaju/engine/types";

// Tipe & konstanta peta yang aman diimpor di server (tanpa Leaflet).

export type Lapisan = { zona: boolean; sempadan: boolean; proyek: boolean; laporan: boolean };
/** Titik laporan warga untuk lapisan klaster (dari GET /api/reports publik) */
export type TitikLaporan = { id: string; titik: LngLat; status: string; jenis: string };
export const WARNA_LAPORAN = "#f7f1e1";
export type Basemap = "jalan" | "satelit";
export type AksiPeta = { ke: LngLat; zoom?: number; id: number } | null;

/** Zona di peta: warna alam dari logo, jenis garis berbeda supaya tidak bergantung pada warna saja. */
export const GAYA_ZONA: Record<string, { warna: string; garis?: string }> = {
  sawah_lindung: { warna: "#a6c94c" },
  perlindungan_setempat: { warna: "#4fc3a8", garis: "2 4" },
  rawan_banjir: { warna: "#6fa8e0", garis: "8 4" },
  permukiman: { warna: "#d8c3a0" },
  perdagangan_jasa: { warna: "#e58f62", garis: "8 4 2 4" },
};
