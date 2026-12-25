// Zona perlindungan setempat (PS): hunian bersyarat (Perbup 50/2023 Lampiran V), jadi Perlu Verifikasi, bukan pelanggaran.
import { describe, expect, it } from "vitest";
import { cekKepatuhan } from "./check";
import { DATA_UJI, ORIGIN } from "./fixtures";
import { geserTitik } from "./geo";
import { praCekPBG } from "./precheck";
import { DASAR } from "./rules";

const titik = geserTitik(ORIGIN, 1400, 500);
const izin = { id: "uji", nomor_pbg: "PBG-UJI", fungsi: "hunian" as const, kdb_izin: 8, tanggal_terbit: "2026-01-01", status_aktif: true };

describe("zona perlindungan setempat", () => {
  it("tanpa atau dengan izin aktif tetap Perlu Verifikasi, tanpa tanda maladministrasi", () => {
    for (const pbg of [null, izin]) {
      const r = cekKepatuhan({ titik, kdb_persen: 8, pbg }, DATA_UJI);
      const zona = r.pemeriksaan.find((p) => p.jenis === "zona")!;
      expect(zona).toMatchObject({ nilai: "PS", aturan_keras: false, komponen: 1, dasar_hukum: DASAR.perlindungan_setempat });
      expect(r.status).toBe("perlu_verifikasi");
      expect(r.flags).toEqual([]);
    }
  });

  it("KDB di atas 10% tetap melanggar aturan keras", () => {
    expect(cekKepatuhan({ titik, kdb_persen: 30, pbg: null }, DATA_UJI).status).toBe("indikasi_pelanggaran");
  });

  it("pra-cek paling baik perlu kajian dan syaratnya disebut", () => {
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 1000, luas_lantai_dasar_m2: 80, jumlah_lantai: 1 }, DATA_UJI);
    expect(r.kelayakan_awal).toBe("perlu_kajian");
    expect(r.potensi_penolakan.map((p) => p.cara_perbaikan).join()).toContain("bukti kepemilikan tanah");
  });
});
