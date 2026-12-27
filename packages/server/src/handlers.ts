// Handler API, tidak bergantung framework. Route Next.js cukup memanggil fungsi ini
// dan meneruskan { status, body, headers }. Kontrak lihat docs/API.md.
import {
  ANOMALI,
  BATAS_LAPORAN_HARIAN,
  JENIS_DUGAAN_VALID,
  LABEL_FLAG,
  LABEL_STATUS_KASUS,
  LABEL_STATUS_KEPATUHAN,
  buatKodeLacak,
  cekLaporan,
  instansiUntuk,
  jarakTitik,
  posisiTitik,
  sinyalAnomali,
  tenggatSLA,
  type AgencyStats,
  type AuditLogResponse,
  type CheckpointsResponse,
  type EngineData,
  type CreateReplyRequest,
  type CreateReportRequest,
  type CreateReportResponse,
  type ExportJenis,
  type FlaggedPermit,
  type LngLat,
  type ModerasiRequest,
  type PeranHakJawab,
  type Permit,
  type Project,
  type ProjectDetail,
  type Report,
  type RightOfReply,
  type StatusKasus,
  type VerifyProjectRequest,
  type VerifyReportRequest,
} from "@indramaju/engine";
import { bentukHakJawab, bentukLaporan, type BarisHakJawab, type BarisLaporan } from "./berkas";
import { kepalaRantai, tambahEvent, type PatchStatus } from "./chain";
import { gagal, jalankan, KonflikStatus, ok, pastikan, sekarang, type Ctx, type Hasil } from "./core";
import { csv } from "./csv";
import dataSpasial from "./data-spasial.json";
import { BATAS_UKURAN_DOKUMEN, BATAS_UKURAN_FOTO, hapusExifJpeg, hashPerangkat, isiSesuaiTipe, jenisDokumenValid, jenisFotoValid } from "./media";
import { cekBatasIP } from "./ratelimit";
import { pastikanTeksAman } from "./teks";

const KOLOM_PROJECT =
  "id, nama_fiktif, kecamatan, titik, tapak, luas_lahan_m2, pbg_id, status_kepatuhan, status_kasus, flags, skor, jarak_pantai_m, hunian_lama, instansi, sla_deadline";
/** Hanya ada di view reports_public */
const KOLOM_PUBLIK = "sla_deadline, deskripsi_menunggu";
const KOLOM_REPORT = "id, kode_lacak, titik, jenis, deskripsi, foto_path, status, project_id, instansi, hasil_cek, created_at";

/** Salinan public/data yang dibuat scripts/build-zona.ts: sungai, pantai, dan zona simulasi */
const DATA_SPASIAL = dataSpasial as unknown as EngineData;

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Buang berkas yang terlanjur diunggah saat penyimpanan datanya gagal. Gagal hapus cukup dicatat: bucket-nya privat. */
async function hapusBerkas(ctx: Ctx, bucket: "bukti" | "dokumen", path: string | null): Promise<void> {
  if (!path) return;
  const { error } = await ctx.db.storage.from(bucket).remove([path]);
  if (error) console.error(error);
}

export interface Berkas {
  bytes: Uint8Array;
  tipe: string;
  nama: string;
}

/** Titik laporan harus angka [lng, lat] di daratan Kabupaten Indramayu */
export function titikValid(t: unknown): t is LngLat {
  return (
    Array.isArray(t) &&
    t.length === 2 &&
    t.every((x) => typeof x === "number" && Number.isFinite(x)) &&
    posisiTitik(t as LngLat, DATA_SPASIAL.pantai) === "dalam"
  );
}

// --- Proyek ----------------------------------------------------------------

export function daftarProyek(ctx: Ctx, q: { kecamatan?: string }) {
  return jalankan(async (): Promise<Hasil<Project[]>> => {
    let query = ctx.db.from("projects").select(KOLOM_PROJECT).order("skor", { ascending: false });
    if (q.kecamatan) query = query.eq("kecamatan", q.kecamatan);
    const { data, error } = await query;
    if (error) throw error;
    return ok(data as Project[]);
  });
}

