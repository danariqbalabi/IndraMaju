// Smoke test handler server terhadap Supabase sungguhan.
// Pakai:
//   node --env-file=.env --import tsx scripts/smoke-test.mts           (hanya baca, aman diulang)
//   node --env-file=.env --import tsx scripts/smoke-test.mts --tulis   (uji tulis: lapor, verifikasi, hak jawab, checkpoint)
// Uji tulis membuat data uji lalu MENGHAPUS-nya lagi (rantai hash kembali ke 22 entri contoh).
// Anchor GitHub dimatikan selama uji, jadi tidak ada commit ke repo. Tidak ada nilai rahasia yang dicetak.
import { readFileSync } from "node:fs";
import { verifikasiRantai } from "../packages/engine/src/audit";
import {
  buatCheckpoint,
  ctxDefault,
  daftarCheckpoint,
  daftarLaporan,
  daftarProyek,
  detailProyek,
  ekspor,
  izinJanggal,
  keputusanProyek,
  kirimHakJawab,
  kirimLaporan,
  lacakLaporan,
  logAudit,
  moderasiDeskripsi,
  moderasiFoto,
  mulaiVerifikasi,
  pubkeyDariEnv,
  statistikInstansi,
  verifikasiLaporan,
} from "../packages/server/src/index";
import type { Ctx } from "../packages/server/src/index";

const TULIS = process.argv.includes("--tulis");
let lulus = 0;
let gagal = 0;
const cek = (nama: string, kondisi: boolean, info?: unknown) => {
  if (kondisi) lulus++;
  else gagal++;
  console.log(`${kondisi ? "  OK  " : " GAGAL"} ${nama}${!kondisi && info !== undefined ? `  -> ${JSON.stringify(info).slice(0, 300)}` : ""}`);
};
const ambil = <T,>(r: { status: number; body: unknown }) => r.body as T;

const ctx = ctxDefault();
const pubkey = await pubkeyDariEnv(ctx);

console.log("\n== Baca ==");
{
  const r = await daftarProyek(ctx, {});
  const p = ambil<{ id: string; status_kepatuhan: string }[]>(r);
  cek("GET proyek: 5 proyek seed", r.status === 200 && p.length === 5, r);
  const status = Object.fromEntries(p.map((x) => [x.id, x.status_kepatuhan]));
  cek(
    "status A–E sesuai tabel PRD",
    status["proyek-a"] === "indikasi_pelanggaran" &&
      status["proyek-b"] === "indikasi_maladministrasi" &&
      status["proyek-c"] === "perlu_verifikasi" &&
      status["proyek-d"] === "patuh" &&
      status["proyek-e"] === "indikasi_pelanggaran",
    status,
  );
  const t = await daftarProyek(ctx, { kecamatan: "Juntinyuat" });
  cek("filter kecamatan Juntinyuat: A dan B", ambil<{ id: string }[]>(t).map((x) => x.id).sort().join() === "proyek-a,proyek-b", t);
}
{
  const r = await detailProyek(ctx, "proyek-c");
  const d = ambil<{ pbg: { kdb_izin: number } | null; riwayat: unknown[]; hak_jawab: unknown[] }>(r);
  cek("detail proyek C: PBG, 3 riwayat, 1 hak jawab", r.status === 200 && d.pbg?.kdb_izin === 60 && d.riwayat.length === 3 && d.hak_jawab.length === 1, r);
  cek("detail proyek tak dikenal → 404", (await detailProyek(ctx, "tidak-ada")).status === 404);
}
{
  const r = await izinJanggal(ctx, {});
  const f = ambil<{ project: { id: string }; alasan: string[] }[]>(r);
  cek("izin janggal: B dan C", r.status === 200 && f.map((x) => x.project.id).sort().join() === "proyek-b,proyek-c", r);
  cek("alasan berbahasa 'indikasi yang perlu diverifikasi'", f.every((x) => x.alasan.length > 0 && x.alasan.every((a) => a.includes("perlu diverifikasi instansi"))), f);
}
for (const jenis of ["proyek", "izin-janggal", "laporan"]) {
  const r = await ekspor(ctx, jenis);
  cek(`ekspor ${jenis}.csv berlisensi`, r.status === 200 && String(r.body).startsWith("# Lisensi: CC BY 4.0") && r.headers?.["content-type"]?.includes("text/csv") === true, r.status);
}
cek("ekspor jenis tak dikenal → 404", (await ekspor(ctx, "rahasia")).status === 404);
{
  const r = await lacakLaporan(ctx, "im-c9n4-5d2p");
  const l = ambil<{ status: string; riwayat: unknown[]; device_hash?: string }>(r);
  cek("lacak laporan (huruf kecil diterima)", r.status === 200 && l.status === "verifikasi_dinas" && l.riwayat.length === 2, r);
  cek("laporan publik TIDAK membocorkan device_hash", !("device_hash" in l), Object.keys(l));
  cek("kode lacak salah → 404", (await lacakLaporan(ctx, "IM-XXXX-XXXX")).status === 404);
}
{
  const [log, cp] = await Promise.all([logAudit(ctx, {}), daftarCheckpoint(ctx, pubkey)]);
  const ev = ambil<{ events: Parameters<typeof verifikasiRantai>[0] }>(log).events;
  const c = ambil<{ checkpoints: Parameters<typeof verifikasiRantai>[1] }>(cp).checkpoints;
  cek("log audit: 22 entri contoh", ev.length === 22, ev.length);
  const v = await verifikasiRantai(ev, c, pubkey);
  cek("rantai hash dari database valid", v.ok === true, v);
}
{
  const r = await daftarLaporan(ctx, null, {});
  const l = ambil<Record<string, unknown>[]>(r);
  cek("daftar laporan publik: 4 laporan seed tanpa device_hash/foto_disetujui", r.status === 200 && l.length === 4 && l.every((x) => !("device_hash" in x) && !("foto_disetujui" in x)), r);
  const d = ambil<Record<string, unknown>[]>(await daftarLaporan(ctx, "dinas", { status: "verifikasi_dinas" }));
  cek("antrean Dinas (status verifikasi_dinas) memuat status moderasi foto", d.length >= 1 && d.every((x) => x.status === "verifikasi_dinas" && "foto_disetujui" in x), d);
}
{
  const r = await statistikInstansi(ctx);
  const s = ambil<{ instansi: string; jumlah_laporan: number }[]>(r);
  cek("statistik instansi: 2 instansi", r.status === 200 && s.length === 2, r);
}

