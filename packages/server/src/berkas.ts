// Berkas unggahan ada di bucket privat. Database hanya menyimpan path; API memberi tautan
// bertanda tangan yang kedaluwarsa, dan hanya untuk berkas yang memang boleh dilihat pemintanya.
import type { Report, RightOfReply } from "@indramaju/engine";
import type { Ctx } from "./core";

export const UMUR_TAUTAN_DETIK = 60 * 60;

/** path → tautan sementara. Path yang gagal ditandatangani dilewati supaya datanya tetap tampil tanpa berkas. */
export async function tautanBerkas(ctx: Ctx, bucket: "bukti" | "dokumen", paths: string[]): Promise<Map<string, string>> {
  const unik = [...new Set(paths)];
  if (unik.length === 0) return new Map();
  const { data, error } = await ctx.db.storage.from(bucket).createSignedUrls(unik, UMUR_TAUTAN_DETIK);
  if (error) {
    console.error(error);
    return new Map();
  }
  return new Map(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

/** Baris reports_public (foto dan deskripsi hanya terisi bila sudah disetujui) atau reports (lengkap, antrean Dinas) */
export type BarisLaporan = Omit<Report, "foto_url" | "foto_terkunci"> & { foto_path: string | null; device_hash?: string; deskripsi_disetujui?: boolean };

/**
 * Ubah baris database jadi bentuk API. Di demo siapa pun bisa memilih peran Dinas, jadi foto dan keterangan
 * yang belum disetujui hanya dibuka untuk perangkat pengirimnya; di perangkat lain ditandai terkunci atau menunggu.
 */
export async function bentukLaporan(ctx: Ctx, baris: BarisLaporan[], hashPeminta: string | null = null): Promise<Report[]> {
  const pengirim = (r: BarisLaporan) => !!hashPeminta && r.device_hash === hashPeminta;
  const boleh = (r: BarisLaporan) => !!r.foto_path && (r.foto_disetujui !== false || pengirim(r));
  const tautan = await tautanBerkas(ctx, "bukti", baris.filter(boleh).map((r) => r.foto_path!));
  return baris.map((r) => {
    const { foto_path, device_hash: _rahasia, deskripsi_disetujui, deskripsi_menunggu, ...publik } = r;
    const menunggu = deskripsi_menunggu || (deskripsi_disetujui === false && !!r.deskripsi);
    return {
      ...publik,
      ...(menunggu ? { deskripsi: pengirim(r) ? r.deskripsi : "", deskripsi_menunggu: true } : {}),
      foto_url: foto_path && boleh(r) ? (tautan.get(foto_path) ?? null) : null,
      ...(foto_path && !boleh(r) ? { foto_terkunci: true } : {}),
    };
  });
}

export type BarisHakJawab = Omit<RightOfReply, "dokumen_url"> & { dokumen_path: string | null; dokumen_disetujui?: boolean };

export async function bentukHakJawab(ctx: Ctx, baris: BarisHakJawab[]): Promise<RightOfReply[]> {
  // Peran demo tanpa login, jadi dokumen baru dibuka setelah diperiksa tim (dokumen_disetujui).
  // Dokumen pemilik rumah tidak pernah dibuka karena bisa memuat data pribadi (sertifikat, KTP).
  const terbuka = (h: BarisHakJawab) => !!h.dokumen_path && h.dokumen_disetujui === true && h.peran !== "pemilik_rumah";
  const tautan = await tautanBerkas(ctx, "dokumen", baris.filter(terbuka).map((h) => h.dokumen_path!));
  return baris.map((b) => {
    const { dokumen_path, dokumen_disetujui: _internal, ...h } = b;
    return {
      ...h,
      dokumen_url: dokumen_path && terbuka(b) ? (tautan.get(dokumen_path) ?? null) : null,
      ...(dokumen_path && !terbuka(b) ? { dokumen_tertutup: true } : {}),
    };
  });
}
