// Fixture sintetis untuk unit test. Koordinat dan nama rekaan, bukan data peta asli.
import type { EngineData, LngLat, Permit, Polygon, ZoningRule } from "../types";
import { geserTitik } from "./geo";
import { ATURAN_KDB } from "./rules";

/** Titik acuan uji di sekitar Indramayu (rekaan, bukan lokasi bangunan) */
export const ORIGIN: LngLat = [108.32, -6.33];

/** Persegi dengan luas tertentu (m²) berpusat di titik */
export function persegi(pusat: LngLat, luas_m2: number): Polygon {
  const h = Math.sqrt(luas_m2) / 2;
  const ring: LngLat[] = [
    geserTitik(pusat, h, -h),
    geserTitik(pusat, h, h),
    geserTitik(pusat, -h, h),
    geserTitik(pusat, -h, -h),
  ];
  ring.push(ring[0]!);
  return { type: "Polygon", coordinates: [ring] };
}

/** Aturan zona dari tabel KDB resmi di rules.ts */
const zona = (kode: string): ZoningRule => {
  const a = ATURAN_KDB.find((x) => x.kode_zona === kode);
  if (!a) throw new Error(`zona uji ${kode} tidak ada`);
  return { kode_zona: a.kode_zona, nama: a.nama, kategori: a.kategori, kdb_maks: a.kdb_maks, dasar_hukum: a.dasar_hukum, nilai_contoh: a.nilai_contoh ?? false };
};

/** Kotak zona di sebelah timur sungai, dari timur_m sampai timur_m + lebar */
function kotak(timur_m: number, lebar_m: number, utara_m: number, tinggi_m: number): Polygon {
  const sw = geserTitik(ORIGIN, utara_m, timur_m);
  const ne = geserTitik(ORIGIN, utara_m + tinggi_m, timur_m + lebar_m);
  return {
    type: "Polygon",
    coordinates: [[sw, [ne[0], sw[1]], ne, [sw[0], ne[1]], sw]],
  };
}

/**
 * Sungai di x = 0 (utara-selatan). Pantai di y = 1900 (timur-barat).
 * Pita zona (utara dari ORIGIN): y 0-400 R-2, 400-800 P-1 sawah lindung, 800-1200 R-3, 1200-1600 PS, 1600-2000 RB-1 rawan banjir.
 */
export const DATA_UJI: EngineData = {
  sungai: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "LineString", coordinates: [geserTitik(ORIGIN, -2000, 0), geserTitik(ORIGIN, 2000, 0)] },
        properties: { id: "uji-1", nama_sungai: "Sungai Uji", bertanggul: false, kedalaman_m: 4, offset_m: 2 },
      },
    ],
  },
  pantai: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "LineString", coordinates: [geserTitik(ORIGIN, 1900, -3000), geserTitik(ORIGIN, 1900, 3000)] },
        properties: { id: "pantai-uji", nama: "Pantai Uji" },
      },
    ],
  },
  zona: {
    type: "FeatureCollection",
    features: [
      { type: "Feature", geometry: kotak(-500, 2000, 0, 400), properties: zona("R-2") },
      { type: "Feature", geometry: kotak(-500, 2000, 400, 400), properties: zona("P-1") },
      { type: "Feature", geometry: kotak(-500, 2000, 800, 400), properties: zona("R-3") },
      { type: "Feature", geometry: kotak(-500, 2000, 1200, 400), properties: zona("PS") },
      { type: "Feature", geometry: kotak(-500, 2000, 1600, 400), properties: zona("RB-1") },
    ],
  },
};

export const pbg = (id: string, kdb_izin: number): Permit => ({
  id,
  nomor_pbg: `PBG-UJI-${id}`,
  fungsi: "hunian",
  kdb_izin,
  tanggal_terbit: "2026-03-01",
  status_aktif: true,
});
