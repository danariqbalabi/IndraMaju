// Bangun seed demo (task 2.6): 5 proyek fiktif A–E, registri PBG sandbox, laporan, hak jawab,
// dan log audit berantai. Status dihitung engine, bukan diketik tangan.
// Keluaran: public/data/seed/*.json (untuk mock frontend) dan supabase/seed.sql (untuk database).
// Pakai: npx tsx scripts/build-seed.mts   (jalankan build-data.mjs dan build-zona.ts dulu)
//
// Semua nama dan koordinat REKAAN. Titik digeser dari koridor nyata, tidak menunjuk bangunan atau pihak sungguhan.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import bearing from "@turf/bearing";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import destination from "@turf/destination";
import { buatEvent } from "../packages/engine/src/audit";
import { alasanIzinJanggal, cariZona, cekKepatuhan } from "../packages/engine/src/check";
import { persegi } from "../packages/engine/src/fixtures";
import { jarakKeGaris, luasM2 } from "../packages/engine/src/geo";
import { lerengDariTile, tileIdFor } from "../packages/engine/src/slope";
import { tenggatSLA } from "../packages/engine/src/reports";
import type {
  CheckResult,
  EngineData,
  LngLat,
  Permit,
  Polygon,
  Project,
  RightOfReply,
  StatusEvent,
  StatusKasus,
  StatusKepatuhan,
} from "../packages/engine/types";

const dataUrl = (f: string) => new URL(`../public/data/${f}`, import.meta.url);
const baca = (f: string) => JSON.parse(readFileSync(dataUrl(f), "utf8"));
const data: EngineData = { zona: baca("zona.geojson"), sungai: baca("sungai.geojson") };
const kecamatan = baca("kecamatan.geojson");

const km = (m: number) => m / 1000;
const bulat5 = (c: number[]): LngLat => [Math.round(c[0]! * 1e6) / 1e6, Math.round(c[1]! * 1e6) / 1e6];
const geser = (t: LngLat, m: number, arah: number): LngLat => bulat5(destination(t, km(m), arah).geometry.coordinates);
const dalamKec = (t: LngLat, nama: string) =>
  booleanPointInPolygon(t, kecamatan.features.find((f: { properties: { nama: string } }) => f.properties.nama === nama).geometry);
const jarakSungaiTerdekat = (t: LngLat) => Math.min(...data.sungai.features.map((f) => jarakKeGaris(t, f.geometry)));

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const uuid = (seed: string) => {
  const h = sha(`semaruang-seed:${seed}`);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};
const wib = (s: string) => new Date(`${s}+07:00`);

// ---------------------------------------------------------------------------
// Titik dan tapak proyek
// ---------------------------------------------------------------------------

/** A: 10 m dari garis tengah Babon hulu (offset 4 m) → jarak efektif ±6 m dari sempadan wajib 15 m */
function titikA() {
  const way = data.sungai.features.find((f) => f.properties.id === "babon-hulu-509111791");
  if (!way) throw new Error("ruas Babon hulu tidak ditemukan; jalankan scripts/build-data.mjs");
  const c = way.geometry.coordinates;
  const i = Math.floor(c.length / 2);
  const arah = bearing(c[i]!, c[i + 1]!);
  const sisi = arah + 90;
  let jarak = 10;
  let t = geser(c[i]!, jarak, sisi);
  for (let k = 0; k < 30; k++) {
    const sekarang = jarakKeGaris(t, way.geometry);
    if (Math.abs(sekarang - 10) < 0.05) break;
    jarak += 10 - sekarang;
    t = geser(c[i]!, jarak, sisi);
  }
  // Tapak 39 m × 20 m (± 780 m²), sisi dekat sungai tepat di titik, memanjang menjauhi sungai
  const w = 39;
  const h = 19.9;
  const c1 = geser(t, w / 2, arah);
  const c2 = geser(t, w / 2, arah + 180);
  const tapak: Polygon = { type: "Polygon", coordinates: [[c1, c2, geser(c2, h, sisi), geser(c1, h, sisi), c1]] };
  return { titik: t, tapak };
}

