import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bentukHakJawab, bentukLaporan, type BarisHakJawab, type BarisLaporan } from "./berkas";
import type { Ctx } from "./core";
import { keputusanProyek, kirimHakJawab, kirimLaporan, moderasiFoto, mulaiVerifikasi, statistikInstansi, titikValid } from "./handlers";
import { csv } from "./csv";
import { hapusExifJpeg, hashPerangkat, isiSesuaiTipe } from "./media";
import { jalankan } from "./core";
import { pastikanTeksAman } from "./teks";

describe("csv", () => {
  it("escape petik, koma, dan cegah formula injection", () => {
    const out = csv([{ a: 'x,"y"', b: "=HYPERLINK()", c: null }]);
    expect(out).toBe('a,b,c\n"x,""y""",\'=HYPERLINK(),\n');
  });
});

describe("hapus EXIF", () => {
  it("membuang APP1 dan mempertahankan segmen lain", () => {
    const soi = [0xff, 0xd8];
    const app0 = [0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46];
    const app1 = [0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66]; // "Exif" (berisi GPS di file asli)
    const sos = [0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9];
    const out = hapusExifJpeg(new Uint8Array([...soi, ...app0, ...app1, ...sos]));
    expect([...out]).toEqual([...soi, ...app0, ...sos]);
  });
  it("file non-JPEG tidak diubah", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    expect(hapusExifJpeg(png)).toBe(png);
  });
});

describe("hash perangkat", () => {
  it("deterministik dan bergantung salt", async () => {
    const a = await hashPerangkat("perangkat-uji-123456", "s1");
    expect(a).toHaveLength(64);
    expect(await hashPerangkat("perangkat-uji-123456", "s1")).toBe(a);
    expect(await hashPerangkat("perangkat-uji-123456", "s2")).not.toBe(a);
  });
});

describe("validasi laporan (sebelum menyentuh database)", () => {
  const ctx = { db: null, env: {} } as unknown as Ctx; // validasi gagal lebih dulu, db tidak pernah dipakai
  const dasar = { titik: [108.3229, -6.3265] as [number, number], jenis: "alih_fungsi_sawah" as const, deskripsi: "uji", device_id: "perangkat-uji-123456" };

  it("titik hanya di kotak Kabupaten Indramayu", () => {
    expect(titikValid([108.3229, -6.3265])).toBe(true);
    expect(titikValid([110.44, -7.05])).toBe(false); // di luar kabupaten
    expect(titikValid([108.45, -6.25])).toBe(false); // laut
    expect(titikValid([108.5296, -6.7367])).toBe(false); // Cirebon, masih di kotak pencarian
    expect(titikValid([108.3, "x"])).toBe(false);
    expect(titikValid([108.3])).toBe(false);
    expect(titikValid(null)).toBe(false);
  });

  it("titik di luar Indramayu → 400 dengan pesan Indramayu", async () => {
    const r = await kirimLaporan(ctx, { ...dasar, titik: [110.44, -7.05] });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body)).toContain("Kabupaten Indramayu");
  });

  it("jenis laporan lama alih_fungsi_lahan ditolak", async () => {
    const r = await kirimLaporan(ctx, { ...dasar, jenis: "alih_fungsi_lahan" as never });
    expect(r.status).toBe(400);
  });

  it("deskripsi terlalu panjang dan perangkat tak dikenal ditolak", async () => {
    expect((await kirimLaporan(ctx, { ...dasar, deskripsi: "x".repeat(1001) })).status).toBe(400);
    expect((await kirimLaporan(ctx, { ...dasar, device_id: "pendek" })).status).toBe(400);
  });

  it("foto selain JPEG ditolak", async () => {
    const r = await kirimLaporan(ctx, { ...dasar, foto: { bytes: new Uint8Array([1]), tipe: "image/png", nama: "a.png" } });
    expect(r.status).toBe(400);
  });
});

