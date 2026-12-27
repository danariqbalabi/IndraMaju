// Letak titik terhadap Kabupaten Indramayu: di dalam, di laut, atau di daerah lain.
import type { CoastCollection, LngLat } from "../types";
import { BATAS_INDRAMAYU } from "./batas";
import { titikDalamPoligon } from "./geo";

const POLIGON = { type: "Polygon" as const, coordinates: [BATAS_INDRAMAYU] };
/** Batasnya disederhanakan, jadi titik sedikit di luar garis masih diterima */
const TOLERANSI_BATAS_M = 300;
/** Muara, tambak, dan abrasi membuat garis pantai bergeser */
const TOLERANSI_LAUT_M = 100;
/** Lebih jauh dari ini, garis pantai Indramayu tidak bisa dipakai menebak laut atau darat */
const JANGKAUAN_PANTAI_M = 40_000;

/** Jarak (m) ke garis bersegmen, dan sisinya: silang > 0 berarti di kiri arah garis. Proyeksi datar lokal. */
function terdekat([lng, lat]: LngLat, garis: LngLat[][]): { jarak: number; silang: number } {
  const ky = 111_320;
  const kx = ky * Math.cos((lat * Math.PI) / 180);
  let jarak = Infinity;
  let silang = 0;
  for (const g of garis) {
    for (let i = 1; i < g.length; i++) {
      const ax = (g[i - 1]![0] - lng) * kx;
      const ay = (g[i - 1]![1] - lat) * ky;
      const dx = (g[i]![0] - lng) * kx - ax;
      const dy = (g[i]![1] - lat) * ky - ay;
      const p2 = dx * dx + dy * dy;
      if (p2 === 0) continue;
      const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / p2));
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      const c = (dy * ax - dx * ay) / Math.sqrt(p2);
      // di sudut, dua segmen sama dekatnya: yang sisinya paling jelas yang dipakai
      if (d < jarak - 0.01 || (d <= jarak + 0.01 && Math.abs(c) > Math.abs(silang))) {
        jarak = Math.min(d, jarak);
        silang = c;
      }
    }
  }
  return { jarak, silang };
}

export type PosisiTitik = "dalam" | "laut" | "luar";

export function diIndramayu(titik: LngLat): boolean {
  return titikDalamPoligon(titik, POLIGON) || terdekat(titik, [BATAS_INDRAMAYU]).jarak <= TOLERANSI_BATAS_M;
}

/** Garis pantai OSM selalu digambar dengan daratan di sisi kirinya, jadi sisi kanan berarti laut. */
export function posisiTitik(titik: LngLat, pantai: CoastCollection): PosisiTitik {
  const p = terdekat(titik, pantai.features.map((f) => f.geometry.coordinates));
  if (p.silang < 0 && p.jarak > TOLERANSI_LAUT_M && p.jarak < JANGKAUAN_PANTAI_M) return "laut";
  return diIndramayu(titik) ? "dalam" : "luar";
}
