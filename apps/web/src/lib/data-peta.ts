"use client";

import {
  ambilLereng,
  type EngineData,
  type LngLat,
  type Polygon,
  type RiverCollection,
  type SlopeManifest,
  type SlopeResult,
  type SlopeTile,
  type ZoneCollection,
} from "@indramaju/engine";

// Data statis yang dimuat browser dari /data (disalin dari public/data oleh scripts/salin-data.mjs).
// Di-cache per sesi; engine jalan di browser (PRD: perhitungan aturan di browser).

export type KecamatanCollection = {
  type: "FeatureCollection";
  features: { type: "Feature"; geometry: Polygon; properties: { nama: string } }[];
};

const cache = new Map<string, Promise<unknown>>();

function json<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Gagal memuat ${url}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

export const muatZona = () => json<ZoneCollection>("/data/zona.geojson");
export const muatSungai = () => json<RiverCollection>("/data/sungai.geojson");
export const muatKecamatan = () => json<KecamatanCollection>("/data/kecamatan.geojson");

export async function muatDataEngine(): Promise<EngineData> {
  const [zona, sungai] = await Promise.all([muatZona(), muatSungai()]);
  return { zona, sungai };
}

/** Lereng di titik: grid DEMNAS dulu, cadangan Open-Meteo (berlabel indikasi kasar). */
export async function lerengDi(titik: LngLat): Promise<SlopeResult | null> {
  const manifest = await json<SlopeManifest>("/data/slope/manifest.json").catch(() => null);
  return ambilLereng(titik, {
    manifest,
    muatTile: (id) => json<SlopeTile>(`/data/slope/${id}.json`).catch(() => null),
  });
}

/** Lereng proyek seed sudah diambil dari grid DEMNAS saat build seed (scripts/build-seed.mts). */
export const lerengProyek = (persen: number | null): SlopeResult | null =>
  persen === null ? null : { persen, sumber: "demnas", indikasi_kasar: false };

/** Batas kotak Kota Semarang, dipakai geocoder dan batas peta */
export const KOTAK_SEMARANG = { barat: 110.27, selatan: -7.15, timur: 110.52, utara: -6.93 } as const;
export const PUSAT_PETA: LngLat = [110.45, -7.05];