export function detailProyek(ctx: Ctx, id: string) {
  return jalankan(async (): Promise<Hasil<ProjectDetail>> => {
    const { data: p, error } = await ctx.db.from("projects").select(KOLOM_PROJECT).eq("id", id).maybeSingle();
    if (error) throw error;
    if (!p) return gagal(404, "tidak_ditemukan", "Proyek tidak ditemukan.");
    const proyek = p as Project;
    const [pbg, riwayat, hak] = await Promise.all([
      proyek.pbg_id ? ctx.db.from("pbg_registry").select("*").eq("id", proyek.pbg_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ctx.db.from("status_events").select("*").eq("entity_type", "project").eq("entity_id", id).order("seq"),
      ctx.db.from("right_of_reply").select("*").eq("project_id", id).order("created_at"),
    ]);
    for (const r of [pbg, riwayat, hak]) if (r.error) throw r.error;
    return ok({ ...proyek, pbg: (pbg.data as Permit) ?? null, riwayat: riwayat.data ?? [], hak_jawab: await bentukHakJawab(ctx, (hak.data as BarisHakJawab[]) ?? []) });
  });
}

export function izinJanggal(ctx: Ctx, q: { kecamatan?: string }) {
  return jalankan(async (): Promise<Hasil<FlaggedPermit[]>> => {
    let query = ctx.db
      .from("projects")
      .select(`${KOLOM_PROJECT}, alasan, pbg:pbg_registry(*)`)
      .not("pbg_id", "is", null)
      .neq("flags", "{}");
    if (q.kecamatan) query = query.eq("kecamatan", q.kecamatan);
    const { data, error } = await query;
    if (error) throw error;
    const hasil = (data ?? []).map((row) => {
      const { alasan, pbg, ...project } = row as unknown as Project & { alasan: string[]; pbg: Permit };
      return { project, pbg, flags: project.flags, alasan };
    });
    return ok(hasil);
  });
}

// --- Ekspor open data --------------------------------------------------------

const LISENSI = "# Lisensi: CC BY 4.0. Sumber: IndraMaju (dataset simulasi, nama dan lokasi rekaan; garis sungai dan pantai dari OpenStreetMap, ODbL). Status adalah indikasi, bukan putusan hukum.";

export function ekspor(ctx: Ctx, jenis: string) {
  return jalankan(async (): Promise<Hasil<string>> => {
    const valid: ExportJenis[] = ["proyek", "laporan", "izin-janggal"];
    if (!valid.includes(jenis as ExportJenis)) return gagal(404, "tidak_ditemukan", "Jenis ekspor tidak dikenal.");
    let baris: Record<string, unknown>[] = [];
    if (jenis === "proyek" || jenis === "izin-janggal") {
      let q = ctx.db.from("projects").select("id, nama_fiktif, kecamatan, titik, status_kepatuhan, status_kasus, flags, alasan, skor, pbg_id");
      if (jenis === "izin-janggal") q = q.not("pbg_id", "is", null).neq("flags", "{}");
      const { data, error } = await q.order("id");
      if (error) throw error;
      baris = (data ?? []).map((p) => ({
        id: p.id,
        nama_fiktif: p.nama_fiktif,
        kecamatan: p.kecamatan,
        lng: (p.titik as LngLat)[0],
        lat: (p.titik as LngLat)[1],
        status: LABEL_STATUS_KEPATUHAN[p.status_kepatuhan as keyof typeof LABEL_STATUS_KEPATUHAN],
        status_kasus: LABEL_STATUS_KASUS[p.status_kasus as StatusKasus],
        flags: (p.flags as (keyof typeof LABEL_FLAG)[]).map((f) => LABEL_FLAG[f]).join("; "),
        alasan: (p.alasan as string[]).join(" | "),
        skor: p.skor,
        pbg_id: p.pbg_id ?? "",
      }));
    } else {
      const { data, error } = await ctx.db.from("reports_public").select("kode_lacak, titik, jenis, status, created_at").order("created_at");
      if (error) throw error;
      baris = (data ?? []).map((r) => ({
        kode_lacak: r.kode_lacak,
        lng: (r.titik as LngLat)[0],
        lat: (r.titik as LngLat)[1],
        jenis: r.jenis,
        status: LABEL_STATUS_KASUS[r.status as StatusKasus],
        dibuat: r.created_at,
      }));
    }
    return ok(`${LISENSI}\n${csv(baris)}`, 200, {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="indramaju-${jenis}.csv"`,
    });
  });
}

// --- Laporan -----------------------------------------------------------------

const STATUS_AWAL: StatusKasus[] = ["terpantau", "sinyal_anomali"];
const STATUS_FINAL: StatusKasus[] = ["selesai", "ditindaklanjuti"];

/** Perubahan kasus proyek yang ikut terbawa laporan: bila petugas lain sudah mengubahnya lebih dulu, biarkan status mereka. */
async function abaikanKonflik(...arg: Parameters<typeof tambahEvent>): Promise<void> {
  try {
    await tambahEvent(...arg);
  } catch (e) {
    if (!(e instanceof KonflikStatus)) throw e;
  }
}

/** Proyek terdekat dalam radius klaster (250 m), untuk menautkan laporan ke kasus proyek */
async function proyekTerdekat(ctx: Ctx, titik: LngLat): Promise<{ id: string; status_kasus: StatusKasus } | null> {
  const { data, error } = await ctx.db.from("projects").select("id, titik, status_kasus");
  if (error) throw error;
  let terbaik: { id: string; status_kasus: StatusKasus; jarak: number } | null = null;
  for (const p of (data ?? []) as { id: string; titik: LngLat; status_kasus: StatusKasus }[]) {
    const jarak = jarakTitik(titik, p.titik);
    if (jarak <= ANOMALI.radius_m && (!terbaik || jarak < terbaik.jarak)) terbaik = { id: p.id, status_kasus: p.status_kasus, jarak };
  }
  return terbaik ? { id: terbaik.id, status_kasus: terbaik.status_kasus } : null;
}

export function kirimLaporan(ctx: Ctx, input: CreateReportRequest & { device_id: string; foto?: Berkas }, ip?: string | null) {
  return jalankan(async (): Promise<Hasil<CreateReportResponse>> => {
    pastikan(titikValid(input.titik), "Titik harus berada di daratan Kabupaten Indramayu.");
    pastikan(JENIS_DUGAAN_VALID.includes(input.jenis), "Jenis laporan tidak dikenal.");
    pastikan(typeof input.deskripsi === "string" && input.deskripsi.length <= 1000, "Deskripsi maksimal 1000 karakter.");
    pastikanTeksAman(input.deskripsi, "Deskripsi");
    pastikan(typeof input.device_id === "string" && input.device_id.length >= 16 && input.device_id.length <= 64, "Perangkat tidak dikenali.");
    if (input.foto) {
      pastikan(jenisFotoValid(input.foto.tipe), "Foto harus JPEG (aplikasi mengubahnya otomatis sebelum unggah).");
      pastikan(input.foto.bytes.length <= BATAS_UKURAN_FOTO, "Ukuran foto maksimal 3 MB.");
      pastikan(isiSesuaiTipe(input.foto.bytes, input.foto.tipe), "Isi berkas foto bukan JPEG.");
    }

    const now = sekarang(ctx);
    const device_hash = await hashPerangkat(input.device_id, ctx.env.DEVICE_SALT);
    const sehariLalu = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
    const { count, error: eHit } = await ctx.db
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("device_hash", device_hash)
      .gte("created_at", sehariLalu);
    if (eHit) throw eHit;
    if ((count ?? 0) >= BATAS_LAPORAN_HARIAN) {
      return gagal(429, "batas_harian", `Batas ${BATAS_LAPORAN_HARIAN} laporan per perangkat per hari sudah tercapai.`);
    }
    const tolak = await cekBatasIP(ctx, ip, "lapor");
    if (tolak) return tolak;

    // Foto disimpan dengan nama acak dan TIDAK tampil publik sampai disetujui Dinas
    let foto_path: string | null = null;
    if (input.foto) {
      const bersih = hapusExifJpeg(input.foto.bytes);
      const path = `${now.toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpeg`;
      const { error } = await ctx.db.storage.from("bukti").upload(path, bersih, { contentType: "image/jpeg" });
      if (error) throw error;
      foto_path = path;
    }

    // Klaster: ≥ 2 perangkat unik dalam 250 m (termasuk laporan ini) → Sinyal Anomali
    const { data: sekitar, error: eSek } = await ctx.db.from("reports").select("titik, device_hash").gte("created_at", new Date(now.getTime() - 30 * 86400000).toISOString());
    if (eSek) throw eSek;
    const semua = [...(sekitar ?? []), { titik: input.titik, device_hash }] as { titik: LngLat; device_hash: string }[];
    const anomali = sinyalAnomali(input.titik, semua);
    const status: StatusKasus = anomali ? "sinyal_anomali" : "terpantau";
    const proyek = await proyekTerdekat(ctx, input.titik);
    const hasil_cek = cekLaporan(input.titik, input.jenis, DATA_SPASIAL);

    let kode_lacak = "";
    let id = "";
    for (let coba = 0; coba < 3 && !id; coba++) {
      kode_lacak = buatKodeLacak();
      const { data, error } = await ctx.db
        .from("reports")
        .insert({ kode_lacak, titik: input.titik, jenis: input.jenis, deskripsi: input.deskripsi, foto_path, status, device_hash, project_id: proyek?.id ?? null, instansi: instansiUntuk(input.jenis), hasil_cek })
        .select("id")
        .single();
      if (!error) id = data.id;
      else if (error.code !== "23505") {
        await hapusBerkas(ctx, "bukti", foto_path);
        throw error;
      }
    }
    if (!id) {
      await hapusBerkas(ctx, "bukti", foto_path);
      throw new Error("kode lacak bentrok tiga kali");
    }
    try {
      await tambahEvent(ctx, { entity_type: "report", entity_id: id, from_status: null, to_status: status, payload: { jenis: input.jenis, aksi: "laporan_masuk", project_id: proyek?.id ?? null, cek: { status: hasil_cek.status, skor: hasil_cek.skor } } });
    } catch (e) {
      await ctx.db.from("reports").delete().eq("id", id); // laporan tanpa jejak log tidak boleh ada
      await hapusBerkas(ctx, "bukti", foto_path);
      throw e;
    }

    // Klaster di sekitar proyek menaikkan status kasus proyek (Terpantau → Sinyal Anomali)
    if (anomali && proyek && proyek.status_kasus === "terpantau") {
      const unik = new Set(semua.filter((l) => jarakTitik(input.titik, l.titik) <= ANOMALI.radius_m).map((l) => l.device_hash)).size;
      await abaikanKonflik(
        ctx,
        { entity_type: "project", entity_id: proyek.id, from_status: "terpantau", to_status: "sinyal_anomali", payload: { aksi: "sinyal_anomali", laporan: unik, radius_m: ANOMALI.radius_m } },
        { status_kasus: "sinyal_anomali" },
      );
    }
    return ok({ kode_lacak, status }, 201);
  });
}

export function lacakLaporan(ctx: Ctx, kode: string) {
  return jalankan(async (): Promise<Hasil<Report & { riwayat: unknown[] }>> => {
    const { data, error } = await ctx.db.from("reports_public").select(`${KOLOM_REPORT}, ${KOLOM_PUBLIK}`).eq("kode_lacak", kode.toUpperCase()).maybeSingle();
    if (error) throw error;
    if (!data) return gagal(404, "tidak_ditemukan", "Kode lacak tidak ditemukan.");
    const { data: riwayat, error: e2 } = await ctx.db.from("status_events").select("seq, from_status, to_status, payload, ts").eq("entity_type", "report").eq("entity_id", data.id).order("seq");
    if (e2) throw e2;
    const [laporan] = await bentukLaporan(ctx, [data as BarisLaporan]);
    return ok({ ...laporan!, riwayat: riwayat ?? [] });
  });
}

/**
 * Daftar laporan. Publik: lewat view tanpa device_hash dan tanpa foto dan keterangan yang belum dimoderasi.
 * Peran Dinas: antrean verifikasi. Yang menunggu moderasi hanya terbuka untuk perangkat pengirimnya
 * (device_id dari header x-device-id), karena peran demo bisa dipakai siapa saja.
 */
export function daftarLaporan(ctx: Ctx, peran: string | null, q: { status?: string; project_id?: string }, device_id?: string | null) {
  return jalankan(async (): Promise<Hasil<Report[]>> => {
    const dinas = peran === "dinas";
    let query = dinas
      ? ctx.db.from("reports").select(`${KOLOM_REPORT}, sla_deadline, foto_disetujui, deskripsi_disetujui, device_hash`)
      : ctx.db.from("reports_public").select(`${KOLOM_REPORT}, ${KOLOM_PUBLIK}`);
    if (q.status) query = query.eq("status", q.status);
    if (q.project_id) query = query.eq("project_id", q.project_id);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    const hash = dinas && device_id ? await hashPerangkat(device_id, ctx.env.DEVICE_SALT) : null;
    return ok(await bentukLaporan(ctx, (data ?? []) as unknown as BarisLaporan[], hash));
  });
}

async function bacaLaporanPublik(ctx: Ctx, id: string): Promise<Report> {
  const { data, error } = await ctx.db.from("reports_public").select(`${KOLOM_REPORT}, ${KOLOM_PUBLIK}`).eq("id", id).single();
  if (error) throw error;
  return (await bentukLaporan(ctx, [data as BarisLaporan]))[0]!;
}

/** Dinas mengambil laporan untuk diverifikasi: SLA 5 hari kerja mulai berjalan */
export function mulaiVerifikasi(ctx: Ctx, id: string, peran: string | null, ip?: string | null) {
  return jalankan(async (): Promise<Hasil<Report>> => {
    if (peran !== "dinas") return gagal(403, "peran_salah", "Hanya peran Dinas yang bisa memverifikasi.");
    const tolak = await cekBatasIP(ctx, ip, "dinas");
    if (tolak) return tolak;
    if (!UUID.test(id)) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    const { data: r, error } = await ctx.db.from("reports").select("status, project_id").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!r) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    if (!STATUS_AWAL.includes(r.status)) return gagal(409, "status_tidak_sesuai", "Laporan sudah dalam proses verifikasi.");
    const sla = tenggatSLA(sekarang(ctx)).toISOString();
    await tambahEvent(
      ctx,
      { entity_type: "report", entity_id: id, from_status: r.status, to_status: "verifikasi_dinas", payload: { aksi: "mulai_verifikasi", sla_deadline: sla } },
      { status: "verifikasi_dinas", sla_deadline: sla },
    );
    // Kasus proyek yang tertaut ikut masuk Verifikasi Dinas dengan SLA yang sama
    if (r.project_id) {
      const { data: p, error: eP } = await ctx.db.from("projects").select("status_kasus").eq("id", r.project_id).maybeSingle();
      if (eP) throw eP;
      if (p && STATUS_AWAL.includes(p.status_kasus)) {
        await abaikanKonflik(
          ctx,
          { entity_type: "project", entity_id: r.project_id, from_status: p.status_kasus, to_status: "verifikasi_dinas", payload: { aksi: "mulai_verifikasi", sla_deadline: sla, report_id: id } },
          { status_kasus: "verifikasi_dinas", sla_deadline: sla },
        );
      }
    }
    return ok(await bacaLaporanPublik(ctx, id));
  });
}

export function verifikasiLaporan(ctx: Ctx, id: string, peran: string | null, input: VerifyReportRequest, ip?: string | null) {
  return jalankan(async (): Promise<Hasil<Report>> => {
    if (peran !== "dinas") return gagal(403, "peran_salah", "Hanya peran Dinas yang bisa memverifikasi.");
    pastikan(["klarifikasi", "selesai", "ditindaklanjuti"].includes(input.keputusan), "Keputusan tidak dikenal.");
    pastikan(typeof input.catatan === "string" && input.catatan.trim().length > 0 && input.catatan.length <= 1000, "Catatan wajib diisi (maks 1000 karakter).");
    pastikanTeksAman(input.catatan, "Catatan");
    const tolak = await cekBatasIP(ctx, ip, "dinas");
    if (tolak) return tolak;
    if (!UUID.test(id)) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    const { data: r, error } = await ctx.db.from("reports").select("status, responded_at").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!r) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    if (STATUS_FINAL.includes(r.status)) return gagal(409, "sudah_final", "Laporan sudah selesai.");
    if (STATUS_AWAL.includes(r.status)) return gagal(409, "status_tidak_sesuai", "Laporan harus diverifikasi dulu sebelum diputuskan.");
    if (r.status === input.keputusan) return gagal(409, "status_tidak_sesuai", "Klarifikasi sudah diminta.");
    const patch: PatchStatus = { status: input.keputusan };
    if (!r.responded_at) patch.responded_at = sekarang(ctx).toISOString();
    await tambahEvent(ctx, { entity_type: "report", entity_id: id, from_status: r.status, to_status: input.keputusan, payload: { aksi: "verifikasi_dinas", catatan: input.catatan } }, patch);
    return ok(await bacaLaporanPublik(ctx, id));
  });
}

/** Moderasi manual foto laporan: disetujui → tampil publik; ditolak → file dihapus. Tercatat di log. */
export function moderasiFoto(ctx: Ctx, id: string, peran: string | null, input: ModerasiRequest, ip?: string | null, device_id?: string | null) {
  return jalankan(async (): Promise<Hasil<Report>> => {
    if (peran !== "dinas") return gagal(403, "peran_salah", "Hanya peran Dinas yang bisa memoderasi foto.");
    pastikan(typeof input.setujui === "boolean", "Isi setujui dengan true atau false.");
    const tolak = await cekBatasIP(ctx, ip, "dinas");
    if (tolak) return tolak;
    if (!UUID.test(id)) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    const { data: r, error } = await ctx.db.from("reports").select("status, foto_path, foto_disetujui, device_hash").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!r) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    if (!r.foto_path) return gagal(409, "tanpa_foto", "Laporan ini tidak punya foto.");
    if (r.foto_disetujui) return gagal(409, "sudah_dimoderasi", "Foto sudah disetujui.");
    if (!device_id || (await hashPerangkat(device_id, ctx.env.DEVICE_SALT)) !== r.device_hash) {
      return gagal(403, "foto_terkunci", "Di demo, foto hanya bisa diperiksa dari perangkat yang mengirimnya. Foto dari perangkat lain diperiksa tim.");
    }
    await tambahEvent(
      ctx,
      { entity_type: "report", entity_id: id, from_status: r.status, to_status: r.status, payload: { aksi: "moderasi_foto", disetujui: input.setujui } },
      input.setujui ? { foto_disetujui: true } : { foto_path: null },
    );
    if (!input.setujui) await hapusBerkas(ctx, "bukti", r.foto_path);
    return ok({ ...(await bacaLaporanPublik(ctx, id)), foto_disetujui: input.setujui });
  });
}

/** Moderasi keterangan laporan, aturannya sama dengan foto: disetujui → tampil publik; ditolak → dikosongkan. */
export function moderasiDeskripsi(ctx: Ctx, id: string, peran: string | null, input: ModerasiRequest, ip?: string | null, device_id?: string | null) {
  return jalankan(async (): Promise<Hasil<Report>> => {
    if (peran !== "dinas") return gagal(403, "peran_salah", "Hanya peran Dinas yang bisa memoderasi keterangan.");
    pastikan(typeof input.setujui === "boolean", "Isi setujui dengan true atau false.");
    const tolak = await cekBatasIP(ctx, ip, "dinas");
    if (tolak) return tolak;
    if (!UUID.test(id)) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    const { data: r, error } = await ctx.db.from("reports").select("status, deskripsi, deskripsi_disetujui, device_hash").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!r) return gagal(404, "tidak_ditemukan", "Laporan tidak ditemukan.");
    if (!r.deskripsi) return gagal(409, "tanpa_deskripsi", "Laporan ini tidak punya keterangan.");
    if (r.deskripsi_disetujui) return gagal(409, "sudah_dimoderasi", "Keterangan sudah disetujui.");
    if (!device_id || (await hashPerangkat(device_id, ctx.env.DEVICE_SALT)) !== r.device_hash) {
      return gagal(403, "deskripsi_terkunci", "Di demo, keterangan hanya bisa diperiksa dari perangkat yang mengirimnya. Laporan dari perangkat lain diperiksa tim.");
    }
    await tambahEvent(
      ctx,
      { entity_type: "report", entity_id: id, from_status: r.status, to_status: r.status, payload: { aksi: "moderasi_deskripsi", disetujui: input.setujui } },
      input.setujui ? { deskripsi_disetujui: true } : { deskripsi: "" },
    );
    return ok(await bacaLaporanPublik(ctx, id));
  });
}

// --- Kasus proyek ------------------------------------------------------------

/** Dinas memutuskan kasus proyek: mulai verifikasi (SLA), atau tutup sebagai Selesai / Ditindaklanjuti */
export function keputusanProyek(ctx: Ctx, id: string, peran: string | null, input: VerifyProjectRequest, ip?: string | null) {
  return jalankan(async (): Promise<Hasil<Project>> => {
    if (peran !== "dinas") return gagal(403, "peran_salah", "Hanya peran Dinas yang bisa memutuskan kasus.");
    pastikan(["verifikasi_dinas", "selesai", "ditindaklanjuti"].includes(input.keputusan), "Keputusan tidak dikenal.");
    // Mulai memeriksa belum memutuskan apa-apa, jadi alasannya boleh kosong
    const mulai = input.keputusan === "verifikasi_dinas";
    const catatan = typeof input.catatan === "string" ? input.catatan.trim() : "";
    pastikan((mulai || catatan.length > 0) && catatan.length <= 1000, "Catatan wajib diisi (maks 1000 karakter).");
    pastikanTeksAman(catatan, "Catatan");
    const tolak = await cekBatasIP(ctx, ip, "dinas");
    if (tolak) return tolak;
    const { data: p, error } = await ctx.db.from("projects").select("status_kasus").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!p) return gagal(404, "tidak_ditemukan", "Proyek tidak ditemukan.");
    const dari = p.status_kasus as StatusKasus;
    if (STATUS_FINAL.includes(dari)) return gagal(409, "sudah_final", "Kasus sudah ditutup.");
    if (input.keputusan === "verifikasi_dinas" && dari === "verifikasi_dinas") return gagal(409, "status_tidak_sesuai", "Kasus sudah dalam verifikasi.");
    if (input.keputusan !== "verifikasi_dinas" && STATUS_AWAL.includes(dari)) {
      return gagal(409, "status_tidak_sesuai", "Kasus harus diverifikasi dulu sebelum ditutup.");
    }
    const patch: PatchStatus = { status_kasus: input.keputusan };
    if (input.keputusan === "verifikasi_dinas") patch.sla_deadline = tenggatSLA(sekarang(ctx)).toISOString();
    await tambahEvent(
      ctx,
      { entity_type: "project", entity_id: id, from_status: dari, to_status: input.keputusan, payload: { aksi: mulai ? "mulai_verifikasi" : "keputusan_dinas", ...(catatan ? { catatan } : {}), ...(patch.sla_deadline ? { sla_deadline: patch.sla_deadline } : {}) } },
      patch,
    );
    const { data, error: e2 } = await ctx.db.from("projects").select(KOLOM_PROJECT).eq("id", id).single();
    if (e2) throw e2;
    return ok(data as Project);
  });
}

// --- Hak jawab ---------------------------------------------------------------

/** Peran demo → pihak hak jawab. Warga menjawab sebagai pemilik rumah yang diperiksa (PRD F5). */
const PERAN_HAK_JAWAB: Record<string, PeranHakJawab | undefined> = { dinas: "dinas", pengembang: "pengembang", warga: "pemilik_rumah" };

export function kirimHakJawab(ctx: Ctx, peran: string | null, input: CreateReplyRequest & { dokumen?: Berkas }, ip?: string | null) {
  return jalankan(async (): Promise<Hasil<RightOfReply>> => {
    const sebagai = PERAN_HAK_JAWAB[peran ?? ""];
    if (!sebagai || input.peran !== sebagai) return gagal(403, "peran_salah", "Hak jawab hanya untuk Dinas, Pengembang, atau pemilik rumah, sesuai peran yang dipilih.");
    pastikan(["pbg_sah", "bukti_hunian", "kajian_drainase", "surat_teguran", "revisi", "lainnya"].includes(input.jenis_dokumen), "Jenis dokumen tidak dikenal.");
    pastikan(typeof input.ringkasan === "string" && input.ringkasan.trim().length > 0 && input.ringkasan.length <= 2000, "Ringkasan wajib diisi (maks 2000 karakter).");
    pastikanTeksAman(input.ringkasan, "Ringkasan");
    if (input.dokumen) {
      pastikan(jenisDokumenValid(input.dokumen.tipe), "Dokumen harus PDF, JPEG, atau PNG.");
      pastikan(input.dokumen.bytes.length <= BATAS_UKURAN_DOKUMEN, "Ukuran dokumen maksimal 4 MB.");
      pastikan(isiSesuaiTipe(input.dokumen.bytes, input.dokumen.tipe), "Isi dokumen tidak sesuai jenis berkasnya.");
    }
    const tolak = await cekBatasIP(ctx, ip, "hak_jawab");
    if (tolak) return tolak;
    const { data: p, error } = await ctx.db.from("projects").select("status_kasus").eq("id", input.project_id).maybeSingle();
    if (error) throw error;
    if (!p) return gagal(404, "tidak_ditemukan", "Proyek tidak ditemukan.");
    if (STATUS_FINAL.includes(p.status_kasus)) return gagal(409, "sudah_final", "Kasus sudah ditutup.");

    let dokumen_path: string | null = null;
    if (input.dokumen) {
      const bytes = input.dokumen.tipe === "image/jpeg" ? hapusExifJpeg(input.dokumen.bytes) : input.dokumen.bytes;
      const path = `${input.project_id}/${crypto.randomUUID()}.${input.dokumen.tipe.split("/")[1]}`;
      const { error: eUp } = await ctx.db.storage.from("dokumen").upload(path, bytes, { contentType: input.dokumen.tipe });
      if (eUp) throw eUp;
      dokumen_path = path;
    }
    const { data, error: e2 } = await ctx.db
      .from("right_of_reply")
      .insert({ project_id: input.project_id, peran: sebagai, jenis_dokumen: input.jenis_dokumen, ringkasan: input.ringkasan, dokumen_path })
      .select("*")
      .single();
    if (e2) {
      await hapusBerkas(ctx, "dokumen", dokumen_path);
      throw e2;
    }

    const batalkan = async () => {
      await ctx.db.from("right_of_reply").delete().eq("id", data.id); // hak jawab tanpa jejak log tidak boleh ada
      await hapusBerkas(ctx, "dokumen", dokumen_path);
    };
    try {
      let dari = p.status_kasus as StatusKasus;
      for (let coba = 0; ; coba++) {
        try {
          await tambahEvent(
            ctx,
            { entity_type: "project", entity_id: input.project_id, from_status: dari, to_status: "klarifikasi", payload: { aksi: "hak_jawab", peran: sebagai, jenis_dokumen: input.jenis_dokumen, reply_id: data.id } },
            { status_kasus: "klarifikasi" },
          );
          break;
        } catch (e) {
          if (!(e instanceof KonflikStatus) || coba >= 2) throw e;
          // Status proyek baru saja berubah: hak jawab tetap sah selama kasusnya belum ditutup
          const { data: kini, error: eKini } = await ctx.db.from("projects").select("status_kasus").eq("id", input.project_id).single();
          if (eKini) throw eKini;
          dari = kini.status_kasus;
          if (STATUS_FINAL.includes(dari)) {
            await batalkan();
            return gagal(409, "sudah_final", "Kasus sudah ditutup.");
          }
        }
      }
    } catch (e) {
      await batalkan();
      throw e;
    }
    return ok((await bentukHakJawab(ctx, [data as BarisHakJawab]))[0]!, 201);
  });
}

// --- Audit -------------------------------------------------------------------

export function logAudit(ctx: Ctx, q: { from_seq?: number }) {
  return jalankan(async (): Promise<Hasil<AuditLogResponse>> => {
    const dari = q.from_seq ?? 1;
    pastikan(Number.isInteger(dari) && dari >= 1, "from_seq harus bilangan bulat ≥ 1.");
    // Supabase membatasi 1000 baris per permintaan. Log yang terpotong akan tampak utuh di browser,
    // jadi baca terus sampai kepala rantai.
    const kepala = await kepalaRantai(ctx);
    const events: AuditLogResponse["events"] = [];
    let mulai = dari;
    while (kepala && mulai <= kepala.seq) {
      const { data, error } = await ctx.db.from("status_events").select("*").gte("seq", mulai).order("seq").limit(1000);
      if (error) throw error;
      if (!data?.length) break;
      events.push(...data);
      mulai = data[data.length - 1]!.seq + 1;
    }
    return ok({ events });
  });
}

export function daftarCheckpoint(ctx: Ctx, pubkey: string) {
  return jalankan(async (): Promise<Hasil<CheckpointsResponse>> => {
    const { data, error } = await ctx.db.from("checkpoints").select("*").order("seq");
    if (error) throw error;
    return ok({ checkpoints: data ?? [], pubkey });
  });
}

// --- Statistik instansi (P1) ---------------------------------------------------

export function statistikInstansi(ctx: Ctx) {
  return jalankan(async (): Promise<Hasil<AgencyStats[]>> => {
    const [lap, hak] = await Promise.all([
      ctx.db.from("reports").select("instansi, created_at, responded_at, sla_deadline, status"),
      ctx.db.from("right_of_reply").select("id, projects(instansi)"),
    ]);
    if (lap.error) throw lap.error;
    if (hak.error) throw hak.error;
    const now = sekarang(ctx);
    const hakPer = new Map<string, number>();
    for (const h of (hak.data ?? []) as unknown as { projects: { instansi: string } | null }[]) {
      const i = h.projects?.instansi;
      if (i) hakPer.set(i, (hakPer.get(i) ?? 0) + 1);
    }
    const per = new Map<string, NonNullable<typeof lap.data>>();
    for (const r of lap.data ?? []) per.set(r.instansi, [...(per.get(r.instansi) ?? []), r]);
    for (const i of hakPer.keys()) if (!per.has(i)) per.set(i, []);
    const hasil: AgencyStats[] = [...per.entries()].map(([instansi, rs]) => {
      const dijawab = rs.filter((r) => r.responded_at);
      // Laporan yang tidak pernah diambil tidak punya tenggat, jadi tenggatnya dihitung dari hari masuk
      const tenggat = (r: { sla_deadline: string | null; created_at: string }) => (r.sla_deadline ? new Date(r.sla_deadline) : tenggatSLA(new Date(r.created_at)));
      const tepat = dijawab.filter((r) => new Date(r.responded_at!) <= tenggat(r));
      // Lewat tenggat tanpa jawaban dihitung terlambat, bukan diabaikan
      const terlambatBelumDijawab = rs.filter((r) => !r.responded_at && !STATUS_FINAL.includes(r.status) && tenggat(r) < now).length;
      const penyebut = dijawab.length + terlambatBelumDijawab;
      const rataJam = dijawab.length
        ? dijawab.reduce((a, r) => a + (new Date(r.responded_at!).getTime() - new Date(r.created_at).getTime()), 0) / dijawab.length / 3600000
        : null;
      const minggu = new Map<string, { laporan: number; selesai: number }>();
      for (const r of rs) {
        const d = new Date(r.created_at);
        d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
        const k = d.toISOString().slice(0, 10);
        const m = minggu.get(k) ?? { laporan: 0, selesai: 0 };
        m.laporan++;
        if (STATUS_FINAL.includes(r.status)) m.selesai++;
        minggu.set(k, m);
      }
      return {
        instansi,
        jumlah_laporan: rs.length,
        persen_tepat_sla: penyebut ? Math.round((tepat.length / penyebut) * 100) : null,
        rata_waktu_tanggap_jam: rataJam === null ? null : Math.round(rataJam * 10) / 10,
        jumlah_hak_jawab: hakPer.get(instansi) ?? 0,
        tren_mingguan: [...minggu.entries()].sort().map(([minggu, v]) => ({ minggu, ...v })),
      };
    });
    return ok(hasil);
  });
}
