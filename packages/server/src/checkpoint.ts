// Checkpoint: tandatangani kepala rantai dengan Ed25519, lalu commit ke folder audit-anchors/
// di repo GitHub publik supaya riwayat git menjadi saksi di luar database.
import { kunciPublik, tandatanganiCheckpoint, type Checkpoint } from "@semaruang/engine";
import { kepalaRantai } from "./chain";
import { gagal, jalankan, ok, sekarang, type Ctx, type Hasil } from "./core";

export const INTERVAL_ENTRI = 20;
export const INTERVAL_JAM = 24;

export async function pubkeyDariEnv(ctx: Ctx): Promise<string> {
  if (!ctx.env.ED25519_PRIVATE_KEY) throw new Error("ED25519_PRIVATE_KEY belum diisi");
  return kunciPublik(ctx.env.ED25519_PRIVATE_KEY);
}

type FetchFn = typeof fetch;

/** Commit checkpoint sebagai file JSON lewat GitHub Contents API. Mengembalikan URL commit. */
export async function anchorKeGitHub(ctx: Ctx, cp: Omit<Checkpoint, "anchor_commit_url">, fetchFn: FetchFn = fetch): Promise<string | null> {
  const { GITHUB_ANCHOR_TOKEN: token, GITHUB_ANCHOR_REPO: repo, GITHUB_ANCHOR_BRANCH: branch } = ctx.env;
  if (!token || !repo) return null;
  const path = `audit-anchors/${String(cp.seq).padStart(6, "0")}.json`;
  const isi = JSON.stringify({ ...cp, pubkey: await pubkeyDariEnv(ctx), catatan: "Checkpoint log audit SEMARuANG. Verifikasi di halaman /integritas." }, null, 2) + "\n";
  const res = await fetchFn(`https://api.github.com/repos/${repo}/contents/${path}`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "semaruang-anchor" },
    body: JSON.stringify({
      message: `chore: anchor checkpoint log audit seq ${cp.seq}`,
      content: Buffer.from(isi).toString("base64"),
      branch,
    }),
  });
  if (!res.ok) throw new Error(`anchor GitHub gagal: ${res.status}`);
  const body = (await res.json()) as { commit?: { html_url?: string } };
  return body.commit?.html_url ?? null;
}

/**
 * Buat checkpoint bila ada ≥ 20 entri baru atau ≥ 24 jam sejak checkpoint terakhir (atau `paksa`).
 * Dipanggil cron Vercel dan tombol demo.
 */
export function buatCheckpoint(ctx: Ctx, auth: string | null, opsi: { paksa?: boolean } = {}, fetchFn: FetchFn = fetch) {
  return jalankan(async (): Promise<Hasil<Checkpoint | { dilewati: true; alasan: string }>> => {
    if (!ctx.env.CRON_SECRET || auth !== `Bearer ${ctx.env.CRON_SECRET}`) return gagal(401, "tidak_berwenang", "Token cron tidak valid.");
    if (!ctx.env.ED25519_PRIVATE_KEY) return gagal(500, "kunci_belum_ada", "Kunci penanda tangan belum dikonfigurasi.");

    const kepala = await kepalaRantai(ctx);
    if (!kepala) return ok({ dilewati: true, alasan: "rantai kosong" });
    const { data: akhir, error } = await ctx.db.from("checkpoints").select("seq, ts").order("seq", { ascending: false }).limit(1);
    if (error) throw error;
    const terakhir = akhir?.[0];
    const now = sekarang(ctx);
    const entriBaru = kepala.seq - (terakhir?.seq ?? 0);
    const jam = terakhir ? (now.getTime() - new Date(terakhir.ts).getTime()) / 3600000 : Infinity;
    if (entriBaru === 0) return ok({ dilewati: true, alasan: "tidak ada entri baru" });
    if (!opsi.paksa && entriBaru < INTERVAL_ENTRI && jam < INTERVAL_JAM) {
      return ok({ dilewati: true, alasan: `baru ${entriBaru} entri dan ${jam.toFixed(1)} jam` });
    }

    const dasar = { seq: kepala.seq, head_hash: kepala.hash, ts: now.toISOString() };
    const signature = await tandatanganiCheckpoint(dasar, ctx.env.ED25519_PRIVATE_KEY);
    const cp: Checkpoint = { ...dasar, signature, anchor_commit_url: null };
    const { error: eIns } = await ctx.db.from("checkpoints").insert(cp);
    if (eIns) throw eIns;
    try {
      cp.anchor_commit_url = await anchorKeGitHub(ctx, cp, fetchFn);
      if (cp.anchor_commit_url) await ctx.db.from("checkpoints").update({ anchor_commit_url: cp.anchor_commit_url }).eq("seq", cp.seq);
    } catch (e) {
      console.error(e); // checkpoint tetap sah di DB; anchor bisa diulang
    }
    return ok(cp, 201);
  });
}
