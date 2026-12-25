// Kontrak tipe IndraMaju. Pemilik: Danar (backend). Frontend usul perubahan lewat PR.
// Nama field snake_case bahasa Indonesia, sama dengan kolom Supabase, supaya tidak perlu mapping.
// Rumus dan angka ada di docs/PRD-IndraMaju.pdf bagian 6 (Spesifikasi mesin); file ini hanya bentuk data.

// ---------------------------------------------------------------------------
// Geometri (kompatibel GeoJSON, urutan [lng, lat])
// ---------------------------------------------------------------------------

export type LngLat = [lng: number, lat: number];

export interface Polygon {
  type: "Polygon";
  coordinates: LngLat[][];
}

// ---------------------------------------------------------------------------
// Sumber aturan. Nilai yang belum dicek ke dokumen resmi wajib "cek".
// ---------------------------------------------------------------------------

export type StatusVerifikasi = "terverifikasi" | "cek";

export interface DasarHukum {
  /** Contoh: "Permen PUPR 28/PRT/M/2015 Pasal 5" */
  rujukan: string;
  url?: string;
  status_verifikasi: StatusVerifikasi;
}

// ---------------------------------------------------------------------------
// Data referensi (statis atau tabel Supabase)
// ---------------------------------------------------------------------------

export type KategoriZona =
  | "sawah_lindung"
  | "perlindungan_setempat"
  | "rawan_banjir"
  | "permukiman"
  | "perdagangan_jasa"
  | "industri";

/** Tabel zoning_rules */
export interface ZoningRule {
  kode_zona: string;
  /** Nama tampilan, mis. "Sawah lindung (simulasi)" */
  nama?: string;
  kategori: KategoriZona;
  /** Persen, 0–100. Di demo memakai nilai contoh berlabel. */
  kdb_maks: number;
  dasar_hukum: DasarHukum;
  /** true = nilai contoh untuk demo, tampilkan label di UI */
  nilai_contoh: boolean;
}

/** Tabel river_segments, juga properti fitur GeoJSON sungai */
export interface RiverSegment {
  id: string;
  nama_sungai: string;
  bertanggul: boolean;
  kedalaman_m: number;
  /** Jarak garis tengah ke tepi palung / tepi luar kaki tanggul (m) */
  offset_m: number;
  /** "osm" = median terukur dari poligon permukaan air OpenStreetMap, "asumsi" = nilai cadangan per jenis alur */
  offset_sumber?: "osm" | "asumsi";
  /** Garis sempadan minimum hasil aturan (m) */
  gs_m: number;
}

export type FungsiBangunan = "hunian" | "usaha" | "campuran";

/** Tabel pbg_registry (sandbox mengikuti skema SIMBG) */
export interface Permit {
  id: string;
  nomor_pbg: string;
  fungsi: FungsiBangunan;
  /** KDB yang tercatat di dokumen PBG, persen */
  kdb_izin: number;
  tanggal_terbit: string; // ISO date
  status_aktif: boolean;
}

// ---------------------------------------------------------------------------
// Data spasial yang dimuat engine (GeoJSON statis di public/data)
// ---------------------------------------------------------------------------

export interface LineString {
  type: "LineString";
  coordinates: LngLat[];
}

export interface Feature<G, P> {
  type: "Feature";
  geometry: G;
  properties: P;
}

export interface FeatureCollection<G, P> {
  type: "FeatureCollection";
  features: Feature<G, P>[];
}

/** Properti garis pantai: sumber OpenStreetMap, bukan garis pasang tertinggi */
export interface CoastSegment {
  id: string;
  nama?: string;
}

/** public/data/zona.geojson */
export type ZoneCollection = FeatureCollection<Polygon, ZoningRule>;
/** public/data/sungai.geojson; gs_m boleh kosong, engine menghitung dari atribut */
export type RiverCollection = FeatureCollection<LineString, Omit<RiverSegment, "gs_m"> & { gs_m?: number }>;

