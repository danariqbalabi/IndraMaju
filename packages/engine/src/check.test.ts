import { describe, expect, it } from "vitest";
import { alasanIzinJanggal, cekKepatuhan, hitungGS, komponenKDB, komponenLereng, komponenSempadan, tentukanStatus } from "./check";
import { DATA_UJI, ORIGIN, pbg, persegi } from "./fixtures";
import { geserTitik } from "./geo";
import type { SlopeResult } from "../types";

const lereng = (persen: number): SlopeResult => ({ persen, sumber: "demnas", indikasi_kasar: false });

describe("aturan dasar", () => {
  it("sempadan per ruas mengikuti Permen PUPR 28/2015", () => {
    expect(hitungGS({ bertanggul: true, kedalaman_m: 10 })).toBe(3);
    expect(hitungGS({ bertanggul: false, kedalaman_m: 3 })).toBe(10);
    expect(hitungGS({ bertanggul: false, kedalaman_m: 4 })).toBe(15);
    expect(hitungGS({ bertanggul: false, kedalaman_m: 20 })).toBe(15);
    expect(hitungGS({ bertanggul: false, kedalaman_m: 21 })).toBe(30);
  });

  it("komponen s: penuh di dalam GS, linear di pita, nol di luar 1,5·GS", () => {
    expect(komponenSempadan(6, 15)).toBe(1);
    expect(komponenSempadan(15, 15)).toBe(1);
    expect(komponenSempadan(18.75, 15)).toBeCloseTo(0.5);
    expect(komponenSempadan(22.5, 15)).toBe(0);
  });

  it("komponen l dan k", () => {
    expect(komponenLereng(14)).toBe(0);
    expect(komponenLereng(27.5)).toBeCloseTo(0.5);
    expect(komponenLereng(43)).toBe(1);
    expect(komponenKDB(78, 40)).toBeCloseTo(0.95);
    expect(komponenKDB(30, 40)).toBe(0);
    expect(komponenKDB(100, 40)).toBe(1);
    expect(komponenKDB(10, 0)).toBe(1);
  });

  it("tabel status", () => {
    expect(tentukanStatus(true, 10, false)).toBe("indikasi_pelanggaran");
    expect(tentukanStatus(true, 10, true)).toBe("indikasi_maladministrasi");
    expect(tentukanStatus(false, 45, true)).toBe("perlu_verifikasi");
    expect(tentukanStatus(false, 10, false)).toBe("perlu_verifikasi");
    expect(tentukanStatus(false, 39.9, true)).toBe("patuh");
  });
});

describe("lima kasus seed (fixture sintetis)", () => {
  it("A: d_eff 6 m dari GS 15 m, KDB 78% (batas 40%), tanpa PBG → Indikasi Pelanggaran", () => {
    const titik = geserTitik(ORIGIN, 200, 8); // garis tengah 8 m, offset 2 m → d_eff 6 m
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 780), luas_lahan_m2: 1000, pbg: null }, DATA_UJI, lereng(10));
    const s = r.pemeriksaan.find((p) => p.jenis === "sempadan")!;
    const k = r.pemeriksaan.find((p) => p.jenis === "kdb")!;
    expect(s.nilai).toBeCloseTo(6, 0);
    expect(s.batas).toBe(15);
    expect(s.aturan_keras).toBe(true);
    expect(k.nilai).toBeCloseTo(78, 0);
    expect(r.status).toBe("indikasi_pelanggaran");
    expect(r.skor.total).toBeCloseTo(30 + 15 * 0.95, 0);
  });

  it("B: PBG aktif di zona lindung dengan lereng 43% → Indikasi Maladministrasi", () => {
    const titik = geserTitik(ORIGIN, 600, 300);
    const r = cekKepatuhan({ titik, pbg: pbg("B", 40) }, DATA_UJI, lereng(43));
    expect(r.status).toBe("indikasi_maladministrasi");
    expect(r.flags).toContain("maladministrasi");
    const alasan = alasanIzinJanggal(r);
    expect(alasan.some((a) => a.includes("zona lindung"))).toBe(true);
    expect(alasan.some((a) => a.includes("43%"))).toBe(true);
    expect(alasan.every((a) => a.includes("perlu diverifikasi instansi"))).toBe(true);
  });

  it("C: PBG mencatat KDB 50%, terukur 72% → flag Ketidaksesuaian, status naik ke Perlu Verifikasi", () => {
    const titik = geserTitik(ORIGIN, 1000, 300);
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 360), luas_lahan_m2: 500, pbg: pbg("C", 50) }, DATA_UJI, lereng(12));
    expect(r.flags).toEqual(["ketidaksesuaian_izin"]);
    expect(r.status).toBe("perlu_verifikasi");
    expect(r.selisih_kdb?.kdb_terukur).toBeCloseTo(72, 0);
    expect(alasanIzinJanggal(r)[0]).toContain("KDB di dokumen PBG 50%");
  });

  it("D: PBG aktif, KDB 55% (batas 60%), lereng 9% → Patuh", () => {
    const titik = geserTitik(ORIGIN, 1400, 300);
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 1100), luas_lahan_m2: 2000, pbg: pbg("D", 55) }, DATA_UJI, lereng(9));
    expect(r.status).toBe("patuh");
    expect(r.flags).toEqual([]);
    expect(r.skor.total).toBe(0);
  });

  it("titik di luar data: tidak dihitung, tanpa PBG → Perlu Verifikasi", () => {
    const r = cekKepatuhan({ titik: [110.9, -7.5], pbg: null }, { ...DATA_UJI, sungai: { type: "FeatureCollection", features: [] } }, null);
    expect(r.pemeriksaan.every((p) => !p.dihitung)).toBe(true);
    expect(r.status).toBe("perlu_verifikasi");
  });
});
