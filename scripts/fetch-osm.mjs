// Ambil garis sungai demo dan batas kecamatan dari OpenStreetMap (ODbL).
// Overpass publik sering down/terblokir, jadi skrip ini memakai:
//  - Nominatim untuk titik awal (way id) dan poligon kecamatan
//  - OSM API 0.6 untuk menelusuri way sungai yang tersambung (nama sama)
// Pakai: node scripts/fetch-osm.mjs   → hasil mentah di scripts/.cache/osm/
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const UA = "semaruang-data-script/0.1";
const CACHE = new URL("./.cache/osm/", import.meta.url);
const BBOX = { minLng: 110.3, maxLng: 110.56, minLat: -7.17, maxLat: -6.97 }; // Semarang Atas
const SUNGAI = [
  { kunci: "babon", cari: "Kali Babon", pola: /babon/i },
  { kunci: "garang", cari: "Kali Garang", pola: /garang/i },
  { kunci: "kripik", cari: "Kripik", pola: /kripik/i },
];
const KECAMATAN = ["Tembalang", "Banyumanik", "Pedurungan", "Gunungpati", "Candisari"];

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function ambil(url, cacheName) {
  const f = new URL(cacheName, CACHE);
  if (existsSync(f)) return JSON.parse(await readFile(f, "utf8"));
  for (let coba = 0; coba < 4; coba++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) {
      const j = await res.json();
      await writeFile(f, JSON.stringify(j));
      await tidur(400);
      return j;
    }
    await tidur(2000 * (coba + 1));
  }
  throw new Error(`gagal: ${url}`);
}

const dalamBbox = ([lng, lat]) => lng >= BBOX.minLng && lng <= BBOX.maxLng && lat >= BBOX.minLat && lat <= BBOX.maxLat;

async function nominatim(q, extra = "") {
  const vb = `${BBOX.minLng},${BBOX.maxLat},${BBOX.maxLng},${BBOX.minLat}`;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=50&dedupe=0&bounded=1&viewbox=${vb}&q=${encodeURIComponent(q)}${extra}`;
  const r = await ambil(url, `nom-${q.replace(/\W+/g, "_")}${extra ? "-poly" : ""}.json`);
  await tidur(1100); // kebijakan Nominatim: maks 1 req/detik
  return r;
}

async function wayFull(id) {
  const j = await ambil(`https://api.openstreetmap.org/api/0.6/way/${id}/full.json`, `way-${id}.json`);
  const nodes = new Map(j.elements.filter((e) => e.type === "node").map((n) => [n.id, [n.lon, n.lat]]));
  const way = j.elements.find((e) => e.type === "way");
  return { id, tags: way.tags ?? {}, nodeIds: way.nodes, coords: way.nodes.map((n) => nodes.get(n)) };
}

async function wayDiNode(nodeId) {
  const j = await ambil(`https://api.openstreetmap.org/api/0.6/node/${nodeId}/ways.json`, `node-${nodeId}.json`);
  return j.elements;
}

async function telusuriSungai({ kunci, cari, pola }) {
  const awal = (await nominatim(cari)).filter((r) => r.osm_type === "way" && pola.test(r.name ?? ""));
  const antre = awal.map((r) => r.osm_id);
  const dikunjungi = new Set();
  const hasil = [];
  while (antre.length) {
    const id = antre.shift();
    if (dikunjungi.has(id)) continue;
    dikunjungi.add(id);
    const w = await wayFull(id);
    if (w.tags.waterway !== "river" || !pola.test(w.tags.name ?? "")) continue;
    if (!w.coords.some(dalamBbox)) continue;
    hasil.push(w);
    for (const ujung of [w.nodeIds[0], w.nodeIds.at(-1)]) {
      for (const tetangga of await wayDiNode(ujung)) {
        if (!dikunjungi.has(tetangga.id) && tetangga.tags?.waterway === "river" && pola.test(tetangga.tags?.name ?? "")) {
          antre.push(tetangga.id);
        }
      }
    }
  }
  console.log(`${kunci}: ${hasil.length} way`);
  return hasil;
}

/** Ambil semua way waterway=river dalam bbox lewat /map; pecah 4 bila node > 50rb atau respons rusak */
async function riverDiTile(minLng, minLat, size, out) {
  const nama = `tile_${minLng.toFixed(4)}_${minLat.toFixed(4)}_${size}.json`;
  const f = new URL(nama, CACHE);
  let j = null;
  if (existsSync(f)) j = JSON.parse(await readFile(f, "utf8"));
  else {
    const url = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${minLng},${minLat},${minLng + size},${minLat + size}`;
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    const teks = await res.text();
    await tidur(1000);
    try {
      if (!res.ok) throw new Error(teks.slice(0, 80));
      const full = JSON.parse(teks);
      const nodes = new Map(full.elements.filter((e) => e.type === "node").map((n) => [n.id, [n.lon, n.lat]]));
      j = full.elements
        .filter((e) => e.type === "way" && e.tags?.waterway === "river")
        .map((w) => ({ id: w.id, tags: w.tags, nodeIds: w.nodes, coords: w.nodes.map((n) => nodes.get(n)).filter(Boolean) }));
      await writeFile(f, JSON.stringify(j));
    } catch {
      const h = size / 2;
      for (const [dx, dy] of [[0, 0], [h, 0], [0, h], [h, h]]) await riverDiTile(minLng + dx, minLat + dy, h, out);
      return;
    }
  }
  for (const w of j) out.set(w.id, w);
}

/** Koridor demo Semarang Atas (Gunungpati–Banyumanik–Tembalang) */
const KORIDOR = { minLng: 110.36, maxLng: 110.51, minLat: -7.12, maxLat: -7.03 };

await mkdir(CACHE, { recursive: true });

const sungai = {};
for (const s of SUNGAI) sungai[s.kunci] = await telusuriSungai(s);

const koridor = new Map();
for (let lng = KORIDOR.minLng; lng < KORIDOR.maxLng - 1e-9; lng += 0.03) {
  for (let lat = KORIDOR.minLat; lat < KORIDOR.maxLat - 1e-9; lat += 0.03) {
    await riverDiTile(Number(lng.toFixed(4)), Number(lat.toFixed(4)), 0.03, koridor);
  }
}
const sudah = new Set(Object.values(sungai).flat().map((w) => w.id));
sungai.lain = [...koridor.values()].filter((w) => !sudah.has(w.id));
console.log(`koridor: ${koridor.size} way river, ${sungai.lain.length} tambahan`);
await writeFile(new URL("sungai-mentah.json", CACHE), JSON.stringify(sungai));

const kec = [];
for (const nama of KECAMATAN) {
  const r = await nominatim(`Kecamatan ${nama}, Kota Semarang`, "&polygon_geojson=1&polygon_threshold=0.0003");
  const b = r.find((x) => x.category === "boundary" && x.type === "administrative" && x.geojson?.type?.includes("Polygon"));
  if (!b) {
    console.warn(`kecamatan ${nama} tidak ditemukan`);
    continue;
  }
  kec.push({ nama, osm_id: b.osm_id, geojson: b.geojson });
  console.log(`kecamatan ${nama}: ${b.geojson.type}`);
}
await writeFile(new URL("kecamatan-mentah.json", CACHE), JSON.stringify(kec));
