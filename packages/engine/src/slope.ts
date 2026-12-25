// Kemiringan lereng. Utama: grid DEMNAS terkuantisasi. Cadangan: Open-Meteo (indikasi kasar).
import type { LngLat, SlopeManifest, SlopeResult, SlopeTile } from "../types";
import { geserTitik } from "./geo";

/** Id tile untuk titik: "x_y" dengan x = floor(lng / tile_deg), y = floor(lat / tile_deg) */
export function tileIdFor(titik: LngLat, tile_deg: number): string {
  return `${Math.floor(titik[0] / tile_deg)}_${Math.floor(titik[1] / tile_deg)}`;
}

/** Baca nilai lereng (%) dari tile; null bila di luar tile atau nodata */
export function lerengDariTile(tile: SlopeTile, titik: LngLat): number | null {
  const col = Math.floor((titik[0] - tile.origin_lng) / tile.cell_deg);
  const row = Math.floor((tile.origin_lat - titik[1]) / tile.cell_deg);
  if (col < 0 || row < 0 || col >= tile.cols || row >= tile.rows) return null;
  const v = tile.data[row * tile.cols + col];
  if (v === undefined || v === tile.nodata) return null;
  return v / tile.scale;
}

/** Jarak sampel Open-Meteo (m). Harus ≥ 100 m karena DEM ±90 m; 30 m jatuh di sel yang sama. */
export const JARAK_SAMPEL_OPEN_METEO = 100;

/** Lima titik sampel: pusat, utara, selatan, timur, barat */
export function titikSampel(titik: LngLat, jarak = JARAK_SAMPEL_OPEN_METEO): LngLat[] {
  return [titik, geserTitik(titik, jarak, 0), geserTitik(titik, -jarak, 0), geserTitik(titik, 0, jarak), geserTitik(titik, 0, -jarak)];
}

/** p = 100·√((∂z/∂x)² + (∂z/∂y)²), beda hingga pusat dari elevasi [pusat, U, S, T, B] */
export function lerengDariElevasi(elev: number[], jarak = JARAK_SAMPEL_OPEN_METEO): number {
  const [, u, s, t, b] = elev;
  if ([u, s, t, b].some((x) => x === undefined || !Number.isFinite(x))) throw new Error("elevasi tidak lengkap");
  const dzdx = (t! - b!) / (2 * jarak);
  const dzdy = (u! - s!) / (2 * jarak);
  return 100 * Math.sqrt(dzdx ** 2 + dzdy ** 2);
}

type FetchFn = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export async function lerengOpenMeteo(titik: LngLat, fetchFn: FetchFn = fetch): Promise<SlopeResult> {
  const pts = titikSampel(titik);
  const lat = pts.map((p) => p[1].toFixed(6)).join(",");
  const lng = pts.map((p) => p[0].toFixed(6)).join(",");
  const res = await fetchFn(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`);
  if (!res.ok) throw new Error("Open-Meteo gagal");
  const body = (await res.json()) as { elevation?: number[] };
  if (!body.elevation || body.elevation.length !== 5) throw new Error("respons Open-Meteo tidak valid");
  return { persen: lerengDariElevasi(body.elevation), sumber: "open_meteo", indikasi_kasar: true };
}

/**
 * Resolve lereng: coba grid DEMNAS, kalau tidak ada pakai Open-Meteo, kalau gagal null.
 * `muatTile` disediakan pemanggil (mis. fetch `/data/slope/${id}.json` dengan cache).
 */
export async function ambilLereng(
  titik: LngLat,
  opsi: {
    manifest: SlopeManifest | null;
    muatTile: (id: string) => Promise<SlopeTile | null>;
    fetchFn?: FetchFn;
  },
): Promise<SlopeResult | null> {
  if (opsi.manifest) {
    const id = tileIdFor(titik, opsi.manifest.tile_deg);
    if (opsi.manifest.tiles.includes(id)) {
      const tile = await opsi.muatTile(id).catch(() => null);
      const p = tile ? lerengDariTile(tile, titik) : null;
      if (p !== null) return { persen: p, sumber: "demnas", indikasi_kasar: false };
    }
  }
  try {
    return await lerengOpenMeteo(titik, opsi.fetchFn);
  } catch {
    return null;
  }
}
