import { describe, expect, it } from "vitest";
import { buatEvent, buatKunciBaru, jcs, kunciPublik, tandatanganiCheckpoint, verifikasiRantai } from "./audit";
import { DATA_UJI, ORIGIN } from "./fixtures";
import { geserTitik } from "./geo";
import { debitRasional, intensitasHujan, kapasitasSaluran, koefLimpasan, simulasi, waktuKonsentrasi } from "./hydro";
import { estimasiRetribusi, praCekPBG } from "./precheck";
import { buatKodeLacak, sinyalAnomali, tenggatSLA } from "./reports";
import { lerengDariElevasi, lerengDariTile, tileIdFor } from "./slope";
import type { Checkpoint, StatusEvent } from "../types";

describe("hidrologi: cocok dengan hitung manual", () => {
  it("Kirpich L=500 m, S=0,05 → ±7,40 menit", () => {
    expect(waktuKonsentrasi(500, 0.05)).toBeCloseTo(7.4, 1);
  });
  it("Mononobe R24=100 mm, tc=1 jam → ±34,67 mm/jam", () => {
    expect(intensitasHujan(100, 1)).toBeCloseTo(34.67, 1);
  });
  it("C komposit KDB 78% → 0,757", () => {
    expect(koefLimpasan(0.78)).toBeCloseTo(0.757, 3);
  });
  it("rasional dan Manning", () => {
    expect(debitRasional(0.5, 100, 1)).toBeCloseTo(13.9, 1);
    expect(kapasitasSaluran({ lebar_m: 1, tinggi_m: 1, kemiringan: 0.001, manning_n: 0.015 })).toBeCloseTo(1.013, 2);
  });
  it("KDB naik → rasio naik; kumulatif menjumlahkan", () => {
    const dasar = { luas_km2: 0.2, panjang_lintasan_m: 600, kemiringan_lahan: 0.03, r24_mm: 120 };
    const saluran = { lebar_m: 1.2, tinggi_m: 1, kemiringan: 0.002, manning_n: 0.015 };
    const rendah = simulasi([{ ...dasar, kdb: 0.25, label: "A" }], saluran);
    const tinggi = simulasi([{ ...dasar, kdb: 0.78, label: "A" }], saluran);
    expect(tinggi.rasio).toBeGreaterThan(rendah.rasio);
    const kum = simulasi([{ ...dasar, kdb: 0.78, label: "A" }, { ...dasar, kdb: 0.6, label: "B" }], saluran);
    expect(kum.total_debit_m3_s).toBeCloseTo(kum.proyek[0]!.debit_m3_s + kum.proyek[1]!.debit_m3_s);
    expect(simulasi([{ ...dasar, luas_km2: 3, kdb: 0.5, label: "X" }], saluran).peringatan).toBeDefined();
  });
});

describe("lereng", () => {
  it("baca tile dan elevasi", () => {
    const tile = { id: "t", origin_lng: 110, origin_lat: -7, cell_deg: 0.001, cols: 2, rows: 2, scale: 10, nodata: -1, data: [50, 430, -1, 90] };
    expect(lerengDariTile(tile, [110.0015, -7.0005])).toBe(43);
    expect(lerengDariTile(tile, [110.0005, -7.0015])).toBeNull();
    expect(lerengDariTile(tile, [111, -7])).toBeNull();
    expect(tileIdFor([110.44, -7.05], 0.05)).toBe("2208_-141");
    // naik 10 m per 100 m ke timur → 5%
    expect(lerengDariElevasi([100, 100, 100, 105, 95], 100)).toBeCloseTo(5);
  });
});

describe("pra-cek PBG", () => {
  it("rencana di dalam sempadan dan KDB berlebih → berisiko ditolak dengan cara perbaikan", () => {
    const titik = geserTitik(ORIGIN, 200, 8);
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 200, luas_lantai_dasar_m2: 150, jumlah_lantai: 2 }, DATA_UJI, null);
    expect(r.kelayakan_awal).toBe("berisiko_ditolak");
    expect(r.kdb_rencana).toBe(75);
    expect(r.potensi_penolakan.some((p) => p.cara_perbaikan.includes("Geser tapak"))).toBe(true);
    expect(r.potensi_penolakan.some((p) => p.cara_perbaikan.includes("80 m²"))).toBe(true);
    expect(r.checklist.every((c) => c.dasar_hukum.rujukan.length > 0)).toBe(true);
    // 300 m² LLt (hunian ≥ 100 m²: If 0,17), 2 lantai (KL 1,09): Σbp·Ip = 0,3·1 + 0,2·2 + 0,5·1,09 = 1,245
    expect(r.retribusi.total_rp).toBe(Math.round(300 * 0.005 * 6_020_000 * 0.17 * 1.245));
    expect(r.retribusi.parameter.every((p) => !p.nilai_contoh)).toBe(true);
  });
  it("retribusi mereproduksi contoh di Lampiran Perda Semarang 10/2023 (dengan SHST contoh Rp 5.340.000)", () => {
    const skala = 5_340_000 / 6_020_000;
    const rumah = estimasiRetribusi({ titik: ORIGIN, fungsi: "hunian", luas_lahan_m2: 100, luas_lantai_dasar_m2: 36, jumlah_lantai: 1 });
    expect(Math.round(rumah.total_rp * skala)).toBe(173_016);
    const restoran = estimasiRetribusi({ titik: ORIGIN, fungsi: "usaha", luas_lahan_m2: 400, luas_lantai_dasar_m2: 246, jumlah_lantai: 3, kompleksitas: "tidak_sederhana" });
    expect(Math.abs(Math.round(restoran.total_rp * skala) - 21_517_423)).toBeLessThanOrEqual(2);
  });
  it("rencana jauh dari sungai, KDB dalam batas → layak", () => {
    const titik = geserTitik(ORIGIN, 1400, 300);
    const r = praCekPBG({ titik, fungsi: "usaha", luas_lahan_m2: 500, luas_lantai_dasar_m2: 250, jumlah_lantai: 3 }, DATA_UJI, null);
    expect(r.kelayakan_awal).toBe("layak");
    expect(r.checklist.some((c) => c.dokumen.includes("NIB"))).toBe(true);
    expect(r.checklist.every((c) => c.dasar_hukum.status_verifikasi === "terverifikasi")).toBe(true);
    expect(r.tahapan.find((t) => t.nama.includes("Konsultasi"))?.estimasi_hari_kerja).toBe(28);
  });
  it("rumah tinggal kecil (1 lantai ≤ 72 m²) → konsultasi TPT maksimal 5 hari kerja", () => {
    const titik = geserTitik(ORIGIN, 1400, 300);
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 120, luas_lantai_dasar_m2: 60, jumlah_lantai: 1 }, DATA_UJI, null);
    const k = r.tahapan.find((t) => t.nama.includes("Konsultasi"));
    expect(k?.nama).toContain("TPT");
    expect(k?.estimasi_hari_kerja).toBe(5);
  });
});