describe("isi berkas dan teks bebas", () => {
  const ctx = { db: null, env: {} } as unknown as Ctx;
  const teks = (s: string) => new TextEncoder().encode(s);

  it("byte awal harus cocok dengan tipe kiriman", async () => {
    expect(isiSesuaiTipe(teks("%PDF-1.7"), "application/pdf")).toBe(true);
    expect(isiSesuaiTipe(teks("<html>"), "application/pdf")).toBe(false);
    expect(isiSesuaiTipe(new Uint8Array(), "image/jpeg")).toBe(false);
    const r = await kirimLaporan(ctx, { titik: [108.3229, -6.3265], jenis: "lainnya", deskripsi: "", device_id: "perangkat-uji-123456", foto: { bytes: teks("<html>"), tipe: "image/jpeg", nama: "a.jpg" } });
    expect(r.status).toBe(400);
  });

  it("dokumen di atas 4 MB ditolak server, bukan dipotong Vercel", async () => {
    const r = await kirimHakJawab(ctx, "dinas", { project_id: "proyek-c", peran: "dinas", jenis_dokumen: "lainnya", ringkasan: "x", dokumen: { bytes: new Uint8Array(4 * 1024 * 1024 + 1), tipe: "application/pdf", nama: "a.pdf" } });
    expect(r).toMatchObject({ status: 400, body: { pesan: "Ukuran dokumen maksimal 4 MB." } });
  });

  it("data pribadi, tautan, dan kata kasar ditolak", () => {
    for (const s of ["hubungi 0812-3456-7890", "+62 812 3456 7890", "a@b.co", "lihat https://x.id", "NIK 3212012345678901", "dasar GOBLOK", "a\u0000b"])
      expect(() => pastikanTeksAman(s, "Catatan"), s).toThrow();
    for (const s of ["", "Dicek lapangan 12 Des 2026, KDB 78% dari 1.000 m2.", "Izin PBG-SIM-0003 terbit 2026-04-03", "Jarak 08 m dari titik 108.32290, -6.32650"])
      expect(() => pastikanTeksAman(s, "Catatan"), s).not.toThrow();
  });

  it("catatan keputusan ikut disaring", async () => {
    expect((await keputusanProyek(ctx, "proyek-a", "dinas", { keputusan: "selesai", catatan: "www.judi.id" })).status).toBe(400);
  });

  it("id laporan bukan UUID → 404, karakter NUL dari Postgres → 400", async () => {
    expect((await mulaiVerifikasi(ctx, "bukan-uuid", "dinas")).status).toBe(404);
    for (const code of ["22021", "22P05"]) expect((await jalankan(async () => { throw Object.assign(new Error(), { code }); })).status).toBe(400);
  });
});

describe("peran", () => {
  const ctx = { db: null, env: {} } as unknown as Ctx;
  it("hanya Dinas yang bisa memutuskan kasus dan moderasi foto", async () => {
    expect((await keputusanProyek(ctx, "proyek-a", "warga", { keputusan: "selesai", catatan: "x" })).status).toBe(403);
    expect((await moderasiFoto(ctx, "id", "pengembang", { setujui: true })).status).toBe(403);
    expect((await mulaiVerifikasi(ctx, "id", null)).status).toBe(403);
  });
});

describe("statistik instansi", () => {
  const statistik = async (reports: object[], hak: object[] = []) => {
    const from = (t: string) => ({ select: async () => ({ data: t === "reports" ? reports : hak, error: null }) });
    const r = await statistikInstansi({ db: { from }, env: {}, sekarang: () => new Date("2026-12-26T00:00:00Z") } as unknown as Ctx);
    return (r.body as { persen_tepat_sla: number | null; rata_waktu_tanggap_jam: number | null }[])[0]!;
  };
  const lap = (b: object) => ({ instansi: "X", status: "terpantau", sla_deadline: null, responded_at: null, created_at: "2026-12-02T03:10:00Z", ...b });

  it("laporan yang tidak pernah diambil dihitung terlambat setelah 5 hari kerja", async () => {
    expect(await statistik([lap({})])).toMatchObject({ persen_tepat_sla: 0, rata_waktu_tanggap_jam: null });
    expect(await statistik([lap({}), lap({ status: "selesai", responded_at: "2026-12-03T03:10:00Z", sla_deadline: "2026-12-09T00:00:00+00:00" })])).toMatchObject({ persen_tepat_sla: 50, rata_waktu_tanggap_jam: 24 });
  });

  it("belum ada data → null, bukan 0", async () => {
    expect(await statistik([lap({ created_at: "2026-12-25T00:00:00Z" })])).toMatchObject({ persen_tepat_sla: null, rata_waktu_tanggap_jam: null });
    expect(await statistik([], [{ id: "1", projects: { instansi: "X" } }])).toMatchObject({ persen_tepat_sla: null });
  });
});