/** Pilih titik pertama yang memenuhi: di dalam kecamatan, zona yang diharapkan, jauh dari sungai */
function pilih(nama: string, kec: string, zona: string, calon: LngLat[], jauhM = 300): LngLat {
  for (const t of calon) {
    if (dalamKec(t, kec) && cariZona({ titik: t }, data)?.kode_zona === zona && jarakSungaiTerdekat(t) > jauhM) return t;
  }
  throw new Error(`tidak ada titik valid untuk ${nama}`);
}

const A = titikA();
// B di lereng curam nyata (grid DEMNAS ≥ 50% di sekitarnya), di dalam poligon PL-1
const tB: LngLat = [110.40878, -7.05068];
const tD: LngLat = [110.4225, -7.0622];
const tC = pilih("C", "Tembalang", "R-1", [[110.46, -7.03], [110.464, -7.045], [110.47, -7.025], [110.456, -7.02]]);
const tE = pilih("E", "Pedurungan", "R-1", [[110.47, -7.01], [110.465, -6.99], [110.46, -6.98], [110.47, -6.995]]);
if (cariZona({ titik: tB }, data)?.kode_zona !== "PL-1" || !dalamKec(tB, "Banyumanik")) throw new Error("titik B harus di PL-1 Banyumanik");
if (cariZona({ titik: tD }, data)?.kode_zona !== "K-1" || !dalamKec(tD, "Banyumanik")) throw new Error("titik D harus di K-1 Banyumanik");
if (!dalamKec(A.titik, "Tembalang") || cariZona({ titik: A.titik }, data)?.kode_zona !== "RB-1") throw new Error("titik A harus di RB-1 Tembalang");

// ---------------------------------------------------------------------------
// Registri PBG sandbox (mengikuti skema SIMBG; nomor jelas simulasi)
// ---------------------------------------------------------------------------

const PBG: Record<string, Permit> = {
  B: { id: "pbg-sim-0002", nomor_pbg: "PBG-SIM-0002", fungsi: "usaha", kdb_izin: 40, tanggal_terbit: "2025-02-11", status_aktif: true },
  C: { id: "pbg-sim-0003", nomor_pbg: "PBG-SIM-0003", fungsi: "hunian", kdb_izin: 50, tanggal_terbit: "2024-09-03", status_aktif: true },
  D: { id: "pbg-sim-0004", nomor_pbg: "PBG-SIM-0004", fungsi: "usaha", kdb_izin: 55, tanggal_terbit: "2025-06-20", status_aktif: true },
  E: { id: "pbg-sim-0005", nomor_pbg: "PBG-SIM-0005", fungsi: "usaha", kdb_izin: 20, tanggal_terbit: "2023-11-15", status_aktif: true },
};

interface Seed {
  kode: string;
  nama: string;
  kecamatan: string;
  titik: LngLat;
  tapak: Polygon | null;
  luas_lahan_m2: number | null;
  pbg: Permit | null;
  status_kasus: StatusKasus;
  instansi: string;
  harapan: StatusKepatuhan;
}

const DPR = "Dinas Penataan Ruang";
const DPU = "Dinas Pekerjaan Umum";
const SEEDS: Seed[] = [
  { kode: "A", nama: "Proyek A — Klaster hunian hulu Babon", kecamatan: "Tembalang", titik: A.titik, tapak: A.tapak, luas_lahan_m2: 1000, pbg: null, status_kasus: "verifikasi_dinas", instansi: DPR, harapan: "indikasi_pelanggaran" },
  { kode: "B", nama: "Proyek B — Ruko lereng timur", kecamatan: "Banyumanik", titik: tB, tapak: null, luas_lahan_m2: 400, pbg: PBG.B!, status_kasus: "terpantau", instansi: DPR, harapan: "indikasi_maladministrasi" },
  { kode: "C", nama: "Proyek C — Hunian kos 4 lantai", kecamatan: "Tembalang", titik: tC, tapak: persegi(tC, 360), luas_lahan_m2: 500, pbg: PBG.C!, status_kasus: "klarifikasi", instansi: DPR, harapan: "perlu_verifikasi" },
  { kode: "D", nama: "Proyek D — Kawasan komersial", kecamatan: "Banyumanik", titik: tD, tapak: persegi(tD, 1100), luas_lahan_m2: 2000, pbg: PBG.D!, status_kasus: "terpantau", instansi: DPR, harapan: "patuh" },
  { kode: "E", nama: "Proyek E — Normalisasi saluran dan RTH", kecamatan: "Pedurungan", titik: tE, tapak: persegi(tE, 600), luas_lahan_m2: 3000, pbg: PBG.E!, status_kasus: "selesai", instansi: DPU, harapan: "patuh" },
];

