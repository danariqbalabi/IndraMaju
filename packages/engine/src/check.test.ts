import { describe, expect, it } from "vitest";
import { alasanIzinJanggal, cekKepatuhan, hitungGS, jarakPantaiTerdekat, komponenKDB, komponenPantai, komponenSempadan, tentukanStatus } from "./check";
import { DATA_UJI, ORIGIN, pbg, persegi } from "./fixtures";
import { geserTitik } from "./geo";
import { DASAR } from "./rules";

describe("aturan dasar", () => {
  it("sempadan sungai per ruas mengikuti Permen PUPR 28/2015", () => {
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

  it("komponen p: 1 di bawah 100 m, turun lurus ke 0 di 150 m", () => {
    expect(komponenPantai(40)).toBe(1);
    expect(komponenPantai(99.9)).toBe(1);
    expect(komponenPantai(100)).toBe(1);
    expect(komponenPantai(125)).toBeCloseTo(0.5);
    expect(komponenPantai(150)).toBe(0);
    expect(komponenPantai(5000)).toBe(0);
  });

  it("komponen k: kelebihan dibagi batas, paling besar 1", () => {
    expect(komponenKDB(78, 80)).toBe(0);
    expect(komponenKDB(30, 20)).toBeCloseTo(0.5);
    expect(komponenKDB(60, 20)).toBe(1);
    expect(komponenKDB(10, 0)).toBe(1);
  });

  it("tabel status (PRD 6.3)", () => {
    expect(tentukanStatus(true, 10, false)).toBe("indikasi_pelanggaran");
    expect(tentukanStatus(true, 10, true)).toBe("indikasi_maladministrasi");
    expect(tentukanStatus(false, 45, true)).toBe("perlu_verifikasi");
    expect(tentukanStatus(false, 10, false)).toBe("perlu_verifikasi");
    expect(tentukanStatus(false, 39.9, true)).toBe("patuh");
  });
});

// Fixture: sungai di x = 0, pantai di y = 1900, pita zona di DATA_UJI (lihat fixtures.ts)
describe("lima kasus contoh (PRD bagian 7)", () => {
  it("A: klaster rumah di sawah lindung, tanpa izin, KDB 60% → z=1, k=1, skor 50, Indikasi Pelanggaran", () => {
    const titik = geserTitik(ORIGIN, 500, 600);
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 600), luas_lahan_m2: 1000, pbg: null }, DATA_UJI);
    expect(r.skor).toMatchObject({ z: 1, s: 0, p: 0, k: 1, total: 50 });
    const zona = r.pemeriksaan.find((p) => p.jenis === "zona")!;
    expect(zona.nilai).toBe("P-1");
    expect(zona.aturan_keras).toBe(true);
    expect(zona.dasar_hukum.rujukan).toContain("Pasal 44");
    expect(r.pemeriksaan.find((p) => p.jenis === "kdb")).toMatchObject({ batas: 20, aturan_keras: true });
    expect(r.status).toBe("indikasi_pelanggaran");
  });

  it("B: gudang berizin aktif di sawah lindung, KDB 45% → skor 50, Indikasi Maladministrasi dengan pasal", () => {
    const titik = geserTitik(ORIGIN, 600, 700);
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 450), luas_lahan_m2: 1000, pbg: pbg("B", 45) }, DATA_UJI);
    expect(r.skor.total).toBe(50);
    expect(r.status).toBe("indikasi_maladministrasi");
    expect(r.flags).toContain("maladministrasi");
    const alasan = alasanIzinJanggal(r);
    expect(alasan.some((a) => a.includes("sawah lindung") && a.includes("Pasal 50"))).toBe(true);
    expect(alasan.every((a) => a.includes("perlu diverifikasi instansi"))).toBe(true);
  });

  it("C: ruko di R-2 (maks 80%), KDB izin 60%, terukur 78% → skor 0, selisih 18, Perlu Verifikasi", () => {
    const titik = geserTitik(ORIGIN, 200, 600);
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 780), luas_lahan_m2: 1000, pbg: pbg("C", 60) }, DATA_UJI);
    expect(r.skor.total).toBe(0);
    expect(r.selisih_kdb!.kdb_izin).toBe(60);
    expect(r.selisih_kdb!.selisih).toBeCloseTo(18, 0);
    expect(r.selisih_kdb!.kdb_terukur).toBeCloseTo(78, 0);
    expect(r.flags).toEqual(["ketidaksesuaian_izin"]);
    expect(r.status).toBe("perlu_verifikasi");
  });

  it("D: rumah di R-3 (maks 70%), izin aktif, KDB 58% → skor 0, Patuh", () => {
    const titik = geserTitik(ORIGIN, 1000, 600);
    const r = cekKepatuhan({ titik, tapak: persegi(titik, 580), luas_lahan_m2: 1000, pbg: pbg("D", 58) }, DATA_UJI);
    expect(r.skor.total).toBe(0);
    expect(r.flags).toEqual([]);
    expect(r.status).toBe("patuh");
    expect(r.pendampingan).toBe(false);
  });

  it("E: rumah rawan banjir pesisir, 40 m dari pantai dan 4 m dari sungai → z=0,6 s=1 p=1, skor 71", () => {
    const titik = geserTitik(ORIGIN, 1860, 6); // garis tengah 6 m, offset 2 m → jarak efektif 4 m
    const r = cekKepatuhan({ titik, pbg: null, hunian_lama: true }, DATA_UJI);
    expect(jarakPantaiTerdekat(titik, DATA_UJI)).toBeCloseTo(40, 0);
    expect(r.skor).toMatchObject({ z: 0.6, s: 1, p: 1, total: 71 });
    expect(r.pemeriksaan.find((p) => p.jenis === "sempadan")!.nilai).toBeCloseTo(4, 0);
    // status teknis sama, bahasanya pendampingan
    expect(r.status).toBe("indikasi_pelanggaran");
    expect(r.pendampingan).toBe(true);
  });

  it("tanpa tanda hunian_lama bahasa pendampingan tidak muncul", () => {
    const titik = geserTitik(ORIGIN, 1860, 6);
    expect(cekKepatuhan({ titik, pbg: null }, DATA_UJI).pendampingan).toBe(false);
  });
});

