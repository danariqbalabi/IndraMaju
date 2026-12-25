// Bangun data contoh IndraMaju (D5): lima kasus A sampai E (PRD bagian 7), registri izin simulasi,
// laporan, hak jawab, dan log audit berantai. Status DIHITUNG engine, bukan diketik tangan, dan
// skrip berhenti kalau hasilnya berbeda dari tabel PRD.
// Keluaran: public/data/seed/*.json (untuk mock frontend) dan supabase/seed.sql (untuk database).
// Pakai: npx tsx scripts/build-seed.mts   (jalankan build-data.mjs dan build-zona.ts dulu)
//
// Semua proyek REKAAN dan koordinatnya digeser. Tidak ada nama pengembang atau warga (PRD 2.5).
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import bearing from "@turf/bearing";
import destination from "@turf/destination";
import { buatEvent } from "../packages/engine/src/audit";
import { alasanIzinJanggal, cariZona, cekKepatuhan, jarakPantaiTerdekat } from "../packages/engine/src/check";
import { persegi } from "../packages/engine/src/fixtures";
import { jarakKeGaris, jarakTitik } from "../packages/engine/src/geo";
import { cekLaporan, instansiUntuk, tenggatSLA } from "../packages/engine/src/reports";
import { ATURAN_KDB } from "../packages/engine/src/rules";
import type {
  CheckResult,
  EngineData,
  HasilCekLaporan,
  JenisDugaan,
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
const data: EngineData = { zona: baca("zona.geojson"), sungai: baca("sungai.geojson"), pantai: baca("pantai.geojson") };
const pusat: { nama: string; titik: LngLat }[] = baca("pusat-kecamatan.json");

const bulat6 = (c: number[]): LngLat => [Math.round(c[0]! * 1e6) / 1e6, Math.round(c[1]! * 1e6) / 1e6];
const geser = (t: LngLat, m: number, arah: number): LngLat => bulat6(destination(t, m / 1000, arah).geometry.coordinates);
const jarakSungai = (t: LngLat) => Math.min(...data.sungai.features.map((f) => jarakKeGaris(t, f.geometry)));
const kecamatanTerdekat = (t: LngLat) => pusat.reduce((a, b) => (jarakTitik(t, b.titik) < jarakTitik(t, a.titik) ? b : a)).nama;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const uuid = (seed: string) => {
  const h = sha(`indramaju-seed:${seed}`);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};
const wib = (s: string) => new Date(`${s}+07:00`);

// ---------------------------------------------------------------------------
// Titik kasus
// ---------------------------------------------------------------------------

/** Titik pertama dari kandidat (spiral di sekitar pusat) yang di zona yang diminta dan jauh dari sungai dan pantai */
function cari(zona: string, tengah: LngLat, jauhSungaiM = 300): LngLat {
  for (let r = 0; r <= 900; r += 60) {
    for (let a = 0; a < 360; a += 30) {
      const t = r === 0 ? tengah : geser(tengah, r, a);
      if (cariZona({ titik: t }, data)?.kode_zona === zona && jarakSungai(t) > jauhSungaiM && (jarakPantaiTerdekat(t, data) ?? 1e9) > 1000) return t;
    }
  }
  throw new Error(`tidak ada titik ${zona} dekat ${tengah}`);
}

const tA = cari("P-1", [108.425, -6.445]);
const tB = cari("P-1", geser(tA, 350, 60));
const tC = cari("R-2", [108.3295, -6.3265], 150);
const tD = cari("R-3", [108.3150, -6.3330], 150);

/**
 * E: rumah di bantaran dekat muara sungai, 40 m dari pantai dan jarak efektif 4 m dari sungai.
 * Telusuri ruas sungai yang ujungnya menyentuh garis pantai, geser tegak lurus dari garis tengah
 * sejauh offset tepi palung + 4 m, lalu pilih yang jaraknya ke pantai paling dekat 40 m.
 */
function titikE(): LngLat {
  let terbaik: { t: LngLat; selisih: number } | null = null;
  for (const f of data.sungai.features) {
    const c = f.geometry.coordinates;
    const ujung = [c[0]!, c[c.length - 1]!].map((u) => jarakPantaiTerdekat(u, data)!);
    if (Math.min(...ujung) > 50 || f.properties.nama_sungai !== "Kali Eretan") continue;
    const dGaris = f.properties.offset_m + 4;
    for (let i = 0; i < c.length - 1; i++) {
      const arah = bearing(c[i]!, c[i + 1]!);
      const panjang = jarakTitik(c[i]!, c[i + 1]!);
      for (let m = 0; m < panjang; m += 5) {
        const dasar = geser(c[i]!, m, arah);
        for (const sisi of [90, -90]) {
          const t = geser(dasar, dGaris, arah + sisi);
          if (Math.abs(jarakKeGaris(t, f.geometry) - dGaris) > 0.8) continue;
          const sel = Math.abs((jarakPantaiTerdekat(t, data) ?? 1e9) - 40);
          if (!terbaik || sel < terbaik.selisih) terbaik = { t, selisih: sel };
        }
      }
    }
  }
  if (!terbaik || terbaik.selisih > 6) throw new Error("tidak menemukan titik E (40 m dari pantai, 4 m dari sungai)");
  return terbaik.t;
}
const tE = titikE();

// ---------------------------------------------------------------------------
// Registri izin simulasi (mengikuti skema SIMBG; nomor jelas simulasi)
// ---------------------------------------------------------------------------

const PBG: Record<string, Permit> = {
  B: { id: "pbg-sim-0002", nomor_pbg: "PBG-SIM-0002", fungsi: "usaha", kdb_izin: 45, tanggal_terbit: "2026-02-11", status_aktif: true },
  C: { id: "pbg-sim-0003", nomor_pbg: "PBG-SIM-0003", fungsi: "usaha", kdb_izin: 60, tanggal_terbit: "2026-04-03", status_aktif: true },
  D: { id: "pbg-sim-0004", nomor_pbg: "PBG-SIM-0004", fungsi: "hunian", kdb_izin: 58, tanggal_terbit: "2026-06-20", status_aktif: true },
};

interface Seed {
  kode: string;
  nama: string;
  titik: LngLat;
  tapak: Polygon | null;
  luas_lahan_m2: number | null;
  pbg: Permit | null;
  status_kasus: StatusKasus;
  hunian_lama: boolean;
  harapan: StatusKepatuhan;
  harapan_skor: number;
}

const SEEDS: Seed[] = [
  { kode: "A", nama: "Proyek A: klaster rumah di atas sawah lindung", titik: tA, tapak: persegi(tA, 600), luas_lahan_m2: 1000, pbg: null, status_kasus: "verifikasi_dinas", hunian_lama: false, harapan: "indikasi_pelanggaran", harapan_skor: 50 },
  { kode: "B", nama: "Proyek B: gudang berizin di sawah lindung", titik: tB, tapak: persegi(tB, 450), luas_lahan_m2: 1000, pbg: PBG.B!, status_kasus: "terpantau", hunian_lama: false, harapan: "indikasi_maladministrasi", harapan_skor: 50 },
  { kode: "C", nama: "Proyek C: ruko di perkotaan", titik: tC, tapak: persegi(tC, 780), luas_lahan_m2: 1000, pbg: PBG.C!, status_kasus: "klarifikasi", hunian_lama: false, harapan: "perlu_verifikasi", harapan_skor: 0 },
  { kode: "D", nama: "Proyek D: rumah tinggal berizin", titik: tD, tapak: persegi(tD, 580), luas_lahan_m2: 1000, pbg: PBG.D!, status_kasus: "terpantau", hunian_lama: false, harapan: "patuh", harapan_skor: 0 },
  { kode: "E", nama: "Proyek E: rumah di bantaran dan pesisir", titik: tE, tapak: null, luas_lahan_m2: null, pbg: null, status_kasus: "selesai", hunian_lama: true, harapan: "indikasi_pelanggaran", harapan_skor: 71 },
];

// ---------------------------------------------------------------------------
// Hitung status dengan engine
// ---------------------------------------------------------------------------

const hasil = new Map<string, CheckResult>();
const proyek: (Project & { instansi: string; alasan: string[]; hunian_lama: boolean })[] = [];

for (const s of SEEDS) {
  const r = cekKepatuhan(
    {
      titik: s.titik,
      ...(s.tapak ? { tapak: s.tapak } : {}),
      ...(s.luas_lahan_m2 ? { luas_lahan_m2: s.luas_lahan_m2 } : {}),
      ...(s.hunian_lama ? { hunian_lama: true } : {}),
      pbg: s.pbg,
    },
    data,
  );
  if (r.status !== s.harapan) throw new Error(`Proyek ${s.kode}: status ${r.status}, PRD bagian 7 menyebut ${s.harapan}`);
  if (Math.round(r.skor.total) !== s.harapan_skor) throw new Error(`Proyek ${s.kode}: skor ${r.skor.total}, PRD bagian 7 menyebut ${s.harapan_skor}`);
  hasil.set(s.kode, r);
  proyek.push({
    id: `proyek-${s.kode.toLowerCase()}`,
    nama_fiktif: s.nama,
    kecamatan: kecamatanTerdekat(s.titik),
    titik: s.titik,
    tapak: s.tapak,
    luas_lahan_m2: s.luas_lahan_m2,
    pbg_id: s.pbg?.id ?? null,
    status_kepatuhan: r.status,
    status_kasus: s.status_kasus,
    flags: r.flags,
    skor: r.skor.total,
    jarak_pantai_m: jarakPantaiTerdekat(s.titik, data) === null ? null : Math.round(jarakPantaiTerdekat(s.titik, data)!),
    sla_deadline: null,
    instansi: s.kode === "A" || s.kode === "B" ? instansiUntuk("alih_fungsi_sawah") : instansiUntuk("tanpa_izin"),
    alasan: alasanIzinJanggal(r),
    hunian_lama: s.hunian_lama,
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
  jenis: JenisDugaan;
  deskripsi: string;
  foto_url: null;
  status: StatusKasus;
  project_id: string;
  hasil_cek: HasilCekLaporan;
  device_hash: string;
  sla_deadline: string | null;
  instansi: string;
  created_at: string;
  responded_at: string | null;
}

const lap = (n: number, kode: string, proj: string, t: LngLat, jenis: JenisDugaan, deskripsi: string, dibuat: string): Laporan => ({
  id: uuid(`laporan-${n}`),
  kode_lacak: kode,
  titik: t,
  jenis,
  deskripsi: `${deskripsi} (data simulasi)`,
  foto_url: null,
  status: "terpantau",
  project_id: idProyek(proj),
  hasil_cek: cekLaporan(t, jenis, data),
  device_hash: sha(`perangkat-simulasi-${n}`),
  sla_deadline: null,
  instansi: instansiUntuk(jenis),
  created_at: wib(dibuat).toISOString(),
  responded_at: null,
});

const L1 = lap(1, "IM-A7K2-3B8M", "A", geser(tA, 40, 0), "alih_fungsi_sawah", "Petak sawah di sini mulai diurug dan dipatok untuk deretan rumah", "2026-12-02T10:10:00");
const L2 = lap(2, "IM-C9N4-5D2P", "A", geser(tA, 90, 90), "alih_fungsi_sawah", "Pondasi baru berdiri di tengah hamparan sawah, belum ada papan izin", "2026-12-03T15:40:00");
const L3 = lap(3, "IM-E4R6-7F3Q", "E", geser(tE, 60, 45), "relokasi_belum_jelas", "Rumah di tepi sungai masuk daftar penertiban, belum jelas relokasi dan kompensasinya", "2026-12-04T09:00:00");
const L4 = lap(4, "IM-H2T8-9G5S", "C", geser(tC, 30, 270), "lainnya", "Bangunan ruko terlihat lebih luas dari informasi awal", "2026-11-20T11:00:00");

L2.status = "sinyal_anomali";
L1.status = "sinyal_anomali";
const claimL2 = wib("2026-12-10T09:00:00");
L2.status = "verifikasi_dinas";
L2.sla_deadline = tenggatSLA(claimL2).toISOString();
const claimL3 = wib("2026-12-05T09:00:00");
L3.status = "selesai";
L3.sla_deadline = tenggatSLA(claimL3).toISOString();
L3.responded_at = wib("2026-12-08T13:00:00").toISOString();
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
    ringkasan: "Dinas meminta klarifikasi: KDB di dokumen izin 60% sedangkan hasil ukur dari poligon tapak sekitar 78%. Mohon bukti revisi izin atau gambar terbangun. (data simulasi)",
    created_at: wib("2026-11-26T14:00:00").toISOString(),
  },
  {
    id: uuid("hak-jawab-2"),
    project_id: idProyek("E"),
    peran: "dinas",
    jenis_dokumen: "lainnya",
    dokumen_url: null,
    ringkasan: "Keluarga di lokasi ini sudah didampingi untuk pindah, dengan penjelasan tertulis soal relokasi dan instansi yang bertanggung jawab. (data simulasi)",
    created_at: wib("2026-12-08T13:00:00").toISOString(),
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
  pe("2026-12-04T08:00:00", "project", idProyek("E"), null, "terpantau", audit("E")),
  pe("2026-12-05T09:00:00", "project", idProyek("E"), "terpantau", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L3.sla_deadline }),
  pe("2026-12-08T13:00:00", "project", idProyek("E"), "verifikasi_dinas", "klarifikasi", { aksi: "hak_jawab", peran: "dinas", jenis_dokumen: "lainnya", reply_id: hakJawab[1]!.id }),
  pe("2026-12-12T10:00:00", "project", idProyek("E"), "klarifikasi", "selesai", { aksi: "keputusan_dinas", catatan: "Keluarga sudah pindah dengan pendampingan. Kasus ditutup. (data simulasi)" }),
  // Laporan
  pe("2026-12-02T10:10:00", "report", L1.id, null, "terpantau", { aksi: "laporan_masuk", jenis: L1.jenis }),
  pe("2026-12-03T15:40:00", "report", L2.id, null, "sinyal_anomali", { aksi: "laporan_masuk", jenis: L2.jenis }),
  pe("2026-12-10T09:00:00", "report", L2.id, "sinyal_anomali", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L2.sla_deadline }),
  pe("2026-12-04T09:00:00", "report", L3.id, null, "terpantau", { aksi: "laporan_masuk", jenis: L3.jenis }),
  pe("2026-12-05T09:00:00", "report", L3.id, "terpantau", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L3.sla_deadline }),
  pe("2026-12-08T13:00:00", "report", L3.id, "verifikasi_dinas", "klarifikasi", { aksi: "verifikasi_dinas", catatan: "Keluarga didampingi. Penjelasan relokasi disampaikan tertulis. (data simulasi)" }),
  pe("2026-12-12T10:00:00", "report", L3.id, "klarifikasi", "selesai", { aksi: "verifikasi_dinas", catatan: "Sudah ditangani. (data simulasi)" }),
  pe("2026-11-20T11:00:00", "report", L4.id, null, "terpantau", { aksi: "laporan_masuk", jenis: L4.jenis }),
  pe("2026-11-23T09:00:00", "report", L4.id, "terpantau", "verifikasi_dinas", { aksi: "mulai_verifikasi", sla_deadline: L4.sla_deadline }),
  pe("2026-11-26T14:00:00", "report", L4.id, "verifikasi_dinas", "klarifikasi", { aksi: "verifikasi_dinas", catatan: "Meminta klarifikasi atas selisih KDB. (data simulasi)" }),
];
// L1 hanya menjadi anomali bersama L2; status laporannya dicatat terpantau saat masuk
L1.status = "terpantau";
peristiwa.sort((a, b) => a.ts.localeCompare(b.ts) || a.entity_id.localeCompare(b.entity_id));