if (!TULIS) {
  console.log("\n(lewati uji tulis; jalankan dengan --tulis)");
} else {
  console.log("\n== Tulis (data uji dihapus di akhir) ==");
  const dibuat = { laporan: [] as string[], balasan: [] as string[], foto: [] as string[], cp: [] as number[] };
  const { data: kepala } = await ctx.db.from("status_events").select("seq").order("seq", { ascending: false }).limit(1);
  const seqAwal: number = kepala?.[0]?.seq ?? 0;
  const { data: cpAwal } = await ctx.db.from("checkpoints").select("seq");
  const cpLama = new Set((cpAwal ?? []).map((c) => c.seq));
  const ctxTanpaAnchor: Ctx = { ...ctx, env: { ...ctx.env, GITHUB_ANCHOR_TOKEN: undefined } };
  const device = `uji-smoke-${Date.now()}-perangkat`;
  const titikA = (JSON.parse(readFileSync(new URL("../public/data/seed/projects.json", import.meta.url), "utf8")) as { id: string; titik: [number, number] }[]).find((p) => p.id === "proyek-a")!.titik;

  try {
    // Foto JPEG kecil berisi segmen APP1 (EXIF) palsu: server harus membuangnya
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46, 0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x47, 0x50, 0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9]);
    const r1 = await kirimLaporan(ctx, { titik: titikA, jenis: "alih_fungsi_sawah", deskripsi: "uji smoke test", device_id: device, foto: { bytes: jpeg, tipe: "image/jpeg", nama: "u.jpg" } });
    const b1 = ambil<{ kode_lacak: string; status: string }>(r1);
    cek("lapor 3 langkah → 201 + kode lacak", r1.status === 201 && /^IM-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(b1.kode_lacak), r1);
    cek("laporan dekat 2 laporan lain dari perangkat berbeda → Sinyal Anomali", b1.status === "sinyal_anomali", b1);
    const { data: row } = await ctx.db.from("reports").select("id, foto_path, device_hash, hasil_cek").eq("kode_lacak", b1.kode_lacak).single();
    if (row) dibuat.laporan.push(row.id);
    cek("device_hash tersimpan sebagai hash, bukan id mentah", !!row && row.device_hash !== device && row.device_hash.length === 64, row?.device_hash?.length);
    cek("hasil cek otomatis tersimpan (sawah lindung P-1)", row?.hasil_cek?.status === "indikasi_pelanggaran" && row.hasil_cek.pemeriksaan.some((p: { nilai: unknown }) => p.nilai === "P-1"), row?.hasil_cek);
    if (row?.foto_path) {
      dibuat.foto.push(row.foto_path);
      const terbuka = await fetch(ctx.db.storage.from("bukti").getPublicUrl(row.foto_path).data.publicUrl);
      cek("foto tidak bisa dibuka lewat URL publik (bucket privat)", !terbuka.ok, terbuka.status);
      const antrean = async (d?: string) => ambil<{ id: string; foto_url: string | null; foto_terkunci?: boolean; device_hash?: string }[]>(await daftarLaporan(ctx, "dinas", {}, d)).find((x) => x.id === row.id)!;
      const [milik, lain, tanpa] = await Promise.all([antrean(device), antrean(`${device}-lain`), antrean()]);
      cek("Dinas demo dari perangkat lain: foto terkunci", !lain.foto_url && lain.foto_terkunci === true && !tanpa.foto_url && tanpa.foto_terkunci === true, { lain, tanpa });
      cek("Dinas demo dari perangkat pengirim: tautan sementara, tanpa device_hash", !!milik.foto_url && !milik.foto_terkunci && !("device_hash" in milik), milik);
      const res = await fetch(milik.foto_url!);
      const bytes = new Uint8Array(await res.arrayBuffer());
      cek("file foto tersimpan (nama acak)", res.ok, res.status);
      cek("EXIF (APP1) sudah dibuang dari file tersimpan", !bytes.some((b, i) => b === 0xff && bytes[i + 1] === 0xe1), bytes.length);
    } else cek("foto tersimpan di bucket 'bukti'", false, row);
    const { data: tautan } = await ctx.db.from("reports").select("project_id").eq("kode_lacak", b1.kode_lacak).single();
    cek("laporan tertaut ke proyek terdekat dalam 250 m (proyek-a)", tautan?.project_id === "proyek-a", tautan);
    const lacak1 = ambil<{ foto_url: string | null }>(await lacakLaporan(ctx, b1.kode_lacak));
    cek("foto belum dimoderasi TIDAK tampil di data publik", lacak1.foto_url === null, lacak1);
    const png = await kirimLaporan(ctx, { titik: titikA, jenis: "lainnya", deskripsi: "", device_id: `${device}-png`, foto: { bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]), tipe: "image/png", nama: "u.png" } });
    cek("foto non-JPEG ditolak (400)", png.status === 400, png);

    const r2 = await kirimLaporan(ctx, { titik: [0, 0], jenis: "lainnya", deskripsi: "", device_id: device });
    cek("titik di luar Indramayu ditolak (400)", r2.status === 400, r2);
    const r3 = await kirimLaporan(ctx, { titik: titikA, jenis: "ngawur" as never, deskripsi: "", device_id: device });
    cek("jenis laporan tak valid ditolak (400)", r3.status === 400, r3);

    for (let i = 0; i < 2; i++) {
      const r = await kirimLaporan(ctx, { titik: titikA, jenis: "lainnya", deskripsi: `uji ${i}`, device_id: device });
      const { data } = await ctx.db.from("reports").select("id").eq("kode_lacak", ambil<{ kode_lacak: string }>(r).kode_lacak).maybeSingle();
      if (data) dibuat.laporan.push(data.id);
    }
    const r4 = await kirimLaporan(ctx, { titik: titikA, jenis: "lainnya", deskripsi: "ke-4", device_id: device });
    cek("laporan ke-4 hari ini dari perangkat sama → 429", r4.status === 429, r4);

    const id = row!.id;
    cek("moderasi foto oleh warga ditolak (403)", (await moderasiFoto(ctx, id, "warga", { setujui: true })).status === 403);
    cek("moderasi dari perangkat lain ditolak (403)", (await moderasiFoto(ctx, id, "dinas", { setujui: true }, null, `${device}-lain`)).status === 403);
    const mf = await moderasiFoto(ctx, id, "dinas", { setujui: true }, null, device);
    cek("Dinas menyetujui foto → 200", mf.status === 200 && ambil<{ foto_disetujui: boolean }>(mf).foto_disetujui === true, mf);
    const lacak2 = ambil<{ foto_url: string | null }>(await lacakLaporan(ctx, b1.kode_lacak));
    cek("foto yang disetujui tampil di data publik", !!lacak2.foto_url && (await fetch(lacak2.foto_url)).ok, lacak2);
    const lacakTeks = async () => ambil<{ deskripsi: string; deskripsi_menunggu?: boolean }>(await lacakLaporan(ctx, b1.kode_lacak));
    const t1 = await lacakTeks();
    cek("keterangan belum diperiksa TIDAK tampil di data publik", t1.deskripsi === "" && t1.deskripsi_menunggu === true, t1);
    cek("moderasi keterangan dari perangkat lain ditolak (403)", (await moderasiDeskripsi(ctx, id, "dinas", { setujui: true }, null, `${device}-lain`)).status === 403);
    cek("Dinas menyetujui keterangan → 200", (await moderasiDeskripsi(ctx, id, "dinas", { setujui: true }, null, device)).status === 200);
    cek("keterangan yang disetujui tampil publik", (await lacakTeks()).deskripsi === "uji smoke test", await lacakTeks());
    cek("memutuskan laporan yang belum diverifikasi → 409", (await verifikasiLaporan(ctx, id, "dinas", { keputusan: "selesai", catatan: "uji" })).status === 409);
    cek("klaim oleh warga ditolak (403)", (await mulaiVerifikasi(ctx, id, "warga")).status === 403);
    const k = await mulaiVerifikasi(ctx, id, "dinas");
    const kb = ambil<{ status: string; sla_deadline: string | null }>(k);
    cek("klaim oleh Dinas → verifikasi_dinas", k.status === 200 && kb.status === "verifikasi_dinas", k);
    const { data: sla } = await ctx.db.from("reports").select("sla_deadline").eq("id", id).single();
    cek("SLA 5 hari kerja terisi", !!sla?.sla_deadline && new Date(sla.sla_deadline).getTime() > Date.now(), sla);
    const balapan = await Promise.all([1, 2].map(() => mulaiVerifikasi(ctx, dibuat.laporan[1]!, "dinas")));
    const { data: evBalapan } = await ctx.db.from("status_events").select("seq").eq("entity_id", dibuat.laporan[1]!).eq("to_status", "verifikasi_dinas");
    cek("dua klaim bersamaan: satu 200, satu 409, satu entri log", balapan.map((r) => r.status).sort().join() === "200,409" && evBalapan?.length === 1, { balapan, evBalapan });
    cek("klaim ulang → 409", (await mulaiVerifikasi(ctx, id, "dinas")).status === 409);
    cek("verifikasi tanpa catatan → 400", (await verifikasiLaporan(ctx, id, "dinas", { keputusan: "selesai", catatan: " " })).status === 400);
    const v = await verifikasiLaporan(ctx, id, "dinas", { keputusan: "selesai", catatan: "uji smoke test" });
    cek("verifikasi Dinas → selesai", v.status === 200 && ambil<{ status: string }>(v).status === "selesai", v);
    cek("verifikasi laporan yang sudah final → 409", (await verifikasiLaporan(ctx, id, "dinas", { keputusan: "selesai", catatan: "lagi" })).status === 409);

    const h0 = await kirimHakJawab(ctx, "warga", { project_id: "proyek-c", peran: "pengembang", jenis_dokumen: "pbg_sah", ringkasan: "x" });
    cek("warga mengaku Pengembang ditolak (403)", h0.status === 403);
    const hw = await kirimHakJawab(ctx, "warga", {
      project_id: "proyek-c",
      peran: "pemilik_rumah",
      jenis_dokumen: "bukti_hunian",
      ringkasan: "uji smoke test: rumah sudah berdiri lama",
      dokumen: { bytes: new TextEncoder().encode("%PDF-1.4 uji"), tipe: "application/pdf", nama: "s.pdf" },
    });
    const hwb = ambil<{ id: string; peran: string; dokumen_url: string | null; dokumen_tertutup?: boolean }>(hw);
    cek("hak jawab pemilik rumah → 201, dokumennya tidak dibuka ke publik", hw.status === 201 && hwb.peran === "pemilik_rumah" && hwb.dokumen_url === null && hwb.dokumen_tertutup === true, hw);
    if (hwb.id) {
      dibuat.balasan.push(hwb.id);
      const { data: dw } = await ctx.db.from("right_of_reply").select("dokumen_path").eq("id", hwb.id).single();
      if (dw?.dokumen_path) dibuat.foto.push(`dokumen:${dw.dokumen_path}`);
    }
    const h1 = await kirimHakJawab(ctx, "pengembang", {
      project_id: "proyek-c",
      peran: "pengembang",
      jenis_dokumen: "revisi",
      ringkasan: "uji smoke test: revisi PBG diajukan",
      dokumen: { bytes: new TextEncoder().encode("%PDF-1.4 uji"), tipe: "application/pdf", nama: "u.pdf" },
    });
    const hb = ambil<{ id: string; dokumen_url: string | null }>(h1);
    const { data: dh } = await ctx.db.from("right_of_reply").select("dokumen_path").eq("id", hb.id).single();
    cek("hak jawab Pengembang → 201, dokumen tersimpan tetapi belum dibuka", h1.status === 201 && hb.dokumen_url === null && !!dh?.dokumen_path, h1);
    await ctx.db.from("right_of_reply").update({ dokumen_disetujui: true }).eq("id", hb.id);
    const dc = ambil<{ hak_jawab: { id: string; dokumen_url: string | null }[] }>(await detailProyek(ctx, "proyek-c")).hak_jawab.find((x) => x.id === hb.id);
    cek("dokumen yang sudah diperiksa tim bisa dibuka", !!dc?.dokumen_url && (await fetch(dc.dokumen_url)).ok, dc);
    if (hb.id) dibuat.balasan.push(hb.id);
    if (dh?.dokumen_path) dibuat.foto.push(`dokumen:${dh.dokumen_path}`);

    cek("keputusan kasus oleh warga ditolak (403)", (await keputusanProyek(ctx, "proyek-c", "warga", { keputusan: "selesai", catatan: "x" })).status === 403);
    const kp = await keputusanProyek(ctx, "proyek-c", "dinas", { keputusan: "selesai", catatan: "uji smoke test: kasus ditutup" });
    cek("Dinas menutup kasus proyek C → selesai", kp.status === 200 && ambil<{ status_kasus: string }>(kp).status_kasus === "selesai", kp);
    cek("kasus yang sudah ditutup → 409", (await keputusanProyek(ctx, "proyek-c", "dinas", { keputusan: "selesai", catatan: "lagi" })).status === 409);
    cek("menutup kasus yang belum diverifikasi (proyek-d terpantau) → 409", (await keputusanProyek(ctx, "proyek-d", "dinas", { keputusan: "selesai", catatan: "x" })).status === 409);

    const { data: e } = await ctx.db.from("status_events").select("seq").gt("seq", seqAwal);
    cek("setiap perubahan status menambah event ke rantai", (e?.length ?? 0) >= 8, e?.length);

    const salah = await buatCheckpoint(ctxTanpaAnchor, "Bearer salah", { paksa: true });
    cek("checkpoint dengan token salah → 401", salah.status === 401);
    const cp = await buatCheckpoint(ctxTanpaAnchor, `Bearer ${ctx.env.CRON_SECRET}`, { paksa: true });
    const cpb = ambil<{ seq: number; signature: string }>(cp);
    cek("checkpoint ditandatangani (201)", cp.status === 201 && cpb.signature?.length === 128, cp);
    if (cpb.seq) dibuat.cp.push(cpb.seq);

    const [log, cps] = await Promise.all([logAudit(ctx, {}), daftarCheckpoint(ctx, pubkey)]);
    const hasil = await verifikasiRantai(ambil<{ events: Parameters<typeof verifikasiRantai>[0] }>(log).events, ambil<{ checkpoints: Parameters<typeof verifikasiRantai>[1] }>(cps).checkpoints, pubkey);
    cek("rantai + tanda tangan checkpoint valid setelah semua perubahan", hasil.ok === true, hasil);
  } finally {
    console.log("\n== Bersihkan data uji ==");
    // checkpoint baru → event baru → entitas uji → file
    const cpBaru = await ctx.db.from("checkpoints").select("seq");
    for (const c of cpBaru.data ?? []) if (!cpLama.has(c.seq)) await ctx.db.from("checkpoints").delete().eq("seq", c.seq);
    await ctx.db.from("status_events").delete().gt("seq", seqAwal);
    await ctx.db.from("projects").update({ status_kasus: "klarifikasi" }).eq("id", "proyek-c"); // kembalikan status seed
    if (dibuat.balasan.length) await ctx.db.from("right_of_reply").delete().in("id", dibuat.balasan);
    if (dibuat.laporan.length) await ctx.db.from("reports").delete().in("id", dibuat.laporan);
    const bukti = dibuat.foto.filter((p) => !p.startsWith("dokumen:"));
    const dok = dibuat.foto.filter((p) => p.startsWith("dokumen:")).map((p) => p.slice(8));
    if (bukti.length) await ctx.db.storage.from("bukti").remove(bukti);
    if (dok.length) await ctx.db.storage.from("dokumen").remove(dok);
    const { data: sisa } = await ctx.db.from("status_events").select("seq");
    const { count: nLap } = await ctx.db.from("reports").select("id", { count: "exact", head: true });
    const { count: nHak } = await ctx.db.from("right_of_reply").select("id", { count: "exact", head: true });
    const { data: cpSisa } = await ctx.db.from("checkpoints").select("seq");
    cek("database kembali ke kondisi seed (22 event, 4 laporan, 2 hak jawab)", sisa?.length === 22 && nLap === 4 && nHak === 2 && (cpSisa?.length ?? 0) === cpLama.size, { event: sisa?.length, laporan: nLap, hak: nHak });
  }
}

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