describe("log audit berantai", () => {
  async function rantai(n: number) {
    const ev: StatusEvent[] = [];
    for (let i = 0; i < n; i++) {
      ev.push(
        await buatEvent(ev.at(-1) ?? null, {
          entity_type: "project",
          entity_id: "E",
          from_status: i === 0 ? null : "terpantau",
          to_status: "verifikasi_dinas",
          payload: { catatan: `langkah ${i}` },
          ts: `2026-12-1${i % 10}T00:00:00.000Z`,
        }),
      );
    }
    return ev;
  }

  it("JCS mengurutkan key dan stabil", () => {
    expect(jcs({ b: 1, a: [true, null, "x"], c: { z: 1, y: 2 } })).toBe('{"a":[true,null,"x"],"b":1,"c":{"y":2,"z":1}}');
  });

  it("rantai utuh → hijau; ubah satu entri → merah di entri itu", async () => {
    const priv = buatKunciBaru();
    const pub = await kunciPublik(priv);
    const ev = await rantai(5);
    const cp: Checkpoint = { seq: 4, head_hash: ev[3]!.hash, ts: "2026-12-16T00:00:00.000Z", signature: "", anchor_commit_url: null };
    cp.signature = await tandatanganiCheckpoint(cp, priv);

    expect(await verifikasiRantai(ev, [cp], pub)).toEqual({ ok: true, diverifikasi_sampai_seq: 4, entri_belum_ter_anchor: 1 });

    const rusak = ev.map((e) => ({ ...e }));
    rusak[2]!.to_status = "selesai";
    expect(await verifikasiRantai(rusak, [cp], pub)).toEqual({ ok: false, seq_rusak: 3, alasan: "hash_tidak_cocok" });
  });

  it("admin menghitung ulang seluruh hash → checkpoint bertanda tangan menangkapnya", async () => {
    const priv = buatKunciBaru();
    const pub = await kunciPublik(priv);
    const ev = await rantai(3);
    const cp: Checkpoint = { seq: 3, head_hash: ev[2]!.hash, ts: "2026-12-16T00:00:00.000Z", signature: "", anchor_commit_url: null };
    cp.signature = await tandatanganiCheckpoint(cp, priv);

    const palsu: StatusEvent[] = [];
    for (const e of ev) {
      palsu.push(await buatEvent(palsu.at(-1) ?? null, { ...e, payload: { catatan: "diubah" } }));
    }
    expect(await verifikasiRantai(palsu, [cp], pub)).toMatchObject({ ok: false, alasan: "head_tidak_cocok" });

    const cpPalsu = { ...cp, head_hash: palsu[2]!.hash };
    expect(await verifikasiRantai(palsu, [cpPalsu], pub)).toMatchObject({ ok: false, alasan: "tanda_tangan_invalid" });
  });
});

describe("laporan dan SLA", () => {
  it("SLA 5 hari kerja melewati akhir pekan (WIB)", () => {
    // Jumat 11 Des 2026 10.00 WIB → Jumat 18 Des 2026 10.00 WIB
    const t = tenggatSLA(new Date("2026-12-11T03:00:00Z"));
    expect(t.toISOString()).toBe("2026-12-18T03:00:00.000Z");
  });
  it("sinyal anomali butuh 2 perangkat berbeda dalam 250 m", () => {
    const p = ORIGIN;
    const dekat = geserTitik(p, 100, 0);
    const jauh = geserTitik(p, 400, 0);
    expect(sinyalAnomali(p, [{ titik: dekat, device_hash: "a" }, { titik: dekat, device_hash: "a" }])).toBe(false);
    expect(sinyalAnomali(p, [{ titik: dekat, device_hash: "a" }, { titik: jauh, device_hash: "b" }])).toBe(false);
    expect(sinyalAnomali(p, [{ titik: dekat, device_hash: "a" }, { titik: p, device_hash: "b" }])).toBe(true);
  });
  it("kode lacak berformat SR-XXXX-XXXX", () => {
    expect(buatKodeLacak()).toMatch(/^SR-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });
});
