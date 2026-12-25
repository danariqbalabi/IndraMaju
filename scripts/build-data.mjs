// Ubah data mentah OSM (scripts/.cache/osm) menjadi GeoJSON ringan di public/data.
// Pakai: node scripts/build-data.mjs   (jalankan fetch-osm.mjs dulu)
import { readFile, writeFile, mkdir } from "node:fs/promises";

const CACHE = new URL("./.cache/osm/", import.meta.url);
const OUT = new URL("../public/data/", import.meta.url);
const ATRIBUT = JSON.parse(await readFile(new URL("./data/atribut-ruas.json", import.meta.url), "utf8"));
const ATRIBUSI = "© OpenStreetMap contributors, ODbL";

const bulat = (c) => [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5];

/** Douglas–Peucker sederhana di ruang derajat (toleransi ±2 m) */
function sederhanakan(pts, tol = 0.00002) {
  if (pts.length <= 2) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  let maks = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1e-12;
    const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > maks) [maks, idx] = [d, i];
  }
  if (maks <= tol) return [a, b];
  return [...sederhanakan(pts.slice(0, idx + 1), tol).slice(0, -1), ...sederhanakan(pts.slice(idx), tol)];
}

function gs({ bertanggul, kedalaman_m }) {
  if (bertanggul) return 3;
  if (kedalaman_m <= 3) return 10;
  if (kedalaman_m <= 20) return 15;
  return 30;
}

await mkdir(OUT, { recursive: true });

// --- Sungai ---
const mentah = JSON.parse(await readFile(new URL("sungai-mentah.json", CACHE), "utf8"));
const POLA = { babon: /babon/i, garang: /garang/i, kripik: /kripik/i };
const fiturSungai = [];
const semua = new Map(Object.values(mentah).flat().map((w) => [w.id, w]));
{
  for (const w of semua.values()) {
    if (w.coords.length < 2) continue;
    const kunci = Object.keys(POLA).find((k) => POLA[k].test(w.tags?.name ?? "")) ?? "lain";
    const cfg = { ...ATRIBUT[kunci] };
    if (kunci === "lain" && w.tags?.name) cfg.nama_sungai = w.tags.name;
    const coords = sederhanakan(w.coords.map(bulat));
    const tengah = w.coords[Math.floor(w.coords.length / 2)];
    const ruas = cfg.ruas.find((r) => tengah[1] >= r.lat_min && tengah[1] < r.lat_max) ?? cfg.ruas[0];
    const props = {
      id: `${kunci}-${ruas.id}-${w.id}`,
      nama_sungai: cfg.nama_sungai,
      bertanggul: ruas.bertanggul,
      kedalaman_m: ruas.kedalaman_m,
      offset_m: ruas.offset_m,
      gs_m: gs(ruas),
      ruas: ruas.id,
      osm_way: w.id,
    };
    fiturSungai.push({ type: "Feature", geometry: { type: "LineString", coordinates: coords }, properties: props });
  }
}
await writeFile(
  new URL("sungai.geojson", OUT),
  JSON.stringify({ type: "FeatureCollection", attribution: ATRIBUSI, catatan: ATRIBUT._catatan, features: fiturSungai }),
);

// --- Kecamatan ---
const kec = JSON.parse(await readFile(new URL("kecamatan-mentah.json", CACHE), "utf8"));
const fiturKec = kec.map((k) => {
  const g = k.geojson;
  const ring = (r) => {
    // Ring tertutup: pecah dua supaya Douglas–Peucker tidak melihat garis nol (awal = akhir)
    const pts = r.map(bulat);
    const mid = Math.floor(pts.length / 2);
    const s = [...sederhanakan(pts.slice(0, mid + 1), 0.00003).slice(0, -1), ...sederhanakan(pts.slice(mid), 0.00003)];
    if (s[0][0] !== s.at(-1)[0] || s[0][1] !== s.at(-1)[1]) s.push(s[0]);
    return s;
  };
  const geometry =
    g.type === "Polygon"
      ? { type: "Polygon", coordinates: g.coordinates.map(ring) }
      : { type: "MultiPolygon", coordinates: g.coordinates.map((p) => p.map(ring)) };
  return { type: "Feature", geometry, properties: { nama: k.nama, osm_relation: k.osm_id } };
});
await writeFile(new URL("kecamatan.geojson", OUT), JSON.stringify({ type: "FeatureCollection", attribution: ATRIBUSI, features: fiturKec }));

for (const f of ["sungai.geojson", "kecamatan.geojson"]) {
  const s = (await readFile(new URL(f, OUT))).length;
  console.log(`${f}: ${(s / 1024).toFixed(0)} KB`);
}
