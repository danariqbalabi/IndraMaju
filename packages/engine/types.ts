// Kontrak tipe SEMARuANG. Pemilik: Danar. Frontend usul perubahan lewat PR.
// Nama field snake_case bahasa Indonesia, sama dengan kolom Supabase, supaya tidak perlu mapping.
// Rumus dan angka ada di docs/PRD.md bagian "Spesifikasi mesin"; file ini hanya bentuk data.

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
  | "lindung"
  | "resapan"
  | "rawan_bencana"
  | "permukiman"
  | "perdagangan_jasa";

/** Tabel zoning_rules */
export interface ZoningRule {
  kode_zona: string;
  /** Nama tampilan, mis. "Kawasan lindung (simulasi)" */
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
  /** Jarak garis tengah ke tepi palung / tepi luar kaki tanggul (m), diisi manual */
  offset_m: number;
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

/** public/data/zona.geojson */
export type ZoneCollection = FeatureCollection<Polygon, ZoningRule>;
/** public/data/sungai.geojson; gs_m boleh kosong, engine menghitung dari atribut */
export type RiverCollection = FeatureCollection<LineString, Omit<RiverSegment, "gs_m"> & { gs_m?: number }>;

export interface EngineData {
  zona: ZoneCollection;
  sungai: RiverCollection;
}

/** Manifest grid lereng: public/data/slope/manifest.json */
export interface SlopeManifest {
  /** Ukuran satu tile dalam derajat */
  tile_deg: number;
  /** Id tile yang tersedia, format "x_y" (lihat tileIdFor) */
  tiles: string[];
  sumber: string;
}

/** Satu tile grid lereng: public/data/slope/{id}.json */
export interface SlopeTile {
  id: string;
  /** Sudut barat laut tile */
  origin_lng: number;
  origin_lat: number;
  cell_deg: number;
  cols: number;
  rows: number;
  /** Nilai tersimpan = persen × scale (bilangan bulat) */
  scale: number;
  nodata: number;
  /** Row-major dari utara ke selatan, barat ke timur */
  data: number[];
}

// ---------------------------------------------------------------------------
// Mesin cek kepatuhan (M2) dan deteksi izin janggal (M4)
// ---------------------------------------------------------------------------

export interface CheckInput {
  titik: LngLat;
  /** Poligon tapak bangunan, opsional */
  tapak?: Polygon;
  luas_lahan_m2?: number;
  /** KDB langsung (persen), dipakai bila tidak ada poligon tapak, mis. di pra-cek */
  kdb_persen?: number;
  /** null = PBG tidak ditemukan */
  pbg: Permit | null;
}

export type JenisPemeriksaan = "zona" | "sempadan" | "lereng" | "kdb";

export interface CheckItem {
  jenis: JenisPemeriksaan;
  /** Nilai terukur, mis. d_eff (m), lereng (%), KDB (%), atau kode zona */
  nilai: number | string | null;
  /** Batas pembanding, mis. GS (m) atau KDB maks (%) */
  batas: number | null;
  satuan: "m" | "%" | null;
  /** Komponen skor 0–1 (z, s, l, k) */
  komponen: number;
  /** Melanggar aturan keras */
  aturan_keras: boolean;
  /** Kalimat untuk panel "Cara menghitung" */
  penjelasan: string;
  dasar_hukum: DasarHukum;
  /** true bila hasil dari data cadangan (mis. lereng Open-Meteo) */
  indikasi_kasar: boolean;
  /** false bila input kurang (mis. tanpa poligon tapak) sehingga tidak dihitung */
  dihitung: boolean;
}

export interface RiskScore {
  /** R = 35z + 30s + 20l + 15k, 0–100 */
  total: number;
  z: number;
  s: number;
  l: number;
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
  /** Label izin janggal (M4); kosong bila tidak ada */
  flags: PermitFlag[];
  /** KDB di PBG vs terukur, terisi bila keduanya ada */
  selisih_kdb?: { kdb_izin: number; kdb_terukur: number; selisih: number };
}

export interface SlopeResult {
  persen: number;
  /** "simulasi" = nilai tetap pada data seed demo, bukan hasil pengukuran */
  sumber: "demnas" | "open_meteo" | "simulasi";
  indikasi_kasar: boolean;
}

// ---------------------------------------------------------------------------
// Pra-cek PBG (M3)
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

export interface ParameterRetribusi {
  nama: string;
  nilai: number;
  sumber: DasarHukum;
  nilai_contoh: boolean;
}

export type KelayakanAwal = "layak" | "perlu_kajian" | "berisiko_ditolak";

export interface PreCheckResult {
  kelayakan_awal: KelayakanAwal;
  /** Hasil mesin M2 pada rencana (PBG dianggap belum ada) */
  pemeriksaan: CheckResult;
  /** KDB rencana = luas lantai dasar / luas lahan × 100 */
  kdb_rencana: number;
  potensi_penolakan: { masalah: string; cara_perbaikan: string; dasar_hukum: DasarHukum }[];
  checklist: { dokumen: string; keterangan?: string; dasar_hukum: DasarHukum }[];
  /** estimasi null = belum diverifikasi ke aturan, tampilkan [cek] */
  tahapan: { nama: string; estimasi_hari_kerja: number | null; dasar_hukum: DasarHukum }[];
  retribusi: {
    total_rp: number;
    /** Rumus dalam teks, ditampilkan terbuka */
    rumus: string;
    parameter: ParameterRetribusi[];
  };
}

// ---------------------------------------------------------------------------
// Simulator hidrologi (M7)
// ---------------------------------------------------------------------------

export interface Channel {
  lebar_m: number; // b
  tinggi_m: number; // h
  kemiringan: number; // S_s, m/m
  manning_n: number; // default 0,015 beton
}

export interface HydroInput {
  luas_km2: number;
  /** 0–1 */
  kdb: number;
  panjang_lintasan_m: number; // L
  kemiringan_lahan: number; // S, m/m
  r24_mm: number;
}

export interface HydroResult {
  tc_menit: number;
  intensitas_mm_jam: number;
  koef_limpasan: number;
  debit_m3_s: number;
}

export interface HydroSimulation {
  proyek: (HydroResult & { label: string })[];
  total_debit_m3_s: number;
  kapasitas_m3_s: number;
  /** ΣQ / Q_kap; > 1 berarti melampaui kapasitas */
  rasio: number;
  /** Diisi bila luas melewati batas metode rasional */
  peringatan?: string;
}

// ---------------------------------------------------------------------------
// Proyek, laporan, status kasus (M1, M5)
// ---------------------------------------------------------------------------

export type Peran = "warga" | "pemohon" | "dinas" | "pengembang";

export type Kecamatan = "Tembalang" | "Banyumanik" | "Pedurungan" | (string & {});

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
  /** Kemiringan lereng di titik proyek (%), dipakai ulang saat panel hasil menghitung ulang */
  lereng_persen: number | null;
  /** Batas waktu SLA verifikasi dinas, ISO datetime; null bila tidak berjalan */
  sla_deadline: string | null;
}