// ---------------------------------------------------------------------------
// Hitung status dengan engine
// ---------------------------------------------------------------------------

// Lereng dibaca dari grid DEMNAS (public/data/slope), sama dengan yang dibaca frontend saat titik diklik
const manifest = baca("slope/manifest.json") as { tile_deg: number; tiles: string[] };
function lerengGrid(t: LngLat): number {
  const id = tileIdFor(t, manifest.tile_deg);
  if (!manifest.tiles.includes(id)) throw new Error(`tile lereng ${id} tidak ada`);
  const p = lerengDariTile(baca(`slope/${id}.json`), t);
  if (p === null) throw new Error(`lereng di ${t} nodata`);
  return p;
}

const hasil = new Map<string, CheckResult>();
const proyek: (Project & { instansi: string; alasan: string[] })[] = [];

for (const s of SEEDS) {
  const lereng = lerengGrid(s.titik);
  const r = cekKepatuhan(
    { titik: s.titik, ...(s.tapak ? { tapak: s.tapak } : {}), ...(s.luas_lahan_m2 ? { luas_lahan_m2: s.luas_lahan_m2 } : {}), pbg: s.pbg },
    data,
    { persen: lereng, sumber: "demnas", indikasi_kasar: false },
  );
  if (r.status !== s.harapan) throw new Error(`Proyek ${s.kode}: status ${r.status}, harapan ${s.harapan}`);
  hasil.set(s.kode, r);
  proyek.push({
    id: `proyek-${s.kode.toLowerCase()}`,
    nama_fiktif: s.nama,
    kecamatan: s.kecamatan,
    titik: s.titik,
    tapak: s.tapak,
    luas_lahan_m2: s.luas_lahan_m2,
    pbg_id: s.pbg?.id ?? null,
    status_kepatuhan: r.status,
    status_kasus: s.status_kasus,
    flags: r.flags,
    skor: r.skor.total,
    lereng_persen: lereng,
    sla_deadline: null,
    instansi: s.instansi,
    alasan: alasanIzinJanggal(r),
  });
}
const idProyek = (k: string) => `proyek-${k.toLowerCase()}`;

// ---------------------------------------------------------------------------
// Laporan, hak jawab, dan peristiwa (jadi rantai hash)
// ---------------------------------------------------------------------------

interface Laporan {
  id: string;
  kode_lacak: string;
  titik: LngLat;
  jenis: string;
  deskripsi: string;
  foto_url: null;
  status: StatusKasus;
  project_id: string;
  device_hash: string;
  sla_deadline: string | null;
  instansi: string;
  created_at: string;
  responded_at: string | null;
}

const lap = (n: number, kode: string, proj: string, t: LngLat, jenis: string, deskripsi: string, status: StatusKasus, dibuat: string, instansi: string): Laporan => ({
  id: uuid(`laporan-${n}`),
  kode_lacak: kode,
  titik: t,
  jenis,
  deskripsi: `${deskripsi} (data simulasi)`,
  foto_url: null,
  status,
  project_id: idProyek(proj),
  device_hash: sha(`perangkat-simulasi-${n}`),
  sla_deadline: null,
  instansi,
  created_at: wib(dibuat).toISOString(),
  responded_at: null,
});

const L1 = lap(1, "SR-TEMB-2A7K", "A", geser(A.titik, 40, 0), "bangunan_dekat_sungai", "Ada pembangunan klaster rumah sangat dekat tepi sungai", "terpantau", "2026-12-02T10:10:00", DPR);
const L2 = lap(2, "SR-TEMB-3B8M", "A", geser(A.titik, 90, 90), "bangunan_dekat_sungai", "Pondasi baru dekat sungai, belum terlihat papan izin", "sinyal_anomali", "2026-12-03T15:40:00", DPR);
const L3 = lap(3, "SR-PEDU-4C9N", "E", geser(tE, 60, 45), "alih_fungsi_lahan", "Saluran dekat lahan terbuka sering meluap saat hujan", "terpantau", "2026-11-01T09:00:00", DPU);
const L4 = lap(4, "SR-TEMB-5D2P", "C", geser(tC, 30, 270), "lainnya", "Bangunan kos terlihat lebih tinggi dari informasi awal", "terpantau", "2026-11-20T11:00:00", DPR);

