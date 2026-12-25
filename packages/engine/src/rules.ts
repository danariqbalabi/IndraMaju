// Konstanta aturan. Sumber: docs/PRD.md "Spesifikasi mesin".
// Jangan ubah angka di sini tanpa konfirmasi Danar. Nilai berstatus "cek" belum diverifikasi ke dokumen resmi.
import type { DasarHukum } from "../types";

export const DASAR = {
  sempadan: {
    rujukan: "Permen PUPR 28/PRT/M/2015 tentang Penetapan Garis Sempadan Sungai dan Danau (kawasan perkotaan)",
    url: "https://peraturan.go.id/files/bn772-2015.pdf",
    status_verifikasi: "terverifikasi",
  },
  zona: {
    rujukan: "RDTR Kota Semarang (poligon zona disederhanakan untuk simulasi)",
    status_verifikasi: "cek",
  },
  lereng: {
    rujukan:
      "Perda Kota Semarang 14/2011 tentang RTRW Pasal 59 ayat (1): kawasan berkelerengan di atas 40% berfungsi lindung (resapan air); Keppres 32/1990 Pasal 8 huruf b: lereng lapangan 40% atau lebih sebagai kriteria hutan lindung",
    url: "https://peraturan.bpk.go.id/Download/333246/Kota%20Semarang%20Perda%2014%202011.pdf",
    status_verifikasi: "terverifikasi",
  },
  kdb: {
    rujukan:
      "Ketentuan intensitas pemanfaatan ruang RDTR Kota Semarang (KDB maksimum per zona). Pembanding resmi: Perwal Kota Semarang 2/2024 RDTR Kecamatan Tugu Pasal 39 dan lampiran KDB (K-1 60%, R-1 60%, BA 0%). RDTR Banyumanik/Tembalang belum ditemukan berlaku; zona demo tetap SIMULASI",
    url: "https://jdih.semarangkota.go.id/assets/public/data_dokumen/2024perwal333_002.pdf",
    status_verifikasi: "cek",
  },
  hidrologi: {
    rujukan: "SNI 2415:2016 Tata cara perhitungan debit banjir rencana (koefisien limpasan, metode rasional)",
    status_verifikasi: "cek",
  },
  pbg: {
    rujukan:
      "PP 16/2021 Pasal 253 ayat (7)-(10): pendaftaran lewat SIMBG (data pemohon/pemilik, data bangunan gedung, dokumen rencana teknis), pemeriksaan pemenuhan standar teknis, pernyataan pemenuhan standar teknis; konsultasi tanpa biaya (ayat 8). Pasal 255 ayat (1): pemeriksaan dokumen arsitektur, lalu struktur, mekanikal, elektrikal, plambing",
    url: "https://peraturan.bpk.go.id/Details/161846/pp-no-16-tahun-2021",
    status_verifikasi: "terverifikasi",
  },
  konsultasi_pbg: {
    rujukan:
      "PP 16/2021 Pasal 254 ayat (8): pemeriksaan oleh TPA paling banyak 5 kali dalam paling lama 28 hari kerja; Pasal 257 ayat (1): rumah tinggal tunggal 1 lantai ≤ 72 m² atau 2 lantai ≤ 90 m² (diperiksa TPT) paling lama 5 hari kerja",
    url: "https://peraturan.bpk.go.id/Details/161846/pp-no-16-tahun-2021",
    status_verifikasi: "terverifikasi",
  },
  kkpr: {
    rujukan:
      "PP 21/2021 Pasal 116-118: KKPR kegiatan nonberusaha lewat konfirmasi atau persetujuan KKPR, konfirmasi berdasarkan RDTR; PP 28/2025 Pasal 12 ayat (1) huruf a: KKPR persyaratan dasar perizinan berusaha",
    url: "https://peraturan.go.id/files3/pp-no-21-tahun-2021_asli.pdf",
    status_verifikasi: "terverifikasi",
  },
  nib: {
    rujukan: "PP 28/2025 Pasal 206 ayat (1) dan (4): NIB wajib dimiliki setiap pelaku usaha sebagai identitas registrasi kegiatan usaha",
    url: "https://jdih.kemenkeu.go.id/api/download/b71d04f2-c2be-4eaa-9637-c944ae584f46/2025PP028.pdf",
    status_verifikasi: "terverifikasi",
  },
  lingkungan: {
    rujukan:
      "PP 28/2025 Pasal 12 ayat (1) huruf b dan Pasal 78 ayat (2)-(3): persetujuan lingkungan berdasarkan Amdal, UKL-UPL, atau SPPL sesuai dampak usaha/kegiatan",
    url: "https://jdih.kemenkeu.go.id/api/download/b71d04f2-c2be-4eaa-9637-c944ae584f46/2025PP028.pdf",
    status_verifikasi: "terverifikasi",
  },
  retribusi: {
    rujukan:
      "Perda Kota Semarang 10/2023 tentang Pajak Daerah dan Retribusi Daerah sebagaimana diubah Perda 4/2025 (diundangkan 18 Juni 2025), Lampiran III angka 1 (Pelayanan Persetujuan Bangunan Gedung)",
    url: "https://peraturan.bpk.go.id/Details/322467/perda-kota-semarang-no-4-tahun-2025",
    status_verifikasi: "terverifikasi",
  },
} as const satisfies Record<string, DasarHukum>;

/** Bobot skor risiko R = 35z + 30s + 20l + 15k */
export const BOBOT = { z: 35, s: 30, l: 20, k: 15 } as const;

/** R ≥ ambang ini → Perlu Verifikasi (bila tidak ada aturan keras dilanggar) */
export const AMBANG_SKOR = 40;