export type JenisDugaan =
  | "bangunan_dekat_sungai"
  | "tanpa_izin"
  | "alih_fungsi_lahan"
  | "pungutan_tidak_resmi"
  | "lainnya";

/** Tabel reports (bentuk publik: tanpa device_hash) */
export interface Report {
  id: string;
  kode_lacak: string;
  titik: LngLat;
  jenis: JenisDugaan;
  deskripsi: string;
  /** URL foto yang sudah diburamkan dan bebas EXIF. Publik: null sampai disetujui Dinas. */
  foto_url: string | null;
  status: StatusKasus;
  /** Proyek terdekat dalam radius 250 m saat laporan masuk */
  project_id: string | null;
  sla_deadline?: string | null;
  created_at: string;
  /** Hanya di antrean Dinas: foto sudah lolos moderasi */
  foto_disetujui?: boolean;
}

/** Tabel right_of_reply */
export interface RightOfReply {
  id: string;
  project_id: string;
  peran: Extract<Peran, "dinas" | "pengembang">;
  jenis_dokumen: "pbg_sah" | "kajian_drainase" | "surat_teguran" | "revisi" | "lainnya";
  dokumen_url: string | null;
  ringkasan: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Log audit (M6)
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
// Statistik instansi (M8, P1)
// ---------------------------------------------------------------------------

export interface AgencyStats {
  instansi: string;
  jumlah_laporan: number;
  persen_tepat_sla: number;
  rata_waktu_tanggap_jam: number;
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

/** Dinas memoderasi foto laporan sebelum tampil publik */
export interface ModerateFotoRequest {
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
