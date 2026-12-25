// Inti server: env, klien Supabase, bentuk respons.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ApiError } from "@indramaju/engine";

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ED25519_PRIVATE_KEY?: string;
  DEVICE_SALT?: string;
  CRON_SECRET?: string;
  GITHUB_ANCHOR_TOKEN?: string;
  /** "owner/repo", default danariqbalabi/IndraMaju */
  GITHUB_ANCHOR_REPO?: string;
  /** default "audit-anchors", dibuat otomatis dari branch default bila belum ada */
  GITHUB_ANCHOR_BRANCH?: string;
}

export function bacaEnv(src: Record<string, string | undefined> = process.env): Env {
  const wajib = (k: string) => {
    const v = src[k];
    if (!v) throw new Error(`env ${k} belum diisi`);
    return v;
  };
  return {
    SUPABASE_URL: wajib("SUPABASE_URL"),
    SUPABASE_SERVICE_ROLE_KEY: wajib("SUPABASE_SERVICE_ROLE_KEY"),
    ED25519_PRIVATE_KEY: src.ED25519_PRIVATE_KEY,
    DEVICE_SALT: src.DEVICE_SALT,
    CRON_SECRET: src.CRON_SECRET,
    GITHUB_ANCHOR_TOKEN: src.GITHUB_ANCHOR_TOKEN,
    GITHUB_ANCHOR_REPO: src.GITHUB_ANCHOR_REPO ?? "danariqbalabi/IndraMaju",
    GITHUB_ANCHOR_BRANCH: src.GITHUB_ANCHOR_BRANCH || undefined,
  };
}

export interface Ctx {
  db: SupabaseClient;
  env: Env;
  sekarang?: () => Date;
}

let _ctx: Ctx | null = null;
/** Konteks default dari process.env, dibuat sekali per instance serverless */
export function ctxDefault(): Ctx {
  if (!_ctx) {
    const env = bacaEnv();
    _ctx = { env, db: createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }) };
  }
  return _ctx;
}

export type Hasil<T> = { status: number; body: T | ApiError; headers?: Record<string, string> };

export const ok = <T>(body: T, status = 200, headers?: Record<string, string>): Hasil<T> => ({ status, body, headers });
export const gagal = (status: number, error: string, pesan: string): Hasil<never> => ({ status, body: { error, pesan } });

export class GagalValidasi extends Error {}
/** Status entitas berubah di antara baca dan tulis → 409 */
export class KonflikStatus extends Error {}

export function pastikan(kondisi: unknown, pesan: string): asserts kondisi {
  if (!kondisi) throw new GagalValidasi(pesan);
}

/** Kode galat Postgres yang diteruskan Supabase, mis. "23505" */
export const kodeGalat = (e: unknown) => (e as { code?: string } | null)?.code;

/** Bungkus handler: validasi → 400, error lain → 500 tanpa bocor detail */
export async function jalankan<T>(fn: () => Promise<Hasil<T>>): Promise<Hasil<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof GagalValidasi) return gagal(400, "input_tidak_valid", e.message);
    if (e instanceof KonflikStatus) return gagal(409, "status_berubah", "Status baru saja diubah petugas lain. Muat ulang lalu periksa lagi.");
    // Postgres menolak karakter NUL di teks (22021) dan jsonb (22P05): salah pengirim, bukan server
    if (["22021", "22P05"].includes(kodeGalat(e) ?? "")) return gagal(400, "input_tidak_valid", "Teks memuat karakter yang tidak didukung.");
    console.error(e);
    return gagal(500, "kesalahan_server", "Terjadi kesalahan di server. Coba lagi sebentar.");
  }
}

export const sekarang = (ctx: Ctx) => (ctx.sekarang ? ctx.sekarang() : new Date());
