// Aturan laporan dan SLA (M5).
import type { EngineData, HasilCekLaporan, JenisDugaan, LngLat } from "../types";
import { cekKepatuhan } from "./check";
import { jarakTitik } from "./geo";
import { ANOMALI, SLA_HARI_KERJA } from "./rules";

/** ≥ 2 laporan dari perangkat berbeda dalam radius 250 m → Sinyal Anomali */
export function sinyalAnomali(
  titik: LngLat,
  laporan: { titik: LngLat; device_hash: string }[],
  radius_m: number = ANOMALI.radius_m,
): boolean {
  const unik = new Set(laporan.filter((l) => jarakTitik(titik, l.titik) <= radius_m).map((l) => l.device_hash));
  return unik.size >= ANOMALI.min_laporan;
}

const WIB_MS = 7 * 3600 * 1000;

/**
 * Tenggat SLA: tambah n hari kerja (Senin–Jumat, zona WIB) dari waktu mulai.
 * Libur nasional belum diperhitungkan (disebut di README).
 */
export function tenggatSLA(mulai: Date, hariKerja: number = SLA_HARI_KERJA): Date {
  const wib = new Date(mulai.getTime() + WIB_MS);
  let sisa = hariKerja;
  while (sisa > 0) {
    wib.setUTCDate(wib.getUTCDate() + 1);
    const hari = wib.getUTCDay();
    if (hari !== 0 && hari !== 6) sisa--;
  }
  return new Date(wib.getTime() - WIB_MS);
}

/** Sisa waktu SLA dalam ms (negatif = terlambat) */
export function sisaSLA(tenggat: Date, sekarang: Date = new Date()): number {
  return tenggat.getTime() - sekarang.getTime();
}

/** Jenis laporan yang diterima server, urutan sama dengan form lapor */
export const JENIS_DUGAAN_VALID: JenisDugaan[] = [
  "bangunan_dekat_sungai",
  "tanpa_izin",
  "alih_fungsi_sawah",
  "relokasi_belum_jelas",
  "pungutan_tidak_resmi",
  "lainnya",
];

/** Instansi penanggung jawab menurut jenis laporan. Penetapan ini bagian dari simulasi, bukan keputusan resmi. */
export const INSTANSI = {
  tata_ruang: "DPUPR Kabupaten Indramayu",
  pertanian: "Dinas Pertanian Kabupaten Indramayu",
} as const;

export function instansiUntuk(jenis: JenisDugaan): string {
  return jenis === "alih_fungsi_sawah" ? INSTANSI.pertanian : INSTANSI.tata_ruang;
}

/**
 * Cek otomatis di titik laporan (PRD F5: laporan berisi titik, foto, dan hasil cek).
 * Laporan relokasi datang dari penghuni lama, jadi hasilnya memakai bahasa pendampingan.
 */
export function cekLaporan(titik: LngLat, jenis: JenisDugaan, data: EngineData): HasilCekLaporan {
  const r = cekKepatuhan({ titik, pbg: null, hunian_lama: jenis === "relokasi_belum_jelas" }, data);
  return {
    status: r.status,
    skor: r.skor.total,
    pendampingan: r.pendampingan,
    pemeriksaan: r.pemeriksaan.map(({ jenis, nilai, batas, satuan, aturan_keras, indikasi_kasar, dihitung }) => ({ jenis, nilai, batas, satuan, aturan_keras, indikasi_kasar, dihitung })),
  };
}

/** Bentuk kode lacak yang diterima form (huruf besar/kecil bebas) */
export const POLA_KODE_LACAK = /^IM-[A-Z0-9]{4}-[A-Z0-9]{4}$/i;

/** Kode lacak berawalan IM, 8 karakter tanpa huruf/angka yang mirip (0/O, 1/I) */
export function buatKodeLacak(acak: (n: number) => Uint8Array = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n))): string {
  const abjad = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = acak(8);
  let s = "";
  for (const x of b) s += abjad[x % abjad.length];
  return `IM-${s.slice(0, 4)}-${s.slice(4)}`;
}
