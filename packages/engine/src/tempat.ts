import type { LngLat } from "../types";

/** Satu baris public/data/tempat.json; `dekat` = pusat kecamatan terdekat, hanya untuk membedakan nama kembar */
export type Tempat = { nama: string; dekat: string; titik: LngLat };

const rapat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** "Kec. Losarang, Indramayu" dan "losarang" dianggap sama; "Indramayu" sendiri tetap dicari */
const inti = (q: string) =>
  rapat(
    q
      .trim()
      .replace(/^(desa|kelurahan|kel\.?|kecamatan|kec\.?|kota)\s+/i, "")
      .replace(/[,\s]+(kab(upaten|\.)?\s+)?indramayu$/i, ""),
  );

/** Tempat yang namanya sama atau diawali kata yang diketik; yang persis sama lebih dulu. */
export function cocokkanTempat(daftar: Tempat[], q: string): { persis: boolean; hasil: Tempat[] } {
  const kata = inti(q);
  if (kata.length < 3) return { persis: false, hasil: [] };
  const sama = daftar.filter((t) => rapat(t.nama) === kata);
  const awal = daftar.filter((t) => rapat(t.nama) !== kata && rapat(t.nama).startsWith(kata));
  return { persis: sama.length > 0, hasil: [...sama, ...awal] };
}