const claimL2 = wib("2026-12-10T09:00:00");
L2.status = "verifikasi_dinas";
L2.sla_deadline = tenggatSLA(claimL2).toISOString();
const claimL3 = wib("2026-11-03T09:00:00");
L3.status = "selesai";
L3.sla_deadline = tenggatSLA(claimL3).toISOString();
L3.responded_at = wib("2026-11-06T13:00:00").toISOString();
const claimL4 = wib("2026-11-23T09:00:00");
L4.status = "klarifikasi";
L4.sla_deadline = tenggatSLA(claimL4).toISOString();
L4.responded_at = wib("2026-11-26T14:00:00").toISOString();
const laporan = [L1, L2, L3, L4];

const proyekA = proyek.find((p) => p.id === idProyek("A"))!;
proyekA.sla_deadline = L2.sla_deadline;

const hakJawab: RightOfReply[] = [
  {
    id: uuid("hak-jawab-1"),
    project_id: idProyek("C"),
    peran: "dinas",
    jenis_dokumen: "surat_teguran",
    dokumen_url: null,
    ringkasan: "Dinas meminta klarifikasi: KDB di dokumen PBG 50% sedangkan hasil ukur dari poligon tapak sekitar 72%. Mohon bukti revisi izin atau gambar terbangun. (data simulasi)",
    created_at: wib("2026-11-26T14:00:00").toISOString(),
  },
  {
    id: uuid("hak-jawab-2"),
    project_id: idProyek("E"),
    peran: "dinas",
    jenis_dokumen: "revisi",
    dokumen_url: null,
    ringkasan: "Kajian saluran dan desain RTH direvisi mengikuti hasil verifikasi lapangan. (data simulasi)",
    created_at: wib("2026-11-06T13:00:00").toISOString(),
  },
];

type Peristiwa = Pick<StatusEvent, "entity_type" | "entity_id" | "from_status" | "to_status" | "payload"> & { ts: string };
const pe = (ts: string, entity_type: "project" | "report", entity_id: string, from: Peristiwa["from_status"], to: Peristiwa["to_status"], payload: Record<string, unknown>): Peristiwa => ({
  ts: wib(ts).toISOString(),
  entity_type,
  entity_id,
  from_status: from,
  to_status: to,
  payload,
});
const audit = (k: string) => ({ aksi: "audit_otomatis", status_kepatuhan: hasil.get(k)!.status, skor: hasil.get(k)!.skor.total });

