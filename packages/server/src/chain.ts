// Tambah event ke rantai hash. seq adalah primary key, jadi dua penulis bersamaan
// tidak bisa membuat cabang: yang kalah mengulang dengan kepala rantai terbaru.
// Event dan perubahan status ditulis dalam satu transaksi lewat fungsi SQL terapkan_event,
// sehingga status tidak pernah berubah tanpa tercatat di log.
import { buatEvent, type StatusEvent } from "@indramaju/engine";
import { kodeGalat, KonflikStatus, type Ctx } from "./core";

type IsiEvent = Pick<StatusEvent, "entity_type" | "entity_id" | "from_status" | "to_status" | "payload">;

/** Kolom entitas yang boleh diubah bersama event (lihat terapkan_event di migrasi). */
export type PatchStatus = Partial<{
  status: string;
  status_kasus: string;
  sla_deadline: string | null;
  responded_at: string | null;
  foto_path: string | null;
  foto_disetujui: boolean;
  deskripsi: string;
  deskripsi_disetujui: boolean;
}>;

export async function kepalaRantai(ctx: Ctx): Promise<Pick<StatusEvent, "seq" | "hash"> | null> {
  const { data, error } = await ctx.db.from("status_events").select("seq, hash").order("seq", { ascending: false }).limit(1);
  if (error) throw error;
  return data?.[0] ?? null;
}

/** Lempar KonflikStatus bila status entitas di database bukan lagi from_status */
export async function tambahEvent(ctx: Ctx, isi: IsiEvent, patch: PatchStatus = {}): Promise<StatusEvent> {
  for (let coba = 0; coba < 5; coba++) {
    const kepala = await kepalaRantai(ctx);
    const ev = await buatEvent(kepala, { ...isi, ts: (ctx.sekarang?.() ?? new Date()).toISOString() });
    const { error } = await ctx.db.rpc("terapkan_event", { p_event: ev, p_patch: patch });
    if (!error) return ev;
    if (kodeGalat(error) === "PT409") throw new KonflikStatus(); // status asal sudah diubah petugas lain
    if (error.code !== "23505") throw error; // selain bentrok seq/hash, lempar
  }
  throw new Error("rantai sibuk, gagal menambah event");
}
