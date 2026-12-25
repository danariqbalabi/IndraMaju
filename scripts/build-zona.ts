// Bangun public/data/zona.geojson: zona SIMULASI untuk demo (D5).
// Aturan zona dan KDB-nya asli (PRD 6.2, packages/engine/src/rules.ts), tetapi POLIGONNYA digambar tim:
// poligon LP2B resmi belum ditemukan dalam versi terbuka (PRD 6.5). Banner "Dataset simulasi" wajib tampil.
// Pakai: npx tsx scripts/build-zona.ts   (jalankan scripts/build-data.mjs dulu)
import { readFileSync, writeFileSync } from "node:fs";
import buffer from "@turf/buffer";
import { lineString } from "@turf/helpers";
import { ATURAN_KDB } from "../packages/engine/src/rules";
import type { CoastCollection, LngLat, Polygon, ZoningRule } from "../packages/engine/types";

const baca = (f: string) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), "utf8"));
const pantai: CoastCollection = baca("pantai.geojson");
const area: { id: string; bbox: [number, number, number, number] }[] = baca("area-demo.json");

const aturan = (kode: string): ZoningRule => {
  const a = ATURAN_KDB.find((x) => x.kode_zona === kode);
  if (!a) throw new Error(`zona ${kode} tidak ada di ATURAN_KDB`);
  return { kode_zona: a.kode_zona, nama: a.nama, kategori: a.kategori, kdb_maks: a.kdb_maks, dasar_hukum: a.dasar_hukum, nilai_contoh: a.nilai_contoh ?? false };
};

const bulat = (c: number[]): LngLat => [Math.round(c[0]! * 1e5) / 1e5, Math.round(c[1]! * 1e5) / 1e5];
/** Persegi panjang berpusat di titik, lebar x tinggi dalam meter */
function kotak(pusat: LngLat, lebar_m: number, tinggi_m: number): Polygon {
  const dLng = lebar_m / 2 / (111320 * Math.cos((pusat[1] * Math.PI) / 180));
  const dLat = tinggi_m / 2 / 111320;
  const r: LngLat[] = [
    [pusat[0] - dLng, pusat[1] - dLat],
    [pusat[0] + dLng, pusat[1] - dLat],
    [pusat[0] + dLng, pusat[1] + dLat],
    [pusat[0] - dLng, pusat[1] + dLat],
  ].map(bulat);
  return { type: "Polygon", coordinates: [[...r, r[0]!]] };
}

type Fitur = { type: "Feature"; geometry: Polygon; properties: ZoningRule };
const fitur: Fitur[] = [];
const tambah = (geometry: Polygon, kode: string) => fitur.push({ type: "Feature", geometry, properties: aturan(kode) });

// Urutan = prioritas (engine memakai poligon pertama yang memuat titik).

// 1. Sawah lindung (P-1) di timur-selatan kota, dekat Karangampel dan Juntinyuat. Cakupan: perkotaan Indramayu.
const PUSAT_SAWAH: LngLat = [108.425, -6.445];
tambah(kotak(PUSAT_SAWAH, 1800, 1200), "P-1");
// Petak sawah lindung kedua di barat kota, supaya peta tidak menampilkan satu petak saja
tambah(kotak([108.285, -6.375], 1400, 900), "P-1");

// 2. Perkotaan Indramayu: pusat kota R-2 padat, perdagangan K-1 di koridor jalan, R-3 di sekitarnya
const PUSAT_KOTA: LngLat = [108.3229, -6.3265];
tambah(kotak([108.3290, -6.3265], 700, 500), "R-2");
tambah(kotak([108.3200, -6.3190], 800, 260), "K-1");
tambah(kotak([108.3150, -6.3330], 1300, 900), "R-3");
tambah(kotak([108.3290, -6.3265], 2200, 1700), "R-4");

// 3. Perlindungan setempat (PS) di tepi Cimanuk sebelah selatan kota
tambah(kotak([108.3150, -6.3720], 600, 700), "PS");

// 4. Koridor rawan banjir pesisir (RB-1): buffer 700 m dari garis pantai di area pesisir Kandanghaur.
//    Nilai KDB-nya contoh demo dan berlabel (PRD tidak memuat KDB zona rawan banjir).
const pesisir = area.find((a) => a.id === "pesisir-kandanghaur")!;
const [barat, selatan, timur, utara] = pesisir.bbox;
const dalamBbox = ([x, y]: number[]) => x >= barat - 0.05 && x <= timur + 0.05 && y >= selatan - 0.08 && y <= utara + 0.06;
for (const f of pantai.features) {
  const potong = f.geometry.coordinates.filter(dalamBbox);
  if (potong.length < 2) continue;
  const b = buffer(lineString(potong), 0.7, { units: "kilometers", steps: 6 });
  if (!b) continue;
  const g = b.geometry;
  if (g.type !== "Polygon") continue;
  tambah({ type: "Polygon", coordinates: g.coordinates.map((r) => r.map(bulat)) }, "RB-1");
}

writeFileSync(new URL("../public/data/zona.geojson", import.meta.url), JSON.stringify({ type: "FeatureCollection", features: fitur }) + "\n");
// Salinan untuk server: cek otomatis di titik laporan memakai data yang sama dengan browser (dijaga tes server).
const spasial = { zona: { type: "FeatureCollection", features: fitur }, sungai: baca("sungai.geojson"), pantai };
writeFileSync(new URL("../packages/server/src/data-spasial.json", import.meta.url), JSON.stringify(spasial) + "\n");
console.log(`zona simulasi: ${fitur.length} poligon (${[...new Set(fitur.map((f) => f.properties.kode_zona))].join(", ")})`);
