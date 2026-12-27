// Ambil batas Kabupaten Indramayu dari Nominatim (OSM, ODbL) lalu tulis packages/engine/src/batas.ts.
// Hanya perlu dijalankan ulang kalau batasnya berubah: node scripts/build-batas.mjs
import { writeFile } from "node:fs/promises";

const url = "https://nominatim.openstreetmap.org/lookup?osm_ids=R10751558&format=json&polygon_geojson=1&polygon_threshold=0.001";
const res = await fetch(url, { headers: { "User-Agent": "indramaju-data-script/0.1" } });
if (!res.ok) throw new Error(`Nominatim ${res.status}`);
const [{ geojson }] = await res.json();
// bagian terbesar = daratan utama; Pulau Biawak dibuang
const cincin = geojson.coordinates.map((p) => p[0]).sort((a, b) => b.length - a.length)[0];
const titik = cincin.map(([x, y]) => [Number(x.toFixed(4)), Number(y.toFixed(4))]).filter((p, i, a) => i === 0 || p.join() !== a[i - 1].join());
if (titik[0].join() !== titik.at(-1).join()) titik.push(titik[0]);
await writeFile(
  new URL("../packages/engine/src/batas.ts", import.meta.url),
  `// Batas Kabupaten Indramayu dari OpenStreetMap (relasi 10751558, ODbL), disederhanakan ke ±100 m.
// Dibuat oleh scripts/build-batas.mjs, jangan edit tangan. Pulau Biawak tidak ikut.
import type { LngLat } from "../types";

// prettier-ignore
export const BATAS_INDRAMAYU: LngLat[] = ${JSON.stringify(titik)};
`,
);
console.log(`batas: ${titik.length} titik`);