const peristiwa: Peristiwa[] = [
  // Proyek
  pe("2026-12-01T08:00:00", "project", idProyek("A"), null, "terpantau", audit("A")),
  pe("2026-12-03T15:41:00", "project", idProyek("A"), "terpantau", "sinyal_anomali", { aksi: "sinyal_anomali", laporan: 2, radius_m: 250 }),
  pe("2026-12-10T09:00:00", "project", idProyek("A"), "sinyal_anomali", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L2.sla_deadline }),
  pe("2026-12-01T08:00:00", "project", idProyek("B"), null, "terpantau", audit("B")),
  pe("2026-11-18T08:00:00", "project", idProyek("C"), null, "terpantau", audit("C")),
  pe("2026-11-23T09:00:00", "project", idProyek("C"), "terpantau", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L4.sla_deadline }),
  pe("2026-11-26T14:00:00", "project", idProyek("C"), "verifikasi_dinas", "klarifikasi", { aksi: "hak_jawab", peran: "dinas", jenis_dokumen: "surat_teguran", reply_id: hakJawab[0]!.id }),
  pe("2026-12-01T08:00:00", "project", idProyek("D"), null, "terpantau", audit("D")),
  pe("2026-10-20T08:00:00", "project", idProyek("E"), null, "terpantau", audit("E")),
  pe("2026-11-01T09:01:00", "project", idProyek("E"), "terpantau", "sinyal_anomali", { aksi: "sinyal_anomali", laporan: 2, radius_m: 250 }),
  pe("2026-11-03T09:00:00", "project", idProyek("E"), "sinyal_anomali", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L3.sla_deadline }),
  pe("2026-11-06T13:00:00", "project", idProyek("E"), "verifikasi_dinas", "klarifikasi", { aksi: "hak_jawab", peran: "dinas", jenis_dokumen: "revisi", reply_id: hakJawab[1]!.id }),
  pe("2026-11-09T10:00:00", "project", idProyek("E"), "klarifikasi", "selesai", { aksi: "verifikasi_dinas", catatan: "Saluran sudah dinormalisasi dan RTH selesai. Kasus ditutup. (data simulasi)" }),
  // Laporan
  pe("2026-12-02T10:10:00", "report", L1.id, null, "terpantau", { aksi: "laporan_masuk", jenis: L1.jenis }),
  pe("2026-12-03T15:40:00", "report", L2.id, null, "sinyal_anomali", { aksi: "laporan_masuk", jenis: L2.jenis }),
  pe("2026-12-10T09:00:00", "report", L2.id, "sinyal_anomali", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L2.sla_deadline }),
  pe("2026-11-01T09:00:00", "report", L3.id, null, "terpantau", { aksi: "laporan_masuk", jenis: L3.jenis }),
  pe("2026-11-03T09:00:00", "report", L3.id, "terpantau", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L3.sla_deadline }),
  pe("2026-11-06T13:00:00", "report", L3.id, "verifikasi_dinas", "klarifikasi", { aksi: "verifikasi_dinas", catatan: "Perlu revisi desain saluran. (data simulasi)" }),
  pe("2026-11-09T10:00:00", "report", L3.id, "klarifikasi", "selesai", { aksi: "verifikasi_dinas", catatan: "Sudah ditangani. (data simulasi)" }),
  pe("2026-11-20T11:00:00", "report", L4.id, null, "terpantau", { aksi: "laporan_masuk", jenis: L4.jenis }),
  pe("2026-11-23T09:00:00", "report", L4.id, "terpantau", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L4.sla_deadline }),
  pe("2026-11-26T14:00:00", "report", L4.id, "verifikasi_dinas", "klarifikasi", { aksi: "verifikasi_dinas", catatan: "Meminta klarifikasi pengembang atas selisih KDB. (data simulasi)" }),
];
peristiwa.sort((a, b) => a.ts.localeCompare(b.ts) || a.entity_id.localeCompare(b.entity_id));

const rantai: StatusEvent[] = [];
for (const p of peristiwa) rantai.push(await buatEvent(rantai.at(-1) ?? null, p));

// ---------------------------------------------------------------------------
// Keluaran JSON untuk mock frontend
// ---------------------------------------------------------------------------

const OUT = dataUrl("seed/");
mkdirSync(OUT, { recursive: true });
const tulis = (f: string, v: unknown) => writeFileSync(new URL(f, OUT), JSON.stringify(v, null, 2) + "\n");

tulis("projects.json", proyek.map(({ instansi: _i, alasan: _a, ...p }) => p));
tulis("pbg.json", Object.values(PBG));
tulis(
  "reports.json",
  laporan.map(({ device_hash: _d, instansi: _i, responded_at: _r, ...r }) => r),
);
tulis("hak-jawab.json", hakJawab);
tulis("events.json", rantai);
tulis("flagged.json", proyek.filter((p) => p.flags.length > 0).map((p) => ({ project: { ...p, instansi: undefined, alasan: undefined }, pbg: Object.values(PBG).find((x) => x.id === p.pbg_id), flags: p.flags, alasan: p.alasan })));

// ---------------------------------------------------------------------------
// supabase/seed.sql
// ---------------------------------------------------------------------------

const q = (v: unknown): string => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const jb = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const arr = (a: string[]) => (a.length ? `array[${a.map(q).join(",")}]::text[]` : "'{}'::text[]");
const ins = (tabel: string, kolom: string[], baris: string[][]) =>
  baris.length ? `insert into ${tabel} (${kolom.join(", ")}) values\n${baris.map((b) => `  (${b.join(", ")})`).join(",\n")};\n` : "";

const zonaUnik = new Map<string, (typeof data.zona.features)[number]["properties"]>();
for (const f of data.zona.features) if (!zonaUnik.has(f.properties.kode_zona)) zonaUnik.set(f.properties.kode_zona, f.properties);
const NAMA_ZONA: Record<string, string> = { "RB-1": "Rawan banjir sempadan sungai (simulasi)", "R-1": "Permukiman (simulasi)" };

