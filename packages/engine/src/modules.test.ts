import { describe, expect, it } from "vitest";
import { buatEvent, buatKunciBaru, jcs, kunciPublik, tandatanganiCheckpoint, verifikasiRantai } from "./audit";
import { DATA_UJI, ORIGIN } from "./fixtures";
import { geserTitik } from "./geo";
import { peringatanLokasi, praCekPBG } from "./precheck";
import { buatKodeLacak, cekLaporan, POLA_KODE_LACAK, instansiUntuk, sinyalAnomali, tenggatSLA } from "./reports";
import type { Checkpoint, StatusEvent } from "../types";

describe("pra-cek izin (F7)", () => {
  it("lokasi sawah lindung: peringatan dengan pasal muncul tanpa input rencana", () => {
    const titik = geserTitik(ORIGIN, 500, 600);
    const w = peringatanLokasi(titik, DATA_UJI);
    expect(w.sawah_lindung).toBe(true);
    expect(w.dasar_hukum?.rujukan).toContain("Pasal 44");
    expect(peringatanLokasi(geserTitik(ORIGIN, 200, 600), DATA_UJI).sawah_lindung).toBe(false);
  });

  it("di luar poligon zona: bukan 'layak' dan peringatannya 'belum terpetakan'", () => {
    const titik = geserTitik(ORIGIN, -3000, 3000);
    expect(peringatanLokasi(titik, DATA_UJI)).toMatchObject({ sawah_lindung: false, terpetakan: false });
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 200, luas_lantai_dasar_m2: 150, jumlah_lantai: 1 }, DATA_UJI);
    expect(r.kelayakan_awal).toBe("perlu_kajian");
    expect(r.potensi_penolakan.some((p) => p.masalah.includes("indikasi kasar") && p.cara_perbaikan.includes("120 m²"))).toBe(true);
  });

  it("rencana di sawah lindung dan KDB berlebih → berisiko ditolak dengan cara perbaikan", () => {
    const titik = geserTitik(ORIGIN, 500, 600);
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 200, luas_lantai_dasar_m2: 150, jumlah_lantai: 2 }, DATA_UJI);
    expect(r.kelayakan_awal).toBe("berisiko_ditolak");
    expect(r.peringatan_lokasi.sawah_lindung).toBe(true);
    expect(r.kdb_rencana).toBe(75);
    expect(r.potensi_penolakan.some((p) => p.masalah.includes("sawah lindung") && p.cara_perbaikan.includes("batal demi hukum"))).toBe(true);
    expect(r.potensi_penolakan.some((p) => p.cara_perbaikan.includes("40 m²"))).toBe(true);
    expect(r.checklist.every((c) => c.dasar_hukum.rujukan.length > 0)).toBe(true);
  });

  it("retribusi tanpa angka: hanya teks dan tautan", () => {
    const r = praCekPBG({ titik: geserTitik(ORIGIN, 200, 600), fungsi: "hunian", luas_lahan_m2: 200, luas_lantai_dasar_m2: 100, jumlah_lantai: 1 }, DATA_UJI);
    expect(r.retribusi.teks).toBe("Tarif resmi mengikuti Perda Kabupaten Indramayu");
    expect(r.retribusi.dasar_hukum.url).toMatch(/^https:\/\//);
    expect(JSON.stringify(r.retribusi)).not.toMatch(/total_rp|Rp\s?\d/);
  });

  it("rencana di R-2, KDB dalam batas, jauh dari sungai dan pantai → layak", () => {
    const titik = geserTitik(ORIGIN, 200, 600);
    const r = praCekPBG({ titik, fungsi: "usaha", luas_lahan_m2: 500, luas_lantai_dasar_m2: 250, jumlah_lantai: 3 }, DATA_UJI);
    expect(r.kelayakan_awal).toBe("layak");
    expect(r.checklist.some((c) => c.dokumen.includes("NIB"))).toBe(true);
    expect(r.checklist.every((c) => c.dasar_hukum.status_verifikasi === "terverifikasi")).toBe(true);
    expect(r.tahapan.find((t) => t.nama.includes("Konsultasi"))?.estimasi_hari_kerja).toBe(28);
  });

  it("rencana 40 m dari pantai → berisiko ditolak, saran geser menjauhi pantai", () => {
    const titik = geserTitik(ORIGIN, 1860, 600);
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 200, luas_lantai_dasar_m2: 80, jumlah_lantai: 1 }, DATA_UJI);
    expect(r.kelayakan_awal).toBe("berisiko_ditolak");
    expect(r.potensi_penolakan.some((p) => p.masalah.includes("garis pantai") && p.cara_perbaikan.includes("menjauhi pantai"))).toBe(true);
  });

  it("rumah tinggal kecil (1 lantai ≤ 72 m²) → konsultasi TPT maksimal 5 hari kerja", () => {
    const titik = geserTitik(ORIGIN, 200, 600);
    const r = praCekPBG({ titik, fungsi: "hunian", luas_lahan_m2: 120, luas_lantai_dasar_m2: 60, jumlah_lantai: 1 }, DATA_UJI);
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
  it("kode lacak berformat IM-XXXX-XXXX tanpa karakter mirip", () => {
    expect(buatKodeLacak()).toMatch(/^IM-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
  it("instansi penanggung jawab mengikuti jenis laporan", () => {
    expect(instansiUntuk("alih_fungsi_sawah")).toContain("Pertanian");
    expect(instansiUntuk("relokasi_belum_jelas")).toContain("DPUPR");
    expect(instansiUntuk("tanpa_izin")).toContain("DPUPR");
  });
});

it("semua kode lacak buatan server diterima form, kode lama SR- tidak", () => {
  for (let i = 0; i < 500; i++) expect(buatKodeLacak()).toMatch(POLA_KODE_LACAK);
  expect("im-c9n4-5d2p").toMatch(POLA_KODE_LACAK);
  expect("SR-TEMB-2A7K").not.toMatch(POLA_KODE_LACAK);
});

describe("cek otomatis di titik laporan", () => {
  it("laporan sawah menyimpan temuan zona, laporan relokasi memakai bahasa pendampingan", () => {
    const sawah = cekLaporan(geserTitik(ORIGIN, 500, 600), "alih_fungsi_sawah", DATA_UJI);
    expect(sawah).toMatchObject({ status: "indikasi_pelanggaran", skor: 35, pendampingan: false });
    expect(sawah.pemeriksaan.find((p) => p.jenis === "zona")).toMatchObject({ nilai: "P-1", aturan_keras: true });
    expect(cekLaporan(geserTitik(ORIGIN, 1860, 6), "relokasi_belum_jelas", DATA_UJI).pendampingan).toBe(true);
  });
});
