// Ubah data mentah OSM (scripts/.cache/osm, dari fetch-osm.mjs) jadi berkas GeoJSON yang dipakai mesin dan peta:
//   public/data/sungai.geojson, public/data/pantai.geojson, public/data/pusat-kecamatan.json, public/data/tempat.json, public/data/area-demo.json
// Geometri disederhanakan (Douglas-Peucker) supaya ringan. Sumber: OpenStreetMap contributors (ODbL).
// Pakai: node scripts/build-data.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const baca = (f) => JSON.parse(readFileSync(new URL(`./.cache/osm/${f}.json`, import.meta.url), "utf8"));
const OUT = new URL("../public/data/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const tulis = (f, v) => writeFileSync(new URL(f, OUT), JSON.stringify(v) + "\n");

const M_LAT = 111320;
/** Jarak titik ke segmen (m), proyeksi lokal */
function jarakSegmen(p, a, b) {
  const k = Math.cos((p[1] * Math.PI) / 180);
  const px = (p[0] - a[0]) * M_LAT * k, py = (p[1] - a[1]) * M_LAT;
  const bx = (b[0] - a[0]) * M_LAT * k, by = (b[1] - a[1]) * M_LAT;
  const l2 = bx * bx + by * by;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / l2));
  return Math.hypot(px - t * bx, py - t * by);
}
function sederhana(pts, tol_m) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop();
    let dm = 0, im = -1;
    for (let k = i + 1; k < j; k++) {
      const d = jarakSegmen(pts[k], pts[i], pts[j]);
      if (d > dm) { dm = d; im = k; }
    }
    if (dm > tol_m && im > 0) { keep[im] = 1; stack.push([i, im], [im, j]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const bulat = (n) => Math.round(n * 1e5) / 1e5;
const koord = (g, tol) => sederhana(g.map((p) => [p.lon, p.lat]), tol).map(([x, y]) => [bulat(x), bulat(y)]);

// --- Sungai ------------------------------------------------------------------
// OSM tidak memuat kedalaman dan tanggul. Nilai di bawah ADALAH ASUMSI SIMULASI per jenis alur
// (sungai besar vs saluran), ditulis di docs/SUMBER-ATURAN.md. Ganti per ruas bila ada ukur lapangan.
// offset_m (garis tengah ke tepi) DIUKUR dari poligon permukaan air OSM bila ada; angka di sini hanya cadangan.
const ASUMSI = {
  river: { bertanggul: false, kedalaman_m: 4, offset_m: 3 }, // > 3-20 m → sempadan 15 m
  canal: { bertanggul: false, kedalaman_m: 2, offset_m: 2 }, // ≤ 3 m → sempadan 10 m
  stream: { bertanggul: false, kedalaman_m: 2, offset_m: 2 },
};
const titik = (g) => g.map((p) => [p.lon, p.lat]);
const poligonAir = baca("air").elements.filter((e) => e.geometry?.length >= 4).map((e) => titik(e.geometry));
function diDalam([x, y], cincin) {
  let dalam = false;
  for (let i = 0, j = cincin.length - 1; i < cincin.length; j = i++) {
    const [ax, ay] = cincin[i], [bx, by] = cincin[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dalam = !dalam;
  }
  return dalam;
}
/** Median jarak garis tengah ke tepi air, contoh tiap ±50 m. null bila poligon air menutup kurang dari seperempat ruas. */
function ukurOffset(garis) {
  let contoh = 0;
  const jarak = [];
  for (let i = 1; i < garis.length; i++) {
    const [a, b] = [garis[i - 1], garis[i]];
    const n = Math.max(1, Math.round(jarakSegmen(a, b, b) / 50));
    for (let k = 0; k < n; k++) {
      contoh++;
      const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      const air = poligonAir.find((c) => diDalam(p, c));
      if (air) jarak.push(Math.min(...air.slice(1).map((q, j) => jarakSegmen(p, air[j], q))));
    }
  }
  if (jarak.length < 5 || jarak.length / contoh < 0.25) return null;
  return Math.round(jarak.sort((x, y) => x - y)[Math.floor(jarak.length / 2)]);
}
const sungai = {
  type: "FeatureCollection",
  features: baca("sungai").elements
    .filter((e) => e.geometry?.length >= 2)
    .map((e) => {
      const a = ASUMSI[e.tags.waterway] ?? ASUMSI.river;
      const terukur = ukurOffset(titik(e.geometry));
      return {
        type: "Feature",
        geometry: { type: "LineString", coordinates: koord(e.geometry, 4) },
        properties: { id: `osm-${e.id}`, nama_sungai: e.tags.name, ...a, offset_m: terukur ?? a.offset_m, offset_sumber: terukur === null ? "asumsi" : "osm" },
      };
    }),
};
tulis("sungai.geojson", sungai);

// --- Garis pantai --------------------------------------------------------------
// Garis OSM BUKAN garis pasang tertinggi: hasil sempadan pantai selalu berlabel indikasi kasar.
const pantai = {
  type: "FeatureCollection",
  features: baca("pantai").elements
    .filter((e) => e.geometry?.length >= 2)
    .map((e) => ({
      type: "Feature",
      geometry: { type: "LineString", coordinates: koord(e.geometry, 8) },
      properties: { id: `osm-${e.id}` },
    })),
};
tulis("pantai.geojson", pantai);

// --- Pusat kecamatan -------------------------------------------------------------
const rank = { city: 0, town: 1, suburb: 2, village: 3 };
const terbaik = new Map();
for (const e of baca("pusat").elements) {
  const n = e.tags.name, r = rank[e.tags.place] ?? 9;
  if (!terbaik.has(n) || r < terbaik.get(n).r) terbaik.set(n, { r, titik: [bulat(e.lon), bulat(e.lat)] });
}
const pusat = [...terbaik.entries()].map(([nama, v]) => ({ nama, titik: v.titik })).sort((a, b) => a.nama.localeCompare(b.nama));
tulis("pusat-kecamatan.json", pusat);

// --- Nama tempat untuk pencarian ---------------------------------------------------
// Lima nama belum ada di OSM; titiknya dari Wikipedia bahasa Indonesia (Losarang: titik desanya).
const TAMBAHAN = [
  { nama: "Arahan", titik: [108.27315, -6.36205] },
  { nama: "Cantigi", titik: [108.26019, -6.34382] },
  { nama: "Kedokan Bunder", titik: [108.41213, -6.5002] },
  { nama: "Losarang", titik: [108.15361, -6.3725] },
  { nama: "Terisi", titik: [108.15416, -6.48487] },
];
const kecamatan = [...pusat, ...TAMBAHAN];
const urutTempat = { city: 0, town: 0, village: 1, hamlet: 2 };
const tempat = [
  ...kecamatan.map((k) => ({ ...k, r: 0 })),
  ...baca("tempat").elements
    .filter((e) => !/^Dusun (Satu|Dua|Tiga)$/.test(e.tags.name))
    .map((e) => ({ nama: e.tags.name, titik: [bulat(e.lon), bulat(e.lat)], r: urutTempat[e.tags.place] ?? 2 })),
]
  .sort((a, b) => a.r - b.r || a.nama.localeCompare(b.nama))
  // nama yang sama dalam 3 km dianggap tempat yang sama
  .filter((t, i, semua) => !semua.slice(0, i).some((u) => u.nama === t.nama && jarakSegmen(u.titik, t.titik, t.titik) < 3000))
  .map(({ nama, titik: p }) => {
    // kecamatan terdekat hanya untuk membedakan nama kembar, bukan batas resmi
    const dekat = [...kecamatan].sort((a, b) => jarakSegmen(a.titik, p, p) - jarakSegmen(b.titik, p, p))[0].nama;
    return { nama, dekat, titik: p };
  });
writeFileSync(new URL("tempat.json", OUT), `[\n${tempat.map((t) => JSON.stringify(t)).join(",\n")}\n]\n`);

// --- Dua area demo (PRD F1) -----------------------------------------------------------
// bbox = [barat, selatan, timur, utara]
tulis("area-demo.json", [
  { id: "perkotaan-indramayu", nama: "Perkotaan Indramayu", untuk: "sawah lindung dan zona", pusat: [108.3229, -6.3265], bbox: [108.27, -6.49, 108.47, -6.27] },
  { id: "pesisir-kandanghaur", nama: "Pesisir Kandanghaur", untuk: "sempadan pantai dan sungai", pusat: [108.0882, -6.3212], bbox: [108.03, -6.36, 108.15, -6.28] },
]);

const total = sungai.features.reduce((a, f) => a + f.geometry.coordinates.length, 0);
console.log(`sungai: ${sungai.features.length} ruas (${sungai.features.filter((f) => f.properties.offset_sumber === "osm").length} offset terukur), ${total} titik; pantai: ${pantai.features.length} ruas; pusat kecamatan: ${pusat.length}; nama tempat: ${tempat.length}`);
