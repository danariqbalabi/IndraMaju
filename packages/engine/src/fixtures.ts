// Fixture sintetis untuk unit test. Koordinat dan nama rekaan, bukan data peta asli.
import type { EngineData, LngLat, Permit, Polygon, ZoningRule } from "../types";
import { geserTitik } from "./geo";
import { DASAR } from "./rules";

export const ORIGIN: LngLat = [110.44, -7.05];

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

const zona = (kode: string, kategori: ZoningRule["kategori"], kdb_maks: number): ZoningRule => ({
  kode_zona: kode,
  kategori,
  kdb_maks,
  dasar_hukum: DASAR.zona,
  nilai_contoh: true,
});

/** Kotak zona di sebelah timur sungai, dari timur_m sampai timur_m + lebar */
function kotak(timur_m: number, lebar_m: number, utara_m: number, tinggi_m: number): Polygon {
  const sw = geserTitik(ORIGIN, utara_m, timur_m);
  const ne = geserTitik(ORIGIN, utara_m + tinggi_m, timur_m + lebar_m);
  return {
    type: "Polygon",
    coordinates: [[sw, [ne[0], sw[1]], ne, [sw[0], ne[1]], sw]],
  };
}

export const DATA_UJI: EngineData = {
  sungai: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "LineString", coordinates: [geserTitik(ORIGIN, -2000, 0), geserTitik(ORIGIN, 2000, 0)] },
        properties: { id: "uji-1", nama_sungai: "Kali Uji", bertanggul: false, kedalaman_m: 4, offset_m: 2 },
      },
    ],
  },
  zona: {
    type: "FeatureCollection",
    features: [
      // y 0–400: R-2 (kdb 40), y 400–800: lindung, y 800–1200: R-1 (kdb 75), y 1200–1600: K-1 (kdb 60)
      { type: "Feature", geometry: kotak(-500, 2000, 0, 400), properties: zona("R-2", "permukiman", 40) },
      { type: "Feature", geometry: kotak(-500, 2000, 400, 400), properties: zona("PL-1", "lindung", 0) },
      { type: "Feature", geometry: kotak(-500, 2000, 800, 400), properties: zona("R-1", "permukiman", 75) },
      { type: "Feature", geometry: kotak(-500, 2000, 1200, 400), properties: zona("K-1", "perdagangan_jasa", 60) },
    ],
  },
};

export const pbg = (id: string, kdb_izin: number): Permit => ({
  id,
  nomor_pbg: `PBG-UJI-${id}`,
  fungsi: "hunian",
  kdb_izin,
  tanggal_terbit: "2025-03-01",
  status_aktif: true,
});