const rantai: StatusEvent[] = [];
for (const p of peristiwa) rantai.push(await buatEvent(rantai.at(-1) ?? null, p));

// ---------------------------------------------------------------------------
// Keluaran JSON untuk mock frontend
// ---------------------------------------------------------------------------

const OUT = dataUrl("seed/");
mkdirSync(OUT, { recursive: true });
const tulis = (f: string, v: unknown) => writeFileSync(new URL(f, OUT), JSON.stringify(v, null, 2) + "\n");

tulis("projects.json", proyek.map(({ alasan: _a, ...p }) => p));
tulis("pbg.json", Object.values(PBG));
tulis("reports.json", laporan.map(({ device_hash: _d, responded_at: _r, ...r }) => r));
tulis("hak-jawab.json", hakJawab);
tulis("events.json", rantai);
tulis(
  "flagged.json",
  proyek.filter((p) => p.flags.length > 0).map((p) => ({ project: { ...p, alasan: undefined }, pbg: Object.values(PBG).find((x) => x.id === p.pbg_id), flags: p.flags, alasan: p.alasan })),
);

// ---------------------------------------------------------------------------
// supabase/seed.sql
// ---------------------------------------------------------------------------

const q = (v: unknown): string => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const jb = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const arr = (a: string[]) => (a.length ? `array[${a.map(q).join(",")}]::text[]` : "'{}'::text[]");
const ins = (tabel: string, kolom: string[], baris: string[][]) =>
  baris.length ? `insert into ${tabel} (${kolom.join(", ")}) values\n${baris.map((b) => `  (${b.join(", ")})`).join(",\n")};\n` : "";