describe("beberapa sungai dengan lebar berbeda", () => {
  const ruas = (nama: string, x: number, offset_m: number, offset_sumber?: "osm" | "asumsi") => ({
    type: "Feature" as const,
    geometry: { type: "LineString" as const, coordinates: [geserTitik(ORIGIN, -500, x), geserTitik(ORIGIN, 500, x)] },
    properties: { id: nama, nama_sungai: nama, bertanggul: false, kedalaman_m: 4, offset_m, ...(offset_sumber ? { offset_sumber } : {}) },
  });
  const data = { ...DATA_UJI, sungai: { type: "FeatureCollection" as const, features: [ruas("Kecil", 30, 2, "asumsi"), ruas("Lebar", -50, 40, "osm")] } } as typeof DATA_UJI;

  it("sungai lebar yang garis tengahnya lebih jauh tetap terdeteksi", () => {
    // 30 m dari garis tengah sungai kecil (jarak efektif 28 m, aman), 50 m dari sungai lebar (jarak efektif 10 m < 15 m)
    const s = cekKepatuhan({ titik: ORIGIN, pbg: null }, data).pemeriksaan.find((p) => p.jenis === "sempadan")!;
    expect(s.nilai).toBeCloseTo(10, 0);
    expect(s.aturan_keras).toBe(true);
    expect(s.penjelasan).toContain("Lebar");
    expect(s.penjelasan).toContain("diukur dari poligon air");
  });

  it("offset asumsi disebut asumsi", () => {
    const s = cekKepatuhan({ titik: geserTitik(ORIGIN, 0, 40), pbg: null }, data).pemeriksaan.find((p) => p.jenis === "sempadan")!;
    expect(s.penjelasan).toContain("Kecil");
    expect(s.penjelasan).toContain("(asumsi)");
  });
});

describe("hasil garis pantai", () => {
  it("selalu berlabel indikasi kasar", () => {
    const r = cekKepatuhan({ titik: geserTitik(ORIGIN, 200, 600), pbg: null }, DATA_UJI);
    const p = r.pemeriksaan.find((x) => x.jenis === "pantai")!;
    expect(p.indikasi_kasar).toBe(true);
    expect(p.dasar_hukum).toBe(DASAR.pantai);
    expect(p.penjelasan).toContain("indikasi kasar");
  });

  it("tanpa data garis pantai: tidak dihitung, bukan nol palsu", () => {
    const r = cekKepatuhan({ titik: ORIGIN, pbg: null }, { ...DATA_UJI, pantai: { type: "FeatureCollection", features: [] } });
    expect(r.pemeriksaan.find((x) => x.jenis === "pantai")!.dihitung).toBe(false);
  });
});

describe("batas", () => {
  const luar = geserTitik(ORIGIN, -3000, 3000); // di Indramayu, di luar semua poligon zona

  it("di luar poligon zona: KDB dibandingkan dengan RTRW 60% sebagai indikasi kasar, bukan aturan keras", () => {
    const r = cekKepatuhan({ titik: luar, kdb_persen: 75, pbg: pbg("X", 75) }, DATA_UJI);
    const k = r.pemeriksaan.find((p) => p.jenis === "kdb")!;
    expect(k).toMatchObject({ nilai: 75, batas: 60, komponen: 0.25, aturan_keras: false, indikasi_kasar: true, dihitung: true });
    expect(k.dasar_hukum.rujukan).toContain("Pasal 152");
  });

  it("di luar poligon zona: status sawah lindung disebut belum terpetakan, bukan aman", () => {
    const z = cekKepatuhan({ titik: luar, pbg: null }, DATA_UJI).pemeriksaan.find((p) => p.jenis === "zona")!;
    expect(z.dihitung).toBe(false);
    expect(z.penjelasan).toContain("belum terpetakan");
  });

  it("titik di luar data: tidak dihitung, tanpa izin → Perlu Verifikasi", () => {
    const kosong = { type: "FeatureCollection" as const, features: [] };
    const r = cekKepatuhan({ titik: [107.0, -6.9], pbg: null }, { zona: DATA_UJI.zona, sungai: kosong, pantai: kosong });
    expect(r.pemeriksaan.every((p) => !p.dihitung)).toBe(true);
    expect(r.status).toBe("perlu_verifikasi");
  });
});