/** public/data/pantai.geojson */
export type CoastCollection = FeatureCollection<LineString, CoastSegment>;

export interface EngineData {
  zona: ZoneCollection;
  sungai: RiverCollection;
  pantai: CoastCollection;
}

// ---------------------------------------------------------------------------
// Mesin cek kepatuhan (F2) dan deteksi izin janggal (F4)
// ---------------------------------------------------------------------------

export interface CheckInput {
  titik: LngLat;
  /** Poligon tapak bangunan, opsional */
  tapak?: Polygon;
  luas_lahan_m2?: number;
  /** KDB langsung (persen), dipakai bila tidak ada poligon tapak, mis. di pra-cek */
  kdb_persen?: number;
  /** Rumah tinggal yang sudah lama berdiri di bantaran/pesisir: bahasa hasil memakai pendampingan */
  hunian_lama?: boolean;
  /** null = PBG tidak ditemukan */
  pbg: Permit | null;
}

export type JenisPemeriksaan = "zona" | "sempadan" | "pantai" | "kdb";

export interface CheckItem {
  jenis: JenisPemeriksaan;
  /** Nilai terukur, mis. d_eff (m), jarak pantai (m), KDB (%), atau kode zona */
  nilai: number | string | null;
  /** Batas pembanding, mis. GS (m) atau KDB maks (%) */
  batas: number | null;
  satuan: "m" | "%" | null;
  /** Komponen skor 0–1 (z, s, p, k) */
  komponen: number;
  /** Melanggar aturan keras */
  aturan_keras: boolean;
  /** Kalimat untuk panel "Cara menghitung" */
  penjelasan: string;
  dasar_hukum: DasarHukum;
  /** true bila hasil dari data kasar (garis pantai OSM bukan garis pasang tertinggi) */
  indikasi_kasar: boolean;
  /** false bila input kurang (mis. tanpa poligon tapak) sehingga tidak dihitung */
  dihitung: boolean;
}

export interface RiskScore {
  /** R = 35z + 30s + 20p + 15k, 0–100 */
  total: number;
  z: number;
  s: number;
  p: number;
  k: number;
}

export type StatusKepatuhan =
  | "patuh"
  | "perlu_verifikasi"
  | "indikasi_pelanggaran"
  | "indikasi_maladministrasi";

export type PermitFlag = "maladministrasi" | "ketidaksesuaian_izin";

export interface CheckResult {
  status: StatusKepatuhan;
  skor: RiskScore;
  pemeriksaan: CheckItem[];
  /** Label izin janggal (F4); kosong bila tidak ada */
  flags: PermitFlag[];
  /** KDB di PBG vs terukur, terisi bila keduanya ada */
  selisih_kdb?: { kdb_izin: number; kdb_terukur: number; selisih: number };
  /** true bila hunian lama di area berisiko: layar memakai kalimat pendampingan, bukan tuduhan */
  pendampingan: boolean;
}

// ---------------------------------------------------------------------------
// Pra-cek izin (F7)
// ---------------------------------------------------------------------------

export interface PreCheckInput {
  titik: LngLat;
  fungsi: FungsiBangunan;
  luas_lahan_m2: number;
  luas_lantai_dasar_m2: number;
  jumlah_lantai: number;
  /** Default "sederhana" */
  kompleksitas?: "sederhana" | "tidak_sederhana";
  /** Default true (permanen) */
  permanen?: boolean;
}

export type KelayakanAwal = "layak" | "perlu_kajian" | "berisiko_ditolak";

export interface PeringatanLokasi {
  /** true bila titik di sawah lindung: tampilkan sebelum pengguna mengisi apa pun */
  sawah_lindung: boolean;
  /** false bila titik di luar poligon zona: status sawah lindung tidak diketahui, jangan ditampilkan sebagai aman */
  terpetakan: boolean;
  pesan: string;
  dasar_hukum: DasarHukum | null;
}

