// Menjalankan migrasi dan data contoh di Postgres sungguhan (PGlite, di memori) supaya SQL-nya terbukti jalan.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buatEvent, verifikasiRantai, type StatusEvent } from "@indramaju/engine";
import { beforeAll, describe, expect, it } from "vitest";

const sql = (f: string) => readFileSync(fileURLToPath(new URL(`../../../supabase/${f}`, import.meta.url)), "utf8");

// Supabase menyediakan peran dan skema storage; di PGlite kita buat tiruan minimalnya.
const TIRUAN_SUPABASE = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
`;

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(TIRUAN_SUPABASE);
  await db.exec(sql("migrations/20261225000000_skema_awal.sql"));
  await db.exec(sql("migrations/20261225010000_rantai_dan_batas.sql"));
  await db.exec(sql("migrations/20261226000000_moderasi_dan_kunci_status.sql"));
  await db.exec(sql("seed.sql"));
});

const hitung = async (q: string) => Number(((await db.query<{ n: number }>(`select count(*)::int as n from ${q}`)).rows[0]!.n));

describe("skema dan data contoh di Postgres", () => {
  it("data contoh masuk lengkap", async () => {
    expect(await hitung("projects")).toBe(5);
    expect(await hitung("pbg_registry")).toBe(3);
    expect(await hitung("reports")).toBe(4);
    expect(await hitung("status_events")).toBe(22);
    expect(await hitung("zoning_rules")).toBeGreaterThanOrEqual(9);
  });

  it("gs_m sungai dihitung dari kedalaman dan tanggul (Permen PUPR 28/2015)", async () => {
    const r = await db.query<{ gs: number }>("select distinct gs_m::int as gs from river_segments order by 1");
    expect(r.rows.map((x) => x.gs)).toEqual([10, 15]);
  });

  it("rantai hash dari database lolos verifikasi browser", async () => {
    const { rows } = await db.query<StatusEvent>("select * from status_events order by seq");
    const events = rows.map((e) => ({ ...e, seq: Number(e.seq) }));
    expect(await verifikasiRantai(events, [], "00".repeat(32))).toMatchObject({ ok: true });
  });

  it("admin mengubah satu entri di database → verifikasi merah tepat di entri itu", async () => {
    const { buatKunciBaru, kunciPublik, tandatanganiCheckpoint } = await import("@indramaju/engine");
    const priv = buatKunciBaru();
    const pub = await kunciPublik(priv);
    const asli = (await db.query<StatusEvent>("select * from status_events order by seq")).rows.map((e) => ({ ...e, seq: Number(e.seq) }));
    const cp = { seq: 22, head_hash: asli[21]!.hash, ts: "2026-12-25T00:00:00.000Z", signature: "", anchor_commit_url: null };
    cp.signature = await tandatanganiCheckpoint(cp, priv);
    expect(await verifikasiRantai(asli, [cp], pub)).toMatchObject({ ok: true, diverifikasi_sampai_seq: 22 });

    // Simulasi admin: ubah isi entri ke-5 langsung di tabel, lalu baca ulang salinannya
    await db.query("update status_events set to_status = 'selesai' where seq = 5");
    const dipalsukan = (await db.query<StatusEvent>("select * from status_events order by seq")).rows.map((e) => ({ ...e, seq: Number(e.seq) }));
    expect(await verifikasiRantai(dipalsukan, [cp], pub)).toEqual({ ok: false, seq_rusak: 5, alasan: "hash_tidak_cocok" });
    await db.query("update status_events set to_status = $1 where seq = 5", [asli[4]!.to_status]); // kembalikan untuk tes berikutnya
  });

  it("terapkan_event menambah event dan mengubah status dalam satu langkah", async () => {
    const { rows } = await db.query<{ seq: number; hash: string }>("select seq, hash from status_events order by seq desc limit 1");
    const kepala = { seq: Number(rows[0]!.seq), hash: rows[0]!.hash };
    const ev = await buatEvent(kepala, { entity_type: "project", entity_id: "proyek-b", from_status: "terpantau", to_status: "verifikasi_dinas", payload: { aksi: "keputusan_dinas" } });
    await db.query("select terapkan_event($1::jsonb, $2::jsonb)", [JSON.stringify(ev), JSON.stringify({ status_kasus: "verifikasi_dinas" })]);
    const p = await db.query<{ status_kasus: string }>("select status_kasus from projects where id = 'proyek-b'");
    expect(p.rows[0]!.status_kasus).toBe("verifikasi_dinas");
    expect(await hitung("status_events")).toBe(23);
  });

  it("seq bentrok membatalkan semuanya: status tidak berubah", async () => {
    const dupe = await buatEvent(null, { entity_type: "project", entity_id: "proyek-d", from_status: "terpantau", to_status: "selesai", payload: {} });
    await expect(db.query("select terapkan_event($1::jsonb, $2::jsonb)", [JSON.stringify(dupe), JSON.stringify({ status_kasus: "selesai" })])).rejects.toThrow();
    const p = await db.query<{ status_kasus: string }>("select status_kasus from projects where id = 'proyek-d'");
    expect(p.rows[0]!.status_kasus).toBe("terpantau");
  });

  it("entitas yang tidak ada membatalkan event", async () => {
    const { rows } = await db.query<{ seq: number; hash: string }>("select seq, hash from status_events order by seq desc limit 1");
    const ev = await buatEvent({ seq: Number(rows[0]!.seq), hash: rows[0]!.hash }, { entity_type: "project", entity_id: "tidak-ada", from_status: null, to_status: "terpantau", payload: {} });
    await expect(db.query("select terapkan_event($1::jsonb, $2::jsonb)", [JSON.stringify(ev), JSON.stringify({ status_kasus: "terpantau" })])).rejects.toThrow(/tidak ditemukan/);
    expect(await hitung("status_events")).toBe(23);
  });

  it("status asal yang sudah berubah ditolak (PT409) dan tidak meninggalkan entri log", async () => {
    const { rows } = await db.query<{ seq: number; hash: string }>("select seq, hash from status_events order by seq desc limit 1");
    // proyek-b sudah verifikasi_dinas; petugas kedua masih mengira terpantau
    const ev = await buatEvent({ seq: Number(rows[0]!.seq), hash: rows[0]!.hash }, { entity_type: "project", entity_id: "proyek-b", from_status: "terpantau", to_status: "verifikasi_dinas", payload: {} });
    await expect(db.query("select terapkan_event($1::jsonb, $2::jsonb)", [JSON.stringify(ev), JSON.stringify({ status_kasus: "verifikasi_dinas" })])).rejects.toMatchObject({ code: "PT409" });
    expect(await hitung("status_events")).toBe(23);
  });

  it("keterangan laporan baru disembunyikan dari publik sampai disetujui, laporan contoh tetap tampil", async () => {
    await db.query("insert into reports (kode_lacak, titik, jenis, device_hash, deskripsi) values ('IM-UJI5-0005', '[108.3,-6.3]'::jsonb, 'lainnya', 'h', 'rahasia')");
    const baca = async () => (await db.query<{ deskripsi: string; deskripsi_menunggu: boolean }>("select deskripsi, deskripsi_menunggu from reports_public where kode_lacak = 'IM-UJI5-0005'")).rows[0];
    expect(await baca()).toEqual({ deskripsi: "", deskripsi_menunggu: true });
    await db.query("update reports set deskripsi_disetujui = true where kode_lacak = 'IM-UJI5-0005'");
    expect(await baca()).toEqual({ deskripsi: "rahasia", deskripsi_menunggu: false });
    expect(await hitung("reports_public where deskripsi like '%(data simulasi)'")).toBe(4);
  });

  it("migrasi moderasi di database yang sudah berisi laporan contoh: laporannya langsung disetujui", async () => {
    const lama = new PGlite();
    await lama.exec(TIRUAN_SUPABASE);
    for (const f of ["20261225000000_skema_awal", "20261225010000_rantai_dan_batas"]) await lama.exec(sql(`migrations/${f}.sql`));
    await lama.query("insert into reports (kode_lacak, titik, jenis, device_hash, deskripsi) values ('IM-A7K2-3B8M', '[108.3,-6.3]'::jsonb, 'lainnya', 'h', 'contoh'), ('IM-UJI6-0006', '[108.3,-6.3]'::jsonb, 'lainnya', 'h', 'kiriman')");
    await lama.exec(sql("migrations/20261226000000_moderasi_dan_kunci_status.sql"));
    expect((await lama.query("select deskripsi from reports_public order by kode_lacak")).rows).toEqual([{ deskripsi: "contoh" }, { deskripsi: "" }]);
    await lama.close();
  });

  it("jenis laporan di luar daftar ditolak, jenis sawah dan relokasi diterima", async () => {
    const baris = (jenis: string, kode: string) =>
      db.query("insert into reports (kode_lacak, titik, jenis, device_hash) values ($1, '[108.3,-6.3]'::jsonb, $2, 'h')", [kode, jenis]);
    await expect(baris("alih_fungsi_lahan", "IM-UJI1-0001")).rejects.toThrow();
    await baris("alih_fungsi_sawah", "IM-UJI2-0002");
    await baris("relokasi_belum_jelas", "IM-UJI3-0003");
  });

  it("view publik menyembunyikan foto sebelum disetujui dan tidak membocorkan device_hash", async () => {
    await db.query("insert into reports (kode_lacak, titik, jenis, device_hash, foto_path, foto_disetujui) values ('IM-UJI4-0004', '[108.3,-6.3]'::jsonb, 'lainnya', 'rahasia', '2026-12-25/x.jpeg', false)");
    const r = await db.query<Record<string, unknown>>("select * from reports_public where kode_lacak = 'IM-UJI4-0004'");
    expect(r.rows[0]!.foto_path).toBeNull();
    expect(Object.keys(r.rows[0]!)).not.toContain("device_hash");
    await db.query("update reports set foto_disetujui = true where kode_lacak = 'IM-UJI4-0004'");
    const s = await db.query<{ foto_path: string }>("select foto_path from reports_public where kode_lacak = 'IM-UJI4-0004'");
    expect(s.rows[0]!.foto_path).toBe("2026-12-25/x.jpeg");
  });
});

describe("reset data demo", () => {
  it("mengembalikan database yang sudah diacak ke kondisi seed", async () => {
    const d = new PGlite();
    await d.exec(TIRUAN_SUPABASE);
    for (const f of ["20261225000000_skema_awal", "20261225010000_rantai_dan_batas", "20261226000000_moderasi_dan_kunci_status"]) await d.exec(sql(`migrations/${f}.sql`));
    await d.exec(sql("seed.sql"));
    const isi = async () => (await d.query("select * from status_events order by seq")).rows.concat((await d.query("select * from projects order by id")).rows, (await d.query("select * from reports order by id")).rows);
    const awal = await isi();
    await d.exec("update projects set status_kasus = 'selesai'; update reports set status = 'selesai'; insert into rate_hits (kunci, aksi) values ('k', 'lapor'); insert into checkpoints select seq, hash, ts, 'x', null from status_events limit 1;");
    await d.exec(sql("reset-demo.sql"));
    expect(await isi()).toEqual(awal);
    for (const t of ["rate_hits", "checkpoints"]) expect((await d.query(`select * from ${t}`)).rows).toEqual([]);
    await d.close();
  });
});

describe("hak akses peran (proyek Supabase baru tidak memberi hak otomatis)", () => {
  const sebagai = async (peran: string, q: string) => {
    await db.exec(`set role ${peran}`);
    try {
      return await db.query<Record<string, unknown>>(q);
    } finally {
      await db.exec("reset role");
    }
  };

  it("publik hanya membaca data publik", async () => {
    for (const t of ["zoning_rules", "river_segments", "pbg_registry", "projects", "right_of_reply", "status_events", "checkpoints", "reports_public"])
      for (const peran of ["anon", "authenticated"]) await expect(sebagai(peran, `select * from ${t} limit 1`), `${peran} ${t}`).resolves.toBeDefined();
    await expect(sebagai("anon", "select * from reports")).rejects.toThrow(/permission denied/);
    await expect(sebagai("anon", "select * from rate_hits")).rejects.toThrow(/permission denied/);
    await expect(sebagai("anon", "delete from status_events")).rejects.toThrow(/permission denied/);
    await expect(sebagai("anon", "select terapkan_event('{}'::jsonb)")).rejects.toThrow(/permission denied/);
  });

  it("bucket berkas privat: foto dan dokumen tidak bisa dibuka tanpa tautan dari API", async () => {
    expect((await db.query<{ public: boolean }>("select public from storage.buckets")).rows.map((b) => b.public)).toEqual([false, false]);
  });

  it("server (service_role) bisa membaca dan menulis yang dipakai API", async () => {
    expect((await sebagai("service_role", "select * from reports")).rows.length).toBeGreaterThan(0);
    await sebagai("service_role", "insert into rate_hits (kunci, aksi) values ('k', 'lapor')");
    const { rows } = await db.query<{ seq: number; hash: string }>("select seq, hash from status_events order by seq desc limit 1");
    const ev = await buatEvent({ seq: Number(rows[0]!.seq), hash: rows[0]!.hash }, { entity_type: "project", entity_id: "proyek-b", from_status: "verifikasi_dinas", to_status: "klarifikasi", payload: {} });
    await sebagai("service_role", `select terapkan_event('${JSON.stringify(ev)}'::jsonb, '{"status_kasus":"klarifikasi"}'::jsonb)`);
    expect((await sebagai("service_role", "select status_kasus from projects where id = 'proyek-b'")).rows[0]!.status_kasus).toBe("klarifikasi");
  });
});