/** Garis sempadan minimum kawasan perkotaan (m), Permen PUPR 28/2015 */
export const GS = {
  bertanggul: 3,
  dangkal: 10, // tidak bertanggul, kedalaman ≤ 3 m
  sedang: 15, // tidak bertanggul, kedalaman > 3–20 m
  dalam: 30, // tidak bertanggul, kedalaman > 20 m
} as const;

/** Pita peringatan sempadan: s menurun linear sampai 1,5 × GS */
export const FAKTOR_PITA_SEMPADAN = 1.5;

export const LERENG = {
  /** Di bawah ini l = 0 */
  mulai: 15,
  /** Di atas atau sama dengan ini l = 1 dan aturan keras */
  lindung: 40,
  kelas: [8, 15, 25, 40] as const,
} as const;

export const SKOR_ZONA = {
  lindung: 1,
  resapan: 1,
  rawan_bencana: 0.6,
  permukiman: 0,
  perdagangan_jasa: 0,
} as const;

/** Toleransi selisih KDB izin vs terukur (poin persen) */
export const TOLERANSI_KDB = 10;

/** Laporan unik minimum dalam radius untuk status Sinyal Anomali */
export const ANOMALI = { radius_m: 250, min_laporan: 2 } as const;

/** SLA verifikasi dinas */
export const SLA_HARI_KERJA = 5;

/** Batas laporan per perangkat per hari */
export const BATAS_LAPORAN_HARIAN = 3;

export const HIDRO = {
  c_kedap: 0.9, // [cek] SNI 2415:2016
  c_lolos: 0.25, // [cek] SNI 2415:2016
  manning_beton: 0.015,
  /**
   * [cek] Batas luas tangkapan metode rasional. 2,5 km² adalah nilai yang umum dipakai di literatur
   * hidrologi Indonesia, belum dicocokkan ke SNI. Ganti setelah task 2.5.
   */
  batas_luas_rasional_km2: 2.5,
} as const;

/**
 * Retribusi PBG Kota Semarang. Sumber: Perda Kota Semarang 4/2025 (mengubah Perda 10/2023), Lampiran III angka 1; angka sama dengan versi 2023
 * (SHST huruf B, Ilo huruf C, tabel It huruf D, tabel Ibg huruf E, koefisien lantai huruf F).
 * Rumus: Nr = LLt × (Ilo × SHST) × It × Ibg;  It = If × Σ(bp × Ip) × Fm.
 */
export const RETRIBUSI_PBG = {
  shst_rp_m2: 6_020_000,
  indeks_lokalitas: 0.005,
  indeks_bg_terbangun_baru: 1,
  /** Bobot parameter (bp) */
  bobot: { kompleksitas: 0.3, permanensi: 0.2, ketinggian: 0.5 },
  /** Indeks parameter (Ip): sederhana 1 / tidak sederhana 2; non-permanen 1 / permanen 2 */
  indeks_kompleksitas: { sederhana: 1, tidak_sederhana: 2 },
  indeks_permanensi: { non_permanen: 1, permanen: 2 },
  /** Faktor kepemilikan Fm: perorangan atau badan usaha = 1 (negara = 0, tidak dipakai di simulasi) */
  fm_swasta: 1,
  /** Indeks fungsi (If). Hunian: LLt < 100 m² = 0,15, di atasnya 0,17. Campuran: LLt < 500 m² = 0,6, di atasnya 0,8. */
  indeks_fungsi: {
    hunian: { kecil: 0.15, besar: 0.17, batas_m2: 100 },
    usaha: 0.7,
    campuran: { kecil: 0.6, besar: 0.8, batas_m2: 500 },
  },
  /** Koefisien jumlah lantai (KL), indeks 0 = lantai 1. Lantai > 60: 1,862 + 0,003 × (n − 60). */
  koefisien_lantai: [
    1, 1.09, 1.12, 1.135, 1.162, 1.197, 1.236, 1.265, 1.299, 1.333, 1.364, 1.393, 1.42, 1.445, 1.468, 1.489, 1.508, 1.525, 1.541, 1.556,
    1.57, 1.584, 1.597, 1.61, 1.622, 1.634, 1.645, 1.656, 1.666, 1.676, 1.686, 1.695, 1.704, 1.713, 1.722, 1.73, 1.738, 1.746, 1.754,
    1.761, 1.768, 1.775, 1.782, 1.789, 1.795, 1.801, 1.807, 1.813, 1.818, 1.823, 1.828, 1.833, 1.837, 1.841, 1.845, 1.849, 1.853,
    1.856, 1.859, 1.862,
  ],
} as const;

export function koefisienLantai(n: number): number {
  const lantai = Math.max(1, Math.floor(n));
  if (lantai <= 60) return RETRIBUSI_PBG.koefisien_lantai[lantai - 1]!;
  return 1.862 + 0.003 * (lantai - 60);
}

/**
 * Hujan harian maksimum rencana R24 (mm) Semarang, per periode ulang (tahun).
 * INDIKASI KASAR, bukan data stasiun harian: Gumbel dari maksimum tahunan ERA5 (Open-Meteo) 2010-2025,
 * dikali rasio total bulanan BMKG/ERA5 (1,37; stasiun WMO 96835 dan 96839, Jan 2025 - Nov 2026).
 * Reproduksi: python -I scripts/hitung-r24.py. Status [cek]; ganti dengan data harian BMKG bila ada.
 */
export const HUJAN_RENCANA = {
  r24_mm: { 2: 100, 5: 143, 10: 171, 25: 207 },
  default_periode_ulang: 10,
  rasio_koreksi_bmkg: 1.37,
  label: "Estimasi ERA5 dikoreksi total bulanan BMKG, indikasi kasar",
  status_verifikasi: "cek",
} as const;
