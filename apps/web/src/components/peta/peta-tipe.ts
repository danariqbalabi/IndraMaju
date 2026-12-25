import type { LngLat } from "@indramaju/engine/types";

// Tipe & konstanta peta yang aman diimpor di server (tanpa Leaflet).

export type Lapisan = { zona: boolean; sempadan: boolean; proyek: boolean; laporan: boolean; kecamatan: boolean };
/** Titik laporan warga untuk lapisan klaster (dari GET /api/reports publik) */
export type TitikLaporan = { id: string; titik: LngLat; status: string; jenis: string };
export const WARNA_LAPORAN = "#f0a35e";
export type Basemap = "jalan" | "satelit";
export type AksiPeta = { ke: LngLat; zoom?: number; id: number } | null;

export const WARNA_ZONA: Record<string, string> = {
  sawah_lindung: "#7fb685",
  perlindungan_setempat: "#6ccbcf",
  rawan_banjir: "#ebc064",
  permukiman: "#9daaae",
  perdagangan_jasa: "#9db0f5",
};
