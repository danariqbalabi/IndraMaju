import { cocokkanTempat, diIndramayu, type LngLat } from "@indramaju/engine";
import { KOTAK_INDRAMAYU, muatTempat } from "./data-peta";

// Pencarian dua lapis: nama desa dan kecamatan dari /data/tempat.json (ikut aplikasi, selalu tersedia),
// lalu jalan dan alamat dari Photon (OSM). Photon layanan gratis yang kadang mati, jadi tidak boleh jadi satu-satunya.

/** `daftar`: dari daftar nama tempat kita sendiri */
export type HasilTempat = { nama: string; detail: string; titik: LngLat; daftar?: boolean };

const BATAS_MS = 4000;

async function photonSekali(q: string, sinyal?: AbortSignal): Promise<HasilTempat[]> {
  const { barat, selatan, timur, utara } = KOTAK_INDRAMAYU;
  const ac = new AbortController();
  const batal = () => ac.abort();
  sinyal?.addEventListener("abort", batal);
  const batas = setTimeout(batal, BATAS_MS);
  try {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=15&bbox=${barat},${selatan},${timur},${utara}`, { signal: ac.signal });
    if (!res.ok) throw new Error("photon");
    const j = (await res.json()) as { features: { geometry: { coordinates: LngLat }; properties: Record<string, string | undefined> }[] };
    return j.features
      .filter((f) => diIndramayu(f.geometry.coordinates))
      .map(({ geometry, properties: p }) => ({
        nama: p.name || [p.street, p.housenumber].filter(Boolean).join(" ") || "Tanpa nama",
        detail: [p.street && p.name ? p.street : null, p.district, p.city ?? p.county].filter(Boolean).join(", "),
        titik: geometry.coordinates,
      }));
  } finally {
    clearTimeout(batas);
    sinyal?.removeEventListener("abort", batal);
  }
}

/** Gagal sekali dicoba lagi: gangguan Photon biasanya sesaat. */
async function photon(q: string, sinyal?: AbortSignal) {
  try {
    return await photonSekali(q, sinyal);
  } catch (e) {
    if (sinyal?.aborted) throw e;
    await new Promise((r) => setTimeout(r, 500));
    if (sinyal?.aborted) throw e;
    return photonSekali(q, sinyal);
  }
}

/**
 * Paling banyak 5 hasil, semuanya di Kabupaten Indramayu; galat hanya kalau Photon gagal dan daftar kita juga kosong.
 * `cepat`: nama yang persis sama langsung dipakai tanpa menunggu Photon. `lokalDulu`: dipanggil dengan hasil daftar kita selagi menunggu.
 */
export async function cariTempat(
  q: string,
  { sinyal, cepat, lokalDulu }: { sinyal?: AbortSignal; cepat?: boolean; lokalDulu?: (h: HasilTempat[]) => void } = {},
): Promise<HasilTempat[]> {
  const { persis, hasil } = cocokkanTempat(await muatTempat().catch(() => []), q);
  const lokal = hasil.slice(0, 4).map((t): HasilTempat => ({ nama: t.nama, detail: t.dekat === t.nama ? "Indramayu" : `dekat ${t.dekat}`, titik: t.titik, daftar: true }));
  if (cepat && persis) return lokal;
  if (lokal.length && !sinyal?.aborted) lokalDulu?.(lokal);
  try {
    const luar = (await photon(q, sinyal)).filter((h) => !lokal.some((l) => l.nama === h.nama));
    return [...lokal, ...luar].slice(0, 5);
  } catch (e) {
    if (lokal.length && !sinyal?.aborted) return lokal;
    throw sinyal?.aborted ? new DOMException("dibatalkan", "AbortError") : e;
  }
}
