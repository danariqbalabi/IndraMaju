import { LABEL_FLAG, LABEL_STATUS_KASUS, LABEL_STATUS_KEPATUHAN, type PermitFlag, type StatusKasus, type StatusKepatuhan } from "@indramaju/engine/types";

// Bahasa sehari-hari untuk istilah resmi di mesin. Istilah resminya tetap ada di tooltip dan di data unduhan.
// Isinya tetap dugaan, bukan putusan: jangan diganti jadi "melanggar" atau "ilegal".

export const NAMA_KASUS: Record<StatusKasus, string> = {
  terpantau: "Baru masuk",
  sinyal_anomali: "Banyak yang melapor",
  verifikasi_dinas: "Diperiksa dinas",
  klarifikasi: "Tahap jawaban",
  selesai: "Selesai",
  ditindaklanjuti: "Ditindaklanjuti",
};

export const NAMA_KEPATUHAN: Record<StatusKepatuhan, string> = {
  patuh: "Sesuai aturan",
  perlu_verifikasi: "Perlu dicek lagi",
  indikasi_pelanggaran: "Diduga melanggar",
  indikasi_maladministrasi: "Izinnya janggal",
};

export const NAMA_TANDA: Record<PermitFlag, string> = {
  maladministrasi: "Izin di lokasi terlarang",
  ketidaksesuaian_izin: "Beda dengan izinnya",
};

/** alasan izin janggal dari mesin, diringkas jadi satu kalimat biasa; kalimat lengkapnya tetap ditampilkan di bawahnya */
export function alasanSingkat(a: string) {
  const id = (n: string) => n.replace(".", ",");
  let m;
  if (a.includes("berada di sawah lindung")) return "Izinnya terbit, padahal lahannya sawah lindung.";
  if ((m = /jarak efektif ke sungai ([\d.]+) ?m? kurang dari sempadan ([\d.]+)/.exec(a))) return `Izinnya terbit, padahal cuma ${id(m[1]!)} m dari sungai. Batasnya ${id(m[2]!)} m.`;
  if ((m = /jarak ke garis pantai ([\d.]+) ?m? kurang dari sempadan ([\d.]+)/.exec(a))) return `Izinnya terbit, padahal kira-kira ${id(m[1]!)} m dari pantai. Batasnya ${id(m[2]!)} m.`;
  if ((m = /KDB terukur ([\d.]+)% melebihi batas zona ([\d.]+)%/.exec(a))) return `Bangunannya menutup ${id(m[1]!)}% lahan, padahal di sini paling banyak ${id(m[2]!)}%.`;
  if ((m = /KDB di dokumen PBG ([\d.]+)%, KDB terukur dari poligon tapak ([\d.]+)%/.exec(a))) return `Di izin tertulis ${id(m[1]!)}% lahan, di lapangan ${id(m[2]!)}%.`;
  return a;
}

/** nama sehari-hari untuk status apa pun yang muncul di catatan */
export function namaStatus(s: string | null) {
  if (s === null) return "–";
  return (NAMA_KASUS as Record<string, string>)[s] ?? (NAMA_KEPATUHAN as Record<string, string>)[s] ?? s;
}

/** istilah resminya, untuk tooltip */
export function istilahResmi(s: string) {
  return (LABEL_STATUS_KASUS as Record<string, string>)[s] ?? (LABEL_STATUS_KEPATUHAN as Record<string, string>)[s] ?? (LABEL_FLAG as Record<string, string>)[s];
}
