// Konstanta aturan. Sumber: PRD IndraMaju bagian 6 (docs/PRD-IndraMaju.pdf) dan docs/SUMBER-ATURAN.md.
// Jangan ubah angka di sini tanpa konfirmasi Danar. Nilai berstatus "cek" belum boleh tampil sebagai fakta.
import type { DasarHukum, KategoriZona } from "../types";

/**
 * status_verifikasi "cek" = nilainya dari PRD tetapi belum dicocokkan dengan PDF asli peraturan (D9);
 * layar menampilkan tanda [cek]. Setelah dicocokkan: ubah jadi "terverifikasi" di sini,
 * jalankan `npm run data:build`, lalu perbarui docs/SUMBER-ATURAN.md.
 */
export const DASAR = {
  sawah_lindung: {
    rujukan:
      "UU 41/2009 Pasal 44 ayat (1)-(3): lahan yang sudah ditetapkan sebagai Lahan Pertanian Pangan Berkelanjutan (LP2B) dilarang dialihfungsikan, kecuali untuk kepentingan umum dengan kajian, rencana, pembebasan hak, dan lahan pengganti. Ayat (2) diubah UU 6/2023 Pasal 124 angka 1 (menambah Proyek Strategis Nasional) dan dimaknai Putusan MK 112/PUU-XXIII/2025: lahan pengganti yang setara tetap wajib. Pasal 50 ayat (1): izin yang mengakibatkan alih fungsi batal demi hukum, kecuali untuk kepentingan umum",
    status_verifikasi: "terverifikasi",
  },
  izin_sawah_lindung: {
    rujukan: "UU 41/2009 Pasal 50 (izin alih fungsi LP2B batal demi hukum, kecuali kepentingan umum) dan Pasal 73 (pejabat penerbit izin dapat dipidana)",
    status_verifikasi: "terverifikasi",
  },
  zona: {
    rujukan:
      "Perda Kabupaten Indramayu 9/2024 tentang RTRW 2024-2044 dan Perbup Indramayu 50/2023 tentang RDTR Kawasan Perkotaan Indramayu 2023-2043, ketentuan kegiatan per zona di Lampiran V. Poligon sawah lindung dan zona digambar tim sebagai SIMULASI: poligon LP2B resmi belum ditemukan dalam versi terbuka",
    status_verifikasi: "terverifikasi",
  },
  perlindungan_setempat: {
    rujukan:
      "Perbup Indramayu 50/2023 (RDTR Perkotaan Indramayu), Lampiran V: di zona PS, konstruksi gedung hunian hanya diizinkan bersyarat (kode B5, bukti kepemilikan tanah) dan pergudangan tidak diizinkan. Lampiran VI: KDB maksimum 10%",
    status_verifikasi: "terverifikasi",
  },
  sempadan: {
    rujukan:
      "Permen PUPR 28/PRT/M/2015 tentang Penetapan Garis Sempadan Sungai dan Danau (kriteria kawasan perkotaan). RDTR (Perbup 50/2023 Lampiran IX) dan RTRW (Perda 9/2024 Pasal 159) tidak menetapkan jarak sendiri. Kriteria perdesaan belum dipakai",
    url: "https://peraturan.go.id/files/bn772-2015.pdf",
    status_verifikasi: "terverifikasi",
  },
  pantai: {
    rujukan:
      "Perpres 51/2016 tentang Batas Sempadan Pantai, Pasal 1 angka 2: minimal 100 m dari titik pasang tertinggi ke arah darat. Garis pantai dari OpenStreetMap bukan garis pasang tertinggi, jadi hasil selalu berupa indikasi kasar",
    status_verifikasi: "terverifikasi",
  },
  kdb_rdtr_permukiman: {
    rujukan: "Perbup Indramayu 50/2023 (RDTR Perkotaan Indramayu), Lampiran VI: KDB maksimum zona perumahan dan perdagangan jasa",
    status_verifikasi: "terverifikasi",
  },
  kdb_rdtr_lindung: {
    rujukan: "Perbup Indramayu 50/2023 (RDTR Perkotaan Indramayu), Lampiran VI: KDB maksimum zona tanaman pangan (P-1) 20% dan perlindungan setempat (PS) 10%. Kawasan tanaman pangan di luar RDTR juga 20% (Perda 9/2024 Pasal 147 ayat (2) huruf d)",
    status_verifikasi: "terverifikasi",
  },
  kdb_rtrw: {
    rujukan: "Perda Kabupaten Indramayu 9/2024 (RTRW 2024-2044): Pasal 152 ayat (3) huruf d (permukiman perdesaan) dan Pasal 150 huruf d (peruntukan industri), untuk lokasi di luar area RDTR",
    status_verifikasi: "terverifikasi",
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
  /** Tarif dan indeks retribusi PBG Indramayu belum terbaca (PRD 6.5), jadi tidak ada angka. */
  retribusi: {
    rujukan: "Perda Kabupaten Indramayu 1/2025 (perubahan Perda 1/2024) tentang pajak dan retribusi daerah. Lampiran tarif belum terbaca, jadi aplikasi tidak menampilkan angka",
    url: "https://peraturan.bpk.go.id/Details/324788",
    status_verifikasi: "cek",
  },
} as const satisfies Record<string, DasarHukum>;

/** Bobot skor risiko R = 35z + 30s + 20p + 15k */
export const BOBOT = { z: 35, s: 30, p: 20, k: 15 } as const;

/** R ≥ ambang ini → Perlu Verifikasi (bila tidak ada aturan keras dilanggar) */
export const AMBANG_SKOR = 40;

/** Garis sempadan minimum sungai kawasan perkotaan (m), Permen PUPR 28/2015 */
export const GS = {
  bertanggul: 3,
  dangkal: 10, // tidak bertanggul, kedalaman ≤ 3 m
  sedang: 15, // tidak bertanggul, kedalaman > 3–20 m
  dalam: 30, // tidak bertanggul, kedalaman > 20 m
} as const;

/** Pita peringatan sempadan sungai: s menurun linear sampai 1,5 × GS */
export const FAKTOR_PITA_SEMPADAN = 1.5;

/** Sempadan pantai: minimal 100 m dari titik pasang tertinggi; p menurun linear sampai 150 m */
export const PANTAI = {
  sempadan_m: 100,
  pita_m: 150,
} as const;

/** Skor zona z. Sawah lindung dan perlindungan setempat langsung 1. */
export const SKOR_ZONA: Record<KategoriZona, number> = {
  sawah_lindung: 1,
  perlindungan_setempat: 1,
  rawan_banjir: 0.6,
  permukiman: 0,
  perdagangan_jasa: 0,
  industri: 0,
};

/** Kategori zona yang melanggar aturan keras bila dibangun */
export const ZONA_ATURAN_KERAS: readonly KategoriZona[] = ["sawah_lindung"];

/**
 * Kategori zona yang paling baik berstatus Perlu Verifikasi, walaupun izinnya aktif dan skornya rendah.
 * Zona PS mengizinkan hunian dengan syarat (Perbup 50/2023 Lampiran V kode B5), jadi bukan aturan keras.
 */
export const ZONA_PERLU_VERIFIKASI: readonly KategoriZona[] = ["perlindungan_setempat"];

/** Toleransi selisih KDB izin vs terukur (poin persen) */
export const TOLERANSI_KDB = 10;

/** Laporan unik minimum dalam radius untuk status Sinyal Anomali */
export const ANOMALI = { radius_m: 250, min_laporan: 2 } as const;

/** SLA verifikasi dinas */
export const SLA_HARI_KERJA = 5;

/** Batas laporan per perangkat per hari */
export const BATAS_LAPORAN_HARIAN = 3;

/** Kotak Kabupaten Indramayu untuk validasi titik laporan (sedikit longgar dari batas administrasi) */
export const BBOX_INDRAMAYU = { minLng: 107.75, maxLng: 108.65, minLat: -6.75, maxLat: -6.1 } as const;

/** Batas KDB per zona (PRD 6.2). Dipakai skrip data untuk mengisi zona.geojson dan oleh tes. */
export interface AturanKdb {
  kode_zona: string;
  nama: string;
  kategori: KategoriZona;
  kdb_maks: number;
  dasar_hukum: DasarHukum;
  /** true = angka contoh simulasi, bukan dari lampiran peraturan */
  nilai_contoh?: boolean;
}

export const ATURAN_KDB: readonly AturanKdb[] = [
  { kode_zona: "R-2", nama: "Perumahan kepadatan tinggi", kategori: "permukiman", kdb_maks: 80, dasar_hukum: DASAR.kdb_rdtr_permukiman },
  { kode_zona: "R-3", nama: "Perumahan kepadatan sedang", kategori: "permukiman", kdb_maks: 70, dasar_hukum: DASAR.kdb_rdtr_permukiman },
  { kode_zona: "R-4", nama: "Perumahan kepadatan rendah", kategori: "permukiman", kdb_maks: 70, dasar_hukum: DASAR.kdb_rdtr_permukiman },
  { kode_zona: "K-1", nama: "Perdagangan dan jasa skala kota", kategori: "perdagangan_jasa", kdb_maks: 90, dasar_hukum: DASAR.kdb_rdtr_permukiman },
  { kode_zona: "K-2", nama: "Perdagangan dan jasa skala WP", kategori: "perdagangan_jasa", kdb_maks: 90, dasar_hukum: DASAR.kdb_rdtr_permukiman },
  { kode_zona: "P-1", nama: "Sawah lindung (tanaman pangan berstatus LP2B)", kategori: "sawah_lindung", kdb_maks: 20, dasar_hukum: DASAR.kdb_rdtr_lindung },
  { kode_zona: "PS", nama: "Perlindungan setempat", kategori: "perlindungan_setempat", kdb_maks: 10, dasar_hukum: DASAR.kdb_rdtr_lindung },
  { kode_zona: "RTRW-DESA", nama: "Permukiman perdesaan di luar RDTR", kategori: "permukiman", kdb_maks: 60, dasar_hukum: DASAR.kdb_rtrw },
  { kode_zona: "RTRW-IND", nama: "Peruntukan industri di luar RDTR", kategori: "industri", kdb_maks: 60, dasar_hukum: DASAR.kdb_rtrw },
  // PRD maupun RDTR tidak memuat KDB khusus rawan banjir (Lampiran IX hanya menambah KDH 10%); angka ini contoh untuk demo kasus E dan diberi label.
  { kode_zona: "RB-1", nama: "Rawan banjir pesisir (simulasi)", kategori: "rawan_banjir", kdb_maks: 70, dasar_hukum: DASAR.zona, nilai_contoh: true },
];

/**
 * Batas pembanding untuk titik di luar poligon zona: KDB RTRW di luar RDTR (permukiman perdesaan dan industri sama-sama 60%).
 * Zona sebenarnya di titik itu tidak diketahui, jadi hasilnya indikasi kasar dan bukan aturan keras.
 */
export const KDB_LUAR_ZONA = { batas: 60, dasar_hukum: DASAR.kdb_rtrw } as const;
