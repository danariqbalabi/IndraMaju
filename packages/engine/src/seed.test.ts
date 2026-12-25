// Menjaga data contoh (public/data/seed) tetap sesuai tabel PRD bagian 7, dihitung ulang oleh engine.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { verifikasiRantai } from "./audit";
import { alasanIzinJanggal, cekKepatuhan } from "./check";
import { sinyalAnomali } from "./reports";
import { ATURAN_KDB, BBOX_INDRAMAYU } from "./rules";
import type { EngineData, Permit, Project, StatusEvent } from "../types";

const baca = <T>(f: string): T => JSON.parse(readFileSync(fileURLToPath(new URL(`../../../public/data/${f}`, import.meta.url)), "utf8"));

const data: EngineData = { zona: baca("zona.geojson"), sungai: baca("sungai.geojson"), pantai: baca("pantai.geojson") };
const proyek = baca<Project[]>("seed/projects.json");
const pbg = baca<Permit[]>("seed/pbg.json");
const events = baca<StatusEvent[]>("seed/events.json");

const hitung = (id: string) => {
  const p = proyek.find((x) => x.id === id)!;
  const r = cekKepatuhan(
    {
      titik: p.titik,
      ...(p.tapak ? { tapak: p.tapak } : {}),
      ...(p.luas_lahan_m2 ? { luas_lahan_m2: p.luas_lahan_m2 } : {}),
      ...(p.hunian_lama ? { hunian_lama: true } : {}),
      pbg: pbg.find((x) => x.id === p.pbg_id) ?? null,
    },
    data,
  );
  return { p, r };
};
const item = (r: ReturnType<typeof hitung>["r"], j: string) => r.pemeriksaan.find((x) => x.jenis === j)!;

describe("data contoh sesuai tabel PRD bagian 7", () => {
  it("status dan skor tersimpan sama dengan hasil hitung ulang engine", () => {
    for (const p of proyek) {
      const { r } = hitung(p.id);
      expect(r.status, p.id).toBe(p.status_kepatuhan);
      expect(r.skor.total, p.id).toBe(p.skor);
      expect(r.flags, p.id).toEqual(p.flags);
    }
  });

  it("A: klaster rumah di sawah lindung, tanpa izin, KDB 60% → z=1, k=1, skor 50, Indikasi Pelanggaran", () => {
    const { r, p } = hitung("proyek-a");
    expect(item(r, "zona").nilai).toBe("P-1");
    expect(item(r, "kdb").nilai as number).toBeCloseTo(60, 0);
    expect(item(r, "kdb").batas).toBe(20);
    expect(r.skor).toMatchObject({ z: 1, k: 1, total: 50 });
    expect(p.pbg_id).toBeNull();
    expect(r.status).toBe("indikasi_pelanggaran");
  });

  it("B: izin aktif di sawah lindung, KDB 45% → skor 50, Indikasi Maladministrasi dengan rujukan pasal", () => {
    const { r } = hitung("proyek-b");
    expect(r.skor.total).toBe(50);
    expect(r.status).toBe("indikasi_maladministrasi");
    const alasan = alasanIzinJanggal(r);
    expect(alasan.some((a) => a.includes("sawah lindung") && a.includes("Pasal 50"))).toBe(true);
    expect(alasan.every((a) => a.includes("perlu diverifikasi instansi"))).toBe(true);
  });

  it("C: ruko di R-2, KDB izin 60%, terukur ±78% → skor 0, selisih ±18, Perlu Verifikasi dengan tanda ketidaksesuaian", () => {
    const { r } = hitung("proyek-c");
    expect(item(r, "zona").nilai).toBe("R-2");
    expect(r.skor.total).toBe(0);
    expect(r.selisih_kdb!.kdb_terukur).toBeCloseTo(78, 0);
    expect(r.selisih_kdb!.selisih).toBeCloseTo(18, 0);
    expect(r.flags).toEqual(["ketidaksesuaian_izin"]);
    expect(r.status).toBe("perlu_verifikasi");
  });

  it("D: rumah di R-3, izin aktif, KDB 58% → skor 0, Patuh", () => {
    const { r } = hitung("proyek-d");
    expect(item(r, "zona").nilai).toBe("R-3");
    expect(r.skor.total).toBe(0);
    expect(r.status).toBe("patuh");
    expect(r.flags).toEqual([]);
  });

  it("E: rawan banjir pesisir, ±40 m dari pantai dan ±4 m dari sungai → z=0,6 s=1 p=1, skor 71, bahasa pendampingan", () => {
    const { r, p } = hitung("proyek-e");
    expect(r.skor).toMatchObject({ z: 0.6, s: 1, p: 1, total: 71 });
    expect(item(r, "pantai").nilai as number).toBeGreaterThan(35);
    expect(item(r, "pantai").nilai as number).toBeLessThan(46);
    expect(item(r, "sempadan").nilai as number).toBeCloseTo(4, 0);
    expect(r.pendampingan).toBe(true);
    expect(p.kecamatan).toBe("Kandanghaur");
    expect(p.status_kasus).toBe("selesai");
  });

  it("riwayat kasus E berakhir baik: keluarga didampingi dan kasus selesai", () => {
    const urut = events.filter((x) => x.entity_type === "project" && x.entity_id === "proyek-e").map((x) => x.to_status);
    expect(urut).toEqual(["terpantau", "verifikasi_dinas", "klarifikasi", "selesai"]);
  });

  it("B dan C muncul di daftar izin janggal, A, D, dan E tidak", () => {
    expect(proyek.filter((p) => p.flags.length > 0).map((p) => p.id).sort()).toEqual(["proyek-b", "proyek-c"]);
  });

  it("dua laporan alih fungsi sawah di dekat A dari perangkat berbeda memicu Sinyal Anomali", () => {
    const lap = baca<{ titik: [number, number]; project_id: string; jenis: string }[]>("seed/reports.json").filter((l) => l.project_id === "proyek-a");
    expect(lap).toHaveLength(2);
    expect(lap.every((l) => l.jenis === "alih_fungsi_sawah")).toBe(true);
    expect(sinyalAnomali(lap[0]!.titik, lap.map((l, i) => ({ titik: l.titik, device_hash: `d${i}` })))).toBe(true);
  });
});

describe("data dan aturan", () => {
  it("setiap zona di zona.geojson ada di tabel KDB dengan batas yang sama", () => {
    for (const f of data.zona.features) {
      const a = ATURAN_KDB.find((x) => x.kode_zona === f.properties.kode_zona);
      expect(a, f.properties.kode_zona).toBeDefined();
      expect(f.properties.kdb_maks).toBe(a!.kdb_maks);
    }
  });

  it("semua proyek dan laporan contoh berada di kotak Kabupaten Indramayu", () => {
    const laporan = baca<{ titik: [number, number] }[]>("seed/reports.json");
    for (const { titik: [lng, lat] } of [...proyek, ...laporan]) {
      expect(lng > BBOX_INDRAMAYU.minLng && lng < BBOX_INDRAMAYU.maxLng, `lng ${lng}`).toBe(true);
      expect(lat > BBOX_INDRAMAYU.minLat && lat < BBOX_INDRAMAYU.maxLat, `lat ${lat}`).toBe(true);
    }
  });

  it("rantai hash contoh valid dari entri pertama (tanpa checkpoint)", async () => {
    expect(await verifikasiRantai(events, [], "00".repeat(32))).toEqual({ ok: true, diverifikasi_sampai_seq: 0, entri_belum_ter_anchor: events.length });
  });
});
