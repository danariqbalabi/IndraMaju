import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CoastCollection, LngLat, Project } from "../types";
import { posisiTitik } from "./wilayah";

const baca = (f: string) => JSON.parse(readFileSync(new URL(`../../../public/data/${f}`, import.meta.url), "utf8"));
const pantai = baca("pantai.geojson") as CoastCollection;
const di = (lat: number, lng: number) => posisiTitik([lng, lat] as LngLat, pantai);

describe("letak titik terhadap Kabupaten Indramayu", () => {
  it("kota dan desa di Indramayu diterima, dari barat sampai selatan", () => {
    for (const [lat, lng] of [[-6.3265, 108.3229], [-6.398, 108.1655], [-6.4482, 107.93], [-6.4318, 108.4373], [-6.3078, 108.3559]] as const) expect(di(lat, lng), `${lat},${lng}`).toBe("dalam");
  });

  it("semua contoh proyek dan pusat kecamatan ada di dalam", () => {
    for (const p of baca("seed/projects.json") as Project[]) expect(posisiTitik(p.titik, pantai), p.id).toBe("dalam");
    for (const k of baca("pusat-kecamatan.json") as { nama: string; titik?: LngLat; pusat?: LngLat }[]) expect(posisiTitik((k.titik ?? k.pusat)!, pantai), k.nama).toBe("dalam");
  });

  it("Laut Jawa dikenali sebagai laut", () => {
    for (const [lat, lng] of [[-6.25, 108.45], [-6.2, 108.0], [-6.1, 108.3], [-6.45, 108.6]] as const) expect(di(lat, lng), `${lat},${lng}`).toBe("laut");
  });

  it("daerah lain ditolak meski masih di kotak pencarian", () => {
    for (const [lat, lng] of [[-6.7367, 108.5296], [-6.2, 106.8], [-6.56, 107.76], [-6.72, 108.3]] as const) expect(di(lat, lng), `${lat},${lng}`).toBe("luar");
  });
});
