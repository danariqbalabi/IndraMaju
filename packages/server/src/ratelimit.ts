// Rate limit tulis per IP. Peran demo (x-demo-role) bisa dipakai siapa saja, jadi endpoint
// tulis dibatasi supaya data demo tidak dibanjiri sebelum penilaian. IP disimpan sebagai hash bergaram.
import { hashPerangkat } from "./media";
import { gagal, type Ctx, type Hasil } from "./core";

export const BATAS_TULIS = {
  lapor: { maks: 10, menit: 24 * 60 },
  dinas: { maks: 60, menit: 60 },
  hak_jawab: { maks: 20, menit: 60 },
} as const;

export type AksiTulis = keyof typeof BATAS_TULIS;

/** null = boleh lanjut; Hasil 429 = ditolak. Tanpa IP (mis. pemanggilan internal) tidak dibatasi. */
export async function cekBatasIP(ctx: Ctx, ip: string | null | undefined, aksi: AksiTulis): Promise<Hasil<never> | null> {
  if (!ip) return null;
  const { maks, menit } = BATAS_TULIS[aksi];
  const kunci = await hashPerangkat(`ip:${ip}`, ctx.env.DEVICE_SALT);
  const sejak = new Date((ctx.sekarang?.() ?? new Date()).getTime() - menit * 60_000).toISOString();
  const { count, error } = await ctx.db.from("rate_hits").select("id", { count: "exact", head: true }).eq("kunci", kunci).eq("aksi", aksi).gte("created_at", sejak);
  if (error) throw error;
  if ((count ?? 0) >= maks) return gagal(429, "terlalu_sering", "Terlalu banyak permintaan dari jaringan ini. Coba lagi nanti.");
  const { error: e2 } = await ctx.db.from("rate_hits").insert({ kunci, aksi });
  if (e2) throw e2;
  return null;
}
