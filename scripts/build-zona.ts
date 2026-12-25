// Bangun public/data/zona.geojson: zona RDTR SIMULASI untuk demo (task 2.2).
// Bukan data resmi GISTARU/RDTR. Poligon digambar tangan + koridor rawan banjir dari buffer sungai,
// semua kdb_maks adalah nilai contoh (status [cek], lihat docs/PRD.md bagian Spesifikasi mesin).
// Pakai: npx tsx scripts/build-zona.ts   (jalankan scripts/build-data.mjs dulu)
import { readFileSync, writeFileSync } from "node:fs";
import buffer from "@turf/buffer";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { feature, lineString } from "@turf/helpers";
import { DASAR } from "../packages/engine/src/rules";
import type { LngLat, Polygon, ZoningRule } from "../packages/engine/types";

const baca = (f: string) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), "utf8"));
const sungai = baca("sungai.geojson");
const kecamatan = baca("kecamatan.geojson");

const bulat = (c: number[]): LngLat => [Math.round(c[0]! * 1e5) / 1e5, Math.round(c[1]! * 1e5) / 1e5];
const poligon = (ring: LngLat[]): Polygon => ({ type: "Polygon", coordinates: [[...ring, ring[0]!]] });

const aturan = (kode_zona: string, kategori: ZoningRule["kategori"], kdb_maks: number, nama: string): ZoningRule => ({
  kode_zona,
  kategori,
  kdb_maks,
  nama,
  dasar_hukum: DASAR.zona,
  nilai_contoh: true,
});

const dalam = (titik: LngLat, nama: string) => {
  const k = kecamatan.features.find((f: { properties: { nama: string } }) => f.properties.nama === nama);
  return booleanPointInPolygon(titik, k.geometry);
};

type Fitur = { type: "Feature"; geometry: Polygon; properties: ZoningRule };
const fitur: Fitur[] = [];
const tambah = (geometry: Polygon, properties: ZoningRule) => fitur.push({ type: "Feature", geometry, properties });

// Urutan = prioritas (engine memakai poligon pertama yang memuat titik).

// 1. Kawasan lindung di Banyumanik barat, ditempatkan di lereng curam menurut grid DEMNAS
//    (sel di sekitar Proyek B ≥ 50%, lihat public/data/slope). Batas poligon tetap SIMULASI.
const PL1: LngLat[] = [
  [110.4072, -7.0491],
  [110.4092, -7.0482],
  [110.4118, -7.0495],
  [110.4118, -7.052],
  [110.409, -7.0532],
  [110.4072, -7.0521],
];
// 2. Kawasan resapan air di Tembalang
const RS1: LngLat[] = [
  [110.435, -7.05],
  [110.443, -7.0485],
  [110.449, -7.0525],
  [110.448, -7.0595],
  [110.44, -7.061],
  [110.4345, -7.0565],
];
// 3. Perdagangan dan jasa di Banyumanik
const K1: LngLat[] = [
  [110.418, -7.0595],
  [110.4265, -7.059],
  [110.4275, -7.065],
  [110.419, -7.0655],
];

for (const [ring, kec] of [[PL1, "Banyumanik"], [RS1, "Tembalang"], [K1, "Banyumanik"]] as const) {
  for (const p of ring) if (!dalam(p, kec)) throw new Error(`titik ${p} di luar kecamatan ${kec}`);
}

tambah(poligon(PL1), aturan("PL-1", "lindung", 0, "Kawasan lindung (simulasi)"));
tambah(poligon(RS1), aturan("RS-1", "resapan", 20, "Kawasan resapan air (simulasi)"));

// 4. Koridor rawan banjir: buffer 150 m di sekitar sungai demo
const RAWAN_M = 150;
for (const f of sungai.features) {
  if (!/Babon|Garang|Kripik/.test(f.properties.nama_sungai)) continue;
  const b = buffer(lineString(f.geometry.coordinates), RAWAN_M, { units: "meters", steps: 2 });
  if (!b || b.geometry.type !== "Polygon") continue;
  tambah(
    { type: "Polygon", coordinates: b.geometry.coordinates.map((r) => r.map(bulat)) },
    aturan("RB-1", "rawan_bencana", 40, `Rawan banjir sempadan sungai ${f.properties.nama_sungai} (simulasi)`),
  );
}

tambah(poligon(K1), aturan("K-1", "perdagangan_jasa", 60, "Perdagangan dan jasa (simulasi)"));

// 5. Dasar: permukiman di seluruh kecamatan demo
for (const k of kecamatan.features) {
  tambah(k.geometry, aturan("R-1", "permukiman", 75, `Permukiman, ${k.properties.nama} (simulasi)`));
}

const out = {
  type: "FeatureCollection",
  catatan:
    "ZONA SIMULASI untuk demo. Bukan data RDTR/GISTARU resmi. Batas KDB adalah nilai contoh. Poligon digambar tangan; koridor rawan banjir = buffer 150 m sungai demo.",
  features: fitur,
};
writeFileSync(new URL("../public/data/zona.geojson", import.meta.url), JSON.stringify(out));
const kb = (JSON.stringify(out).length / 1024).toFixed(0);
const hitung = fitur.reduce<Record<string, number>>((a, f) => ((a[f.properties.kode_zona] = (a[f.properties.kode_zona] ?? 0) + 1), a), {});
console.log(`zona.geojson: ${kb} KB`, hitung);