const TABEL = "status_events, checkpoints, right_of_reply, reports, projects, pbg_registry, river_segments, zoning_rules";
let sql = `-- DATA CONTOH IndraMaju. Dibuat otomatis oleh scripts/build-seed.mts, jangan edit tangan.
-- Semua proyek REKAAN dan koordinatnya digeser (dataset simulasi). Jalankan SETELAH migrasi.
-- Hanya untuk tabel KOSONG (tidak ada perintah hapus). Mengulang tanpa mengosongkan tabel akan gagal karena duplikat.
-- Untuk mengembalikan database demo yang sudah terisi ke kondisi awal, pakai supabase/reset-demo.sql.

`;
const kepala = sql.length;
sql += ins(
  "zoning_rules",
  ["kode_zona", "nama", "kategori", "kdb_maks", "dasar_hukum", "nilai_contoh"],
  ATURAN_KDB.map((z) => [q(z.kode_zona), q(z.nama), q(z.kategori), q(z.kdb_maks), jb(z.dasar_hukum), q(z.nilai_contoh ?? false)]),
);
sql += ins(
  "river_segments",
  ["id", "nama_sungai", "bertanggul", "kedalaman_m", "offset_m"],
  data.sungai.features.map((f) => [q(f.properties.id), q(f.properties.nama_sungai), q(f.properties.bertanggul), q(f.properties.kedalaman_m), q(f.properties.offset_m)]),
);
sql += ins(
  "pbg_registry",
  ["id", "nomor_pbg", "fungsi", "kdb_izin", "tanggal_terbit", "status_aktif"],
  Object.values(PBG).map((p) => [q(p.id), q(p.nomor_pbg), q(p.fungsi), q(p.kdb_izin), q(p.tanggal_terbit), q(p.status_aktif)]),
);
sql += ins(
  "projects",
  ["id", "nama_fiktif", "kecamatan", "titik", "tapak", "luas_lahan_m2", "pbg_id", "status_kepatuhan", "status_kasus", "flags", "alasan", "skor", "jarak_pantai_m", "hunian_lama", "sla_deadline", "instansi"],
  proyek.map((p) => [q(p.id), q(p.nama_fiktif), q(p.kecamatan), jb(p.titik), p.tapak ? jb(p.tapak) : "null", q(p.luas_lahan_m2), q(p.pbg_id), q(p.status_kepatuhan), q(p.status_kasus), arr(p.flags), arr(p.alasan), q(p.skor), q(p.jarak_pantai_m), q(p.hunian_lama), q(p.sla_deadline), q(p.instansi)]),
);
sql += ins(
  "reports",
  ["id", "kode_lacak", "titik", "jenis", "deskripsi", "deskripsi_disetujui", "foto_path", "status", "project_id", "hasil_cek", "device_hash", "sla_deadline", "instansi", "created_at", "responded_at"],
  laporan.map((r) => [q(r.id), q(r.kode_lacak), jb(r.titik), q(r.jenis), q(r.deskripsi), "true", "null", q(r.status), q(r.project_id), jb(r.hasil_cek), q(r.device_hash), q(r.sla_deadline), q(r.instansi), q(r.created_at), q(r.responded_at)]),
);
sql += ins(
  "right_of_reply",
  ["id", "project_id", "peran", "jenis_dokumen", "dokumen_path", "ringkasan", "created_at"],
  hakJawab.map((h) => [q(h.id), q(h.project_id), q(h.peran), q(h.jenis_dokumen), "null", q(h.ringkasan), q(h.created_at)]),
);
sql += ins(
  "status_events",
  ["seq", "entity_type", "entity_id", "from_status", "to_status", "payload", "ts", "prev_hash", "hash"],
  rantai.map((e) => [q(e.seq), q(e.entity_type), q(e.entity_id), q(e.from_status), q(e.to_status), jb(e.payload), q(e.ts), q(e.prev_hash), q(e.hash)]),
);
mkdirSync(new URL("../supabase/", import.meta.url), { recursive: true });
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
writeFileSync(
  new URL("../supabase/reset-demo.sql", import.meta.url),
  `-- KEMBALIKAN DATABASE DEMO KE KONDISI AWAL. Dibuat otomatis oleh scripts/build-seed.mts, jangan edit tangan.
-- MENGHAPUS semua laporan, hak jawab, keputusan, log audit, dan titik simpan, lalu mengisi ulang data contoh.
-- Satu transaksi: bila ada galat, tidak ada yang berubah. Jalankan utuh di SQL editor Supabase.
-- Berkas di Storage tidak ikut terhapus (privat dan tidak lagi dirujuk). Titik simpan lama di branch
-- audit-anchors sengaja dibiarkan sebagai jejak bahwa data pernah di-reset.

begin;
truncate ${TABEL}, rate_hits;

${sql.slice(kepala)}
commit;
`,
);

console.log("status dihitung engine:");
for (const p of proyek) console.log(`  ${p.id} (${p.kecamatan}): ${p.status_kepatuhan}, skor ${p.skor}, kasus ${p.status_kasus}, flags [${p.flags.join(", ")}], pantai ${p.jarak_pantai_m} m`);
console.log(`peristiwa: ${rantai.length} (rantai hash), laporan: ${laporan.length}, hak jawab: ${hakJawab.length}`);
const e = hasil.get("E")!;
console.log("E: sungai", e.pemeriksaan.find((x) => x.jenis === "sempadan")!.nilai, "m, pantai", e.pemeriksaan.find((x) => x.jenis === "pantai")!.nilai, "m, pendampingan", e.pendampingan);
