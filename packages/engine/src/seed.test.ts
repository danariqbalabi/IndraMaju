// Menjaga data seed demo (public/data/seed) tetap sesuai tabel PRD, dihitung ulang oleh engine.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { alasanIzinJanggal, cekKepatuhan } from "./check";
import { verifikasiRantai } from "./audit";
import { sinyalAnomali } from "./reports";
import { lerengDariTile, tileIdFor } from "./slope";
import type { EngineData, Permit, Project, SlopeTile, StatusEvent } from "../types";

const baca = <T>(f: string): T => JSON.parse(readFileSync(fileURLToPath(new URL(`../../../public/data/${f}`, import.meta.url)), "utf8"));

const data: EngineData = { zona: baca("zona.geojson"), sungai: baca("sungai.geojson") };
const proyek = baca<Project[]>("seed/projects.json");
const pbg = baca<Permit[]>("seed/pbg.json");
const events = baca<StatusEvent[]>("seed/events.json");

const hitung = (id: string) => {
  const p = proyek.find((x) => x.id === id)!;
  const r = cekKepatuhan(
    { titik: p.titik, ...(p.tapak ? { tapak: p.tapak } : {}), ...(p.luas_lahan_m2 ? { luas_lahan_m2: p.luas_lahan_m2 } : {}), pbg: pbg.find((x) => x.id === p.pbg_id) ?? null },
    data,
    { persen: p.lereng_persen!, sumber: "demnas", indikasi_kasar: false },
  );
  return { p, r };
};

describe("seed A–E sesuai tabel PRD", () => {
  it("lereng seed sama dengan grid DEMNAS yang dibaca frontend", () => {
    for (const p of proyek) {
      const tile = baca<SlopeTile>(`slope/${tileIdFor(p.titik, 0.05)}.json`);
      expect(lerengDariTile(tile, p.titik), p.id).toBe(p.lereng_persen);
    }
  });

  it("status tersimpan sama dengan hasil hitung ulang engine", () => {
    for (const p of proyek) {
      const { r } = hitung(p.id);
      expect(r.status, p.id).toBe(p.status_kepatuhan);
      expect(r.skor.total, p.id).toBe(p.skor);
      expect(r.flags, p.id).toEqual(p.flags);
    }
  });

  it("A: jarak efektif ±6 m dari sempadan 15 m, KDB ±78%, tanpa PBG → Indikasi Pelanggaran", () => {
    const { r, p } = hitung("proyek-a");
    const s = r.pemeriksaan.find((x) => x.jenis === "sempadan")!;
    const k = r.pemeriksaan.find((x) => x.jenis === "kdb")!;
    expect(s.nilai).toBeCloseTo(6, 0);
    expect(s.batas).toBe(15);
    expect(k.nilai as number).toBeCloseTo(78, 0);
    expect(k.batas).toBe(40);
    expect(p.pbg_id).toBeNull();
    expect(r.status).toBe("indikasi_pelanggaran");
    expect(p.kecamatan).toBe("Tembalang");
  });

  it("B: PBG aktif, zona lindung, lereng ≥ 40% (DEMNAS) → Indikasi Maladministrasi + alasan 'perlu diverifikasi'", () => {
    const { r, p } = hitung("proyek-b");
    expect(p.lereng_persen!).toBeGreaterThanOrEqual(40);
    expect(r.status).toBe("indikasi_maladministrasi");
    const alasan = alasanIzinJanggal(r);
    expect(alasan.some((a) => a.includes("zona lindung"))).toBe(true);
    expect(alasan.some((a) => a.includes(`${p.lereng_persen}%`.replace(".", ",")) || a.includes(`${p.lereng_persen}%`))).toBe(true);
    expect(alasan.every((a) => a.includes("perlu diverifikasi instansi"))).toBe(true);
  });

  it("C: PBG KDB 50%, terukur ±72% → flag Ketidaksesuaian, status Perlu Verifikasi", () => {
    const { r } = hitung("proyek-c");
    expect(r.selisih_kdb?.kdb_izin).toBe(50);
    expect(r.selisih_kdb?.kdb_terukur).toBeCloseTo(72, 0);
    expect(r.flags).toEqual(["ketidaksesuaian_izin"]);
    expect(r.status).toBe("perlu_verifikasi");
  });

  it("D: KDB 55% (batas 60%), lereng landai → Patuh tanpa flag", () => {
    const { r } = hitung("proyek-d");
    expect(r.pemeriksaan.find((x) => x.jenis === "kdb")!.batas).toBe(60);
    expect(r.status).toBe("patuh");
    expect(r.flags).toEqual([]);
  });

  it("E: proyek publik selesai dengan riwayat status lengkap", () => {
    const e = proyek.find((p) => p.id === "proyek-e")!;
    expect(e.status_kasus).toBe("selesai");
    const urut = events.filter((x) => x.entity_id === "proyek-e").map((x) => x.to_status);
    expect(urut).toEqual(["terpantau", "sinyal_anomali", "verifikasi_dinas", "klarifikasi", "selesai"]);
  });

  it("B dan C muncul di daftar izin janggal, A/D/E tidak", () => {
    const janggal = proyek.filter((p) => p.flags.length > 0).map((p) => p.id);
    expect(janggal.sort()).toEqual(["proyek-b", "proyek-c"]);
  });

  it("dua laporan di dekat A dari perangkat berbeda memicu Sinyal Anomali", () => {
    const lap = baca<{ titik: [number, number]; project_id: string }[]>("seed/reports.json").filter((l) => l.project_id === "proyek-a");
    expect(lap).toHaveLength(2);
    expect(sinyalAnomali(lap[0]!.titik, lap.map((l, i) => ({ titik: l.titik, device_hash: `d${i}` })))).toBe(true);
  });
});

describe("log audit seed", () => {
  it("rantai hash seed valid dari entri pertama (tanpa checkpoint)", async () => {
    expect(await verifikasiRantai(events, [], "00".repeat(32))).toEqual({ ok: true, diverifikasi_sampai_seq: 0, entri_belum_ter_anchor: events.length });
  });
});
