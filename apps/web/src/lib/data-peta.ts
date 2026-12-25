"use client";

import {
  type EngineData,
  type LngLat,
  type Polygon,
  type CoastCollection,
  type RiverCollection,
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

export const muatPantai = () => json<CoastCollection>("/data/pantai.geojson");

export async function muatDataEngine(): Promise<EngineData> {
  const [zona, sungai, pantai] = await Promise.all([muatZona(), muatSungai(), muatPantai()]);
  return { zona, sungai, pantai };
}

/** Batas kotak Kabupaten Indramayu, dipakai geocoder dan batas peta */
export const KOTAK_INDRAMAYU = { barat: 107.75, selatan: -6.75, timur: 108.65, utara: -6.1 } as const;
export const PUSAT_PETA: LngLat = [108.3229, -6.3265];
