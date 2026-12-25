import turfArea from "@turf/area";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import pointToLineDistance from "@turf/point-to-line-distance";
import type { LineString, LngLat, Polygon } from "../types";

const R_BUMI = 6371008.8;

/** Luas poligon (m²) */
export function luasM2(poly: Polygon): number {
  return turfArea(poly);
}

export function titikDalamPoligon(titik: LngLat, poly: Polygon): boolean {
  return booleanPointInPolygon(titik, poly);
}

/** Jarak titik ke garis (m), geodesik */
export function jarakKeGaris(titik: LngLat, garis: LineString): number {
  return pointToLineDistance(titik, garis, { units: "meters" });
}

/** Jarak haversine dua titik (m) */
export function jarakTitik(a: LngLat, b: LngLat): number {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLng = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R_BUMI * Math.asin(Math.sqrt(h));
}

/** Geser titik sejauh meter ke utara (+) / timur (+). Pendekatan lokal, cukup untuk jarak < 1 km. */
export function geserTitik(titik: LngLat, utara_m: number, timur_m: number): LngLat {
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * Math.cos((titik[1] * Math.PI) / 180);
  return [titik[0] + timur_m / mPerDegLng, titik[1] + utara_m / mPerDegLat];
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const bulat = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