describe("data spasial server", () => {
  it("sama persis dengan public/data yang dipakai browser", () => {
    const baca = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
    const s = baca("./data-spasial.json");
    for (const k of ["zona", "sungai", "pantai"]) expect(s[k], k).toEqual(baca(`../../../public/data/${k}.geojson`));
  });
});

describe("foto laporan", () => {
  const ctx = {
    db: { storage: { from: () => ({ createSignedUrls: async (p: string[]) => ({ data: p.map((path) => ({ path, signedUrl: `https://x/${path}?token=t`, error: null })), error: null }) }) } },
    env: {},
  } as unknown as Ctx;
  const baris = (b: Partial<BarisLaporan>) => ({ id: "1", foto_path: "a.jpeg", ...b }) as BarisLaporan;

  it("belum disetujui: hanya perangkat pengirim yang mendapat tautan, hash tidak pernah keluar", async () => {
    const r = baris({ foto_disetujui: false, device_hash: "h1" });
    expect((await bentukLaporan(ctx, [r], "h1"))[0]).toEqual({ id: "1", foto_disetujui: false, foto_url: "https://x/a.jpeg?token=t" });
    for (const h of ["h2", null]) expect((await bentukLaporan(ctx, [r], h))[0]).toEqual({ id: "1", foto_disetujui: false, foto_url: null, foto_terkunci: true });
  });

  it("disetujui atau tanpa foto", async () => {
    expect((await bentukLaporan(ctx, [baris({ foto_disetujui: true, device_hash: "h1" })]))[0]!.foto_url).toContain("token=");
    expect((await bentukLaporan(ctx, [baris({ foto_path: null })]))[0]).toEqual({ id: "1", foto_url: null });
  });

  it("dokumen dibuka hanya setelah diperiksa tim, dokumen pemilik rumah tidak pernah", async () => {
    const h = (peran: string, dokumen_disetujui: boolean) => ({ id: "1", peran, dokumen_path: "d.pdf", dokumen_disetujui }) as BarisHakJawab;
    const [warga, baru, diperiksa] = await bentukHakJawab(ctx, [h("pemilik_rumah", true), h("pengembang", false), h("pengembang", true)]);
    expect(warga).toEqual({ id: "1", peran: "pemilik_rumah", dokumen_url: null, dokumen_tertutup: true });
    expect(baru).toEqual({ id: "1", peran: "pengembang", dokumen_url: null, dokumen_tertutup: true });
    expect(diperiksa).toEqual({ id: "1", peran: "pengembang", dokumen_url: "https://x/d.pdf?token=t" });
  });

  it("keterangan yang belum disetujui hanya terbaca di perangkat pengirim", async () => {
    const r = baris({ foto_path: null, deskripsi: "isi", deskripsi_disetujui: false, device_hash: "h1" });
    expect((await bentukLaporan(ctx, [r], "h1"))[0]).toEqual({ id: "1", foto_url: null, deskripsi: "isi", deskripsi_menunggu: true });
    for (const h of ["h2", null]) expect((await bentukLaporan(ctx, [r], h))[0]).toEqual({ id: "1", foto_url: null, deskripsi: "", deskripsi_menunggu: true });
    expect((await bentukLaporan(ctx, [{ ...r, deskripsi_disetujui: true }]))[0]).toEqual({ id: "1", foto_url: null, deskripsi: "isi" });
  });

  it("hak jawab memakai pihak yang sesuai peran", async () => {
    const isi = { project_id: "proyek-c", jenis_dokumen: "lainnya" as const, ringkasan: "x" };
    expect((await kirimHakJawab(ctx, "warga", { ...isi, peran: "pengembang" })).status).toBe(403);
    expect((await kirimHakJawab(ctx, "pengembang", { ...isi, peran: "pemilik_rumah" })).status).toBe(403);
    expect((await kirimHakJawab(ctx, null, { ...isi, peran: "dinas" })).status).toBe(403);
  });
});