let sql = `-- SEED DEMO SEMARuANG. Dibuat otomatis oleh scripts/build-seed.ts, jangan edit tangan.
-- Semua nama dan lokasi proyek REKAAN (dataset simulasi). Jalankan SETELAH migrasi skema awal.
-- Hanya untuk tabel KOSONG (tidak ada perintah hapus). Mengulang tanpa mengosongkan tabel akan gagal karena duplikat.
-- Untuk mengosongkan ulang di database demo, jalankan manual (hapus tanda -- di depan baris ini):
-- truncate status_events, checkpoints, right_of_reply, reports, projects, pbg_registry, river_segments, zoning_rules cascade;

`;
sql += ins("zoning_rules", ["kode_zona", "nama", "kategori", "kdb_maks", "dasar_hukum", "nilai_contoh"],
  [...zonaUnik.values()].map((z) => [q(z.kode_zona), q(NAMA_ZONA[z.kode_zona] ?? z.nama), q(z.kategori), q(z.kdb_maks), jb(z.dasar_hukum), q(z.nilai_contoh)]));
sql += ins("river_segments", ["id", "nama_sungai", "bertanggul", "kedalaman_m", "offset_m"],
  data.sungai.features.map((f) => [q(f.properties.id), q(f.properties.nama_sungai), q(f.properties.bertanggul), q(f.properties.kedalaman_m), q(f.properties.offset_m)]));
sql += ins("pbg_registry", ["id", "nomor_pbg", "fungsi", "kdb_izin", "tanggal_terbit", "status_aktif"],
  Object.values(PBG).map((p) => [q(p.id), q(p.nomor_pbg), q(p.fungsi), q(p.kdb_izin), q(p.tanggal_terbit), q(p.status_aktif)]));
sql += ins("projects", ["id", "nama_fiktif", "kecamatan", "titik", "tapak", "luas_lahan_m2", "pbg_id", "status_kepatuhan", "status_kasus", "flags", "alasan", "skor", "lereng_persen", "sla_deadline", "instansi"],
  proyek.map((p) => [q(p.id), q(p.nama_fiktif), q(p.kecamatan), jb(p.titik), p.tapak ? jb(p.tapak) : "null", q(p.luas_lahan_m2), q(p.pbg_id), q(p.status_kepatuhan), q(p.status_kasus), arr(p.flags), arr(p.alasan), q(p.skor), q(p.lereng_persen), q(p.sla_deadline), q(p.instansi)]));
sql += ins("reports", ["id", "kode_lacak", "titik", "jenis", "deskripsi", "foto_url", "status", "project_id", "device_hash", "sla_deadline", "instansi", "created_at", "responded_at"],
  laporan.map((r) => [q(r.id), q(r.kode_lacak), jb(r.titik), q(r.jenis), q(r.deskripsi), "null", q(r.status), q(r.project_id), q(r.device_hash), q(r.sla_deadline), q(r.instansi), q(r.created_at), q(r.responded_at)]));
sql += ins("right_of_reply", ["id", "project_id", "peran", "jenis_dokumen", "dokumen_url", "ringkasan", "created_at"],
  hakJawab.map((h) => [q(h.id), q(h.project_id), q(h.peran), q(h.jenis_dokumen), "null", q(h.ringkasan), q(h.created_at)]));
sql += ins("status_events", ["seq", "entity_type", "entity_id", "from_status", "to_status", "payload", "ts", "prev_hash", "hash"],
  rantai.map((e) => [q(e.seq), q(e.entity_type), q(e.entity_id), q(e.from_status), q(e.to_status), jb(e.payload), q(e.ts), q(e.prev_hash), q(e.hash)]));
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);

console.log("status dihitung engine:");
for (const p of proyek) console.log(`  ${p.id}: ${p.status_kepatuhan} (skor ${p.skor}), kasus ${p.status_kasus}, flags [${p.flags.join(", ")}]`);
console.log(`peristiwa: ${rantai.length} (rantai hash), laporan: ${laporan.length}, hak jawab: ${hakJawab.length}`);
const a = hasil.get("A")!;
console.log("A sempadan:", a.pemeriksaan.find((x) => x.jenis === "sempadan")!.nilai, "m dari", a.pemeriksaan.find((x) => x.jenis === "sempadan")!.batas, "m; KDB", a.pemeriksaan.find((x) => x.jenis === "kdb")!.nilai, "%; luas tapak", Math.round(luasM2(A.tapak)), "m²");
