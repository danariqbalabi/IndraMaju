// Log audit berantai (M6). Dipakai server (membuat event, menandatangani checkpoint)
// dan browser (verifikasi integritas). Web Crypto + @noble/ed25519, tanpa dependensi server.
import * as ed from "@noble/ed25519";
import type { Checkpoint, IntegrityResult, StatusEvent } from "../types";

export const GENESIS_HASH = "0".repeat(64);

/**
 * Kunci publik checkpoint yang dipublikasikan di README dan riwayat git.
 * Browser memverifikasi dengan kunci ini, bukan kunci yang dikirim server,
 * supaya server yang dibobol tidak bisa mengganti kunci diam-diam.
 */
export const PUBKEY_CHECKPOINT = "ca1d8254b6e887dabf845a751192511efc9da162c8df4195c23a00f32c5e5191";

/** Kanonikalisasi JSON (RFC 8785 / JCS) untuk nilai JSON biasa */
export function jcs(value: unknown): string {
  if (value === null || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("JCS: angka tidak valid");
    return JSON.stringify(value);
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => (v === undefined ? "null" : jcs(v))).join(",")}]`;
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj)
      .filter((k) => obj[k] !== undefined)
      .sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${jcs(obj[k])}`).join(",")}}`;
  }
  throw new Error(`JCS: tipe ${typeof value} tidak didukung`);
}

const enc = new TextEncoder();
const hex = (b: Uint8Array) => ed.etc.bytesToHex(b);

export async function sha256Hex(s: string): Promise<string> {
  const buf = await globalThis.crypto.subtle.digest("SHA-256", enc.encode(s));
  return hex(new Uint8Array(buf));
}

type EventIsi = Omit<StatusEvent, "prev_hash" | "hash">;

/**
 * Isi yang di-hash: seluruh field event kecuali hash, supaya mengubah status atau entitas ikut terdeteksi.
 * h_i = SHA256(h_{i-1} || JCS(isi_i) || ts_i)
 */
export function isiHash(e: EventIsi) {
  return {
    seq: e.seq,
    entity_type: e.entity_type,
    entity_id: e.entity_id,
    from_status: e.from_status,
    to_status: e.to_status,
    payload: e.payload,
  };
}

export async function hitungHash(prev_hash: string, e: EventIsi): Promise<string> {
  return sha256Hex(prev_hash + jcs(isiHash(e)) + e.ts);
}

/** Buat event berikutnya di rantai (server) */
export async function buatEvent(
  sebelumnya: Pick<StatusEvent, "seq" | "hash"> | null,
  isi: Omit<EventIsi, "seq" | "ts"> & { ts?: string },
): Promise<StatusEvent> {
  const e: EventIsi = {
    ...isi,
    seq: (sebelumnya?.seq ?? 0) + 1,
    ts: isi.ts ?? new Date().toISOString(),
  };
  const prev_hash = sebelumnya?.hash ?? GENESIS_HASH;
  return { ...e, prev_hash, hash: await hitungHash(prev_hash, e) };
}

export function pesanCheckpoint(c: Pick<Checkpoint, "seq" | "head_hash" | "ts">): Uint8Array {
  return enc.encode(jcs({ seq: c.seq, head_hash: c.head_hash, ts: c.ts }));
}

export async function tandatanganiCheckpoint(
  c: Pick<Checkpoint, "seq" | "head_hash" | "ts">,
  privHex: string,
): Promise<string> {
  return hex(await ed.signAsync(pesanCheckpoint(c), ed.etc.hexToBytes(privHex)));
}

export async function kunciPublik(privHex: string): Promise<string> {
  return hex(await ed.getPublicKeyAsync(ed.etc.hexToBytes(privHex)));
}

export function buatKunciBaru(): string {
  return hex(ed.utils.randomSecretKey());
}

/**
 * Verifikasi rantai di browser: hitung ulang semua hash, cek sambungan prev_hash,
 * cocokkan head hash tiap checkpoint, dan cek tanda tangannya.
 * Entri setelah checkpoint terakhir dihitung tetapi belum terlindungi anchor.
 */
export async function verifikasiRantai(
  events: StatusEvent[],
  checkpoints: Checkpoint[],
  pubkeyHex: string,
): Promise<IntegrityResult> {
  const urut = [...events].sort((a, b) => a.seq - b.seq);
  let prev = GENESIS_HASH;
  for (let i = 0; i < urut.length; i++) {
    const e = urut[i]!;
    if (e.seq !== i + 1 || e.prev_hash !== prev) return { ok: false, seq_rusak: e.seq, alasan: "prev_hash_putus" };
    if ((await hitungHash(prev, e)) !== e.hash) return { ok: false, seq_rusak: e.seq, alasan: "hash_tidak_cocok" };
    prev = e.hash;
  }

  const pub = ed.etc.hexToBytes(pubkeyHex);
  let terakhir = 0;
  for (const c of [...checkpoints].sort((a, b) => a.seq - b.seq)) {
    const target = urut[c.seq - 1];
    if (!target || target.hash !== c.head_hash) return { ok: false, seq_rusak: c.seq, alasan: "head_tidak_cocok" };
    let sah = false;
    try {
      sah = await ed.verifyAsync(ed.etc.hexToBytes(c.signature), pesanCheckpoint(c), pub);
    } catch {
      sah = false;
    }
    if (!sah) return { ok: false, seq_rusak: c.seq, alasan: "tanda_tangan_invalid" };
    terakhir = c.seq;
  }
  return { ok: true, diverifikasi_sampai_seq: terakhir, entri_belum_ter_anchor: urut.length - terakhir };
}