export interface PreCheckResult {
  kelayakan_awal: KelayakanAwal;
  /** Langkah 1 pra-cek: peringatan sawah lindung beserta pasalnya */
  peringatan_lokasi: PeringatanLokasi;
  /** Hasil mesin F2 pada rencana (PBG dianggap belum ada) */
  pemeriksaan: CheckResult;
  /** KDB rencana = luas lantai dasar / luas lahan × 100 */
  kdb_rencana: number;
  potensi_penolakan: { masalah: string; cara_perbaikan: string; dasar_hukum: DasarHukum }[];
  checklist: { dokumen: string; keterangan?: string; dasar_hukum: DasarHukum }[];
  /** estimasi null = belum diverifikasi ke aturan, tampilkan [cek] */
  tahapan: { nama: string; estimasi_hari_kerja: number | null; dasar_hukum: DasarHukum }[];
  /** F7: tanpa angka. Tarif resmi mengikuti Perda Kabupaten Indramayu, tampilkan teks dan tautan. */
  retribusi: {
    teks: string;
    dasar_hukum: DasarHukum;
  };
}

// ---------------------------------------------------------------------------
// Proyek, laporan, status kasus (F1, F5)
// ---------------------------------------------------------------------------

export type Peran = "warga" | "pemohon" | "dinas" | "pengembang";

export type Kecamatan = "Indramayu" | "Kandanghaur" | "Karangampel" | (string & {});

export type StatusKasus =
  | "terpantau"
  | "sinyal_anomali"
  | "verifikasi_dinas"
  | "klarifikasi"
  | "selesai"
  | "ditindaklanjuti";

/** Tabel projects */
export interface Project {
  id: string;
  nama_fiktif: string;
  kecamatan: Kecamatan;
  titik: LngLat;
  tapak: Polygon | null;
  luas_lahan_m2: number | null;
  pbg_id: string | null;
  status_kepatuhan: StatusKepatuhan;
  status_kasus: StatusKasus;
  flags: PermitFlag[];
  skor: number;
  /** Jarak titik proyek ke garis pantai (m), dipakai ulang saat panel hasil menghitung ulang */
  jarak_pantai_m: number | null;
  /** Rumah lama di bantaran/pesisir: hasil memakai bahasa pendampingan */
  hunian_lama?: boolean;
  /** Instansi penanggung jawab kasus */
  instansi?: string;
  /** Batas waktu SLA verifikasi dinas, ISO datetime; null bila tidak berjalan */
  sla_deadline: string | null;
}

export type JenisDugaan =
  | "bangunan_dekat_sungai"
  | "tanpa_izin"
  | "alih_fungsi_sawah"
  | "relokasi_belum_jelas"
  | "pungutan_tidak_resmi"
  | "lainnya";

/** Ringkasan cek otomatis yang disimpan bersama laporan. Dihitung server dari titik laporan, bukan dari kiriman pelapor. */
export interface HasilCekLaporan {
  status: StatusKepatuhan;
  skor: number;
  pendampingan: boolean;
  pemeriksaan: Pick<CheckItem, "jenis" | "nilai" | "batas" | "satuan" | "aturan_keras" | "indikasi_kasar" | "dihitung">[];
}

/** Tabel reports (bentuk publik: tanpa device_hash) */
export interface Report {
  id: string;
  kode_lacak: string;
  titik: LngLat;
  jenis: JenisDugaan;
  /** Kosong selama deskripsi_menunggu, kecuali di antrean Dinas pada perangkat pengirimnya */
  deskripsi: string;
  /** true = ada keterangan yang belum disetujui untuk tampil publik */
  deskripsi_menunggu?: boolean;
  /** Tautan sementara (1 jam) ke foto yang sudah diburamkan dan bebas EXIF. Publik: null sampai disetujui Dinas. */
  foto_url: string | null;
  status: StatusKasus;
  /** Proyek terdekat dalam radius 250 m saat laporan masuk */
  project_id: string | null;
  sla_deadline?: string | null;
  /** Instansi penanggung jawab laporan, ditentukan dari jenis laporan */
  instansi?: string;
  /** Hasil mesin empat pemeriksaan di titik laporan; izin belum diperiksa (dianggap tidak diketahui) */
  hasil_cek?: HasilCekLaporan | null;
  created_at: string;
  /** Hanya di antrean Dinas: foto sudah lolos moderasi */
  foto_disetujui?: boolean;
  /** Hanya di antrean Dinas: ada foto yang belum disetujui, tetapi pengirimnya perangkat lain (peran demo terbuka untuk siapa saja) */
  foto_terkunci?: boolean;
}

/** Pihak yang boleh memberi hak jawab (PRD F5) */
export type PeranHakJawab = Extract<Peran, "dinas" | "pengembang"> | "pemilik_rumah";

export const LABEL_PERAN_HAK_JAWAB: Record<PeranHakJawab, string> = {
  dinas: "Dinas",
  pengembang: "Pengembang",
  pemilik_rumah: "Pemilik rumah",
};

/** Tabel right_of_reply */
export interface RightOfReply {
  id: string;
  project_id: string;
  /** pemilik_rumah = warga yang rumahnya diperiksa, mis. rumah lama di bantaran (dikirim dengan x-demo-role: warga) */
  peran: PeranHakJawab;
  jenis_dokumen: "pbg_sah" | "bukti_hunian" | "kajian_drainase" | "surat_teguran" | "revisi" | "lainnya";
  /** Tautan sementara (1 jam) */
  dokumen_url: string | null;
  /** true bila ada dokumen yang tidak dibuka ke publik: belum diperiksa tim, atau milik pemilik rumah (bisa memuat data pribadi) */
  dokumen_tertutup?: boolean;
  ringkasan: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Log audit (F6)
// ---------------------------------------------------------------------------

/** Tabel status_events. hash = SHA256(prev_hash || JCS(payload) || ts) */
export interface StatusEvent {
  seq: number;
  entity_type: "project" | "report";
  entity_id: string;
  from_status: StatusKasus | StatusKepatuhan | null;
  to_status: StatusKasus | StatusKepatuhan;
  payload: Record<string, unknown>;
  ts: string; // ISO datetime
  prev_hash: string; // hex
  hash: string; // hex
}

/** Tabel checkpoints. signature = Ed25519 atas JCS({seq, head_hash, ts}) */
export interface Checkpoint {
  seq: number;
  head_hash: string;
  ts: string;
  signature: string; // hex
  anchor_commit_url: string | null;
}

export type IntegrityResult =
  | { ok: true; diverifikasi_sampai_seq: number; entri_belum_ter_anchor: number }
  | { ok: false; seq_rusak: number; alasan: "hash_tidak_cocok" | "prev_hash_putus" | "tanda_tangan_invalid" | "head_tidak_cocok" };

// ---------------------------------------------------------------------------
// Statistik instansi (F8, P1)
// ---------------------------------------------------------------------------

export interface AgencyStats {
  instansi: string;
  jumlah_laporan: number;
  /** null = belum ada laporan yang dijawab atau lewat tenggat */
  persen_tepat_sla: number | null;
  /** null = belum ada laporan yang dijawab */
  rata_waktu_tanggap_jam: number | null;
  jumlah_hak_jawab: number;
  tren_mingguan: { minggu: string; laporan: number; selesai: number }[];
}

// ---------------------------------------------------------------------------
// Kontrak API (detail di docs/API.md)
// ---------------------------------------------------------------------------

export interface ApiError {
  error: string;
  /** Pesan untuk pengguna, bahasa Indonesia */
  pesan: string;
}

export interface ProjectDetail extends Project {
  pbg: Permit | null;
  riwayat: StatusEvent[];
  hak_jawab: RightOfReply[];
}

export interface FlaggedPermit {
  project: Project;
  pbg: Permit;
  flags: PermitFlag[];
  /** Aturan yang bertentangan dengan izin, kalimat "indikasi yang perlu diverifikasi" */
  alasan: string[];
}

export interface CreateReportRequest {
  titik: LngLat;
  jenis: JenisDugaan;
  deskripsi: string;
  /** Diunggah sebagai multipart field "foto" */
}

export interface CreateReportResponse {
  kode_lacak: string;
  status: StatusKasus;
}

export interface VerifyReportRequest {
  keputusan: "klarifikasi" | "selesai" | "ditindaklanjuti";
  catatan: string;
}

/** Dinas memutuskan kasus proyek (mis. setelah hak jawab) */
export interface VerifyProjectRequest {
  keputusan: "verifikasi_dinas" | "selesai" | "ditindaklanjuti";
  catatan: string;
}

/** Dinas memoderasi foto atau keterangan laporan sebelum tampil publik */
export interface ModerasiRequest {
  setujui: boolean;
}

export interface CreateReplyRequest {
  project_id: string;
  peran: RightOfReply["peran"];
  jenis_dokumen: RightOfReply["jenis_dokumen"];
  ringkasan: string;
  /** Dokumen diunggah sebagai multipart field "dokumen" */
}

export interface AuditLogResponse {
  events: StatusEvent[];
}

export interface CheckpointsResponse {
  checkpoints: Checkpoint[];
  /** Kunci publik Ed25519, hex */
  pubkey: string;
}

export type ExportJenis = "proyek" | "laporan" | "izin-janggal";

// ---------------------------------------------------------------------------
// Label UI. Bahasa selalu "indikasi", tidak pernah "pelanggaran pasti".
// ---------------------------------------------------------------------------

export const LABEL_STATUS_KEPATUHAN: Record<StatusKepatuhan, string> = {
  patuh: "Patuh",
  perlu_verifikasi: "Perlu Verifikasi",
  indikasi_pelanggaran: "Indikasi Pelanggaran",
  indikasi_maladministrasi: "Indikasi Maladministrasi Perizinan",
};

export const LABEL_FLAG: Record<PermitFlag, string> = {
  maladministrasi: "Indikasi Maladministrasi Perizinan",
  ketidaksesuaian_izin: "Ketidaksesuaian Izin vs Lapangan",
};

export const LABEL_JENIS_DUGAAN: Record<JenisDugaan, string> = {
  bangunan_dekat_sungai: "Bangunan dekat sungai",
  tanpa_izin: "Bangunan tanpa izin",
  alih_fungsi_sawah: "Alih fungsi sawah",
  relokasi_belum_jelas: "Relokasi atau kompensasi belum jelas",
  pungutan_tidak_resmi: "Pungutan tidak resmi",
  lainnya: "Lainnya",
};

/** Kalimat hasil untuk hunian lama di area berisiko. Status teknisnya tidak berubah. */
export const KALIMAT_PENDAMPINGAN = "Berada di area berisiko, perlu pendampingan";

export const LABEL_KELAYAKAN: Record<KelayakanAwal, string> = {
  layak: "Layak diajukan",
  perlu_kajian: "Perlu kajian tambahan",
  berisiko_ditolak: "Berisiko ditolak",
};

export const LABEL_STATUS_KASUS: Record<StatusKasus, string> = {
  terpantau: "Terpantau",
  sinyal_anomali: "Sinyal Anomali",
  verifikasi_dinas: "Verifikasi Dinas",
  klarifikasi: "Klarifikasi / Hak Jawab",
  selesai: "Selesai",
  ditindaklanjuti: "Ditindaklanjuti",
};

// ---------------------------------------------------------------------------
// Simulator sawah hilang (F3)
// ---------------------------------------------------------------------------

export interface SawahHilang {
  /** Luas yang dipakai setelah dibatasi 0,1-50 ha */
  luas_ha: number;
  gabah_ton: number;
  beras_ton: number;
  /** Jumlah orang yang kehilangan beras setahun */
  orang: number;
  /** Selalu "Perkiraan dari rata-rata kabupaten 2025" */
  label: string;
}

export interface LangkahSawah {
  nama: string;
  rumus: string;
  hitung: string;
  nilai: number;
  satuan: string;
  sumber: DasarHukum;
}
