// Checkpoint: tandatangani kepala rantai dengan Ed25519, lalu commit ke folder audit-anchors/
// di repo GitHub publik supaya riwayat git menjadi saksi di luar database.
import { kunciPublik, tandatanganiCheckpoint, type Checkpoint } from "@indramaju/engine";
import { kepalaRantai } from "./chain";
import { gagal, jalankan, ok, sekarang, type Ctx, type Hasil } from "./core";

export const INTERVAL_ENTRI = 20;
export const INTERVAL_JAM = 24;
export const BRANCH_ANCHOR = "audit-anchors";
/** Batas anchor per panggilan, supaya fungsi serverless tidak kehabisan waktu */
const MAKS_ANCHOR_SEKALI = 10;

export async function pubkeyDariEnv(ctx: Ctx): Promise<string> {
  if (!ctx.env.ED25519_PRIVATE_KEY) throw new Error("ED25519_PRIVATE_KEY belum diisi");
  return kunciPublik(ctx.env.ED25519_PRIVATE_KEY);
}

type FetchFn = typeof fetch;

/** Pemanggil GitHub REST API untuk repo anchor. null bila token atau repo belum diisi. */
function apiGitHub(ctx: Ctx, fetchFn: FetchFn) {
  const { GITHUB_ANCHOR_TOKEN: token, GITHUB_ANCHOR_REPO: repo } = ctx.env;
  if (!token || !repo) return null;
  return (path: string, init: { method?: string; body?: unknown } = {}) =>
    fetchFn(`https://api.github.com/repos/${repo}${path}`, {
      method: init.method ?? "GET",
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "indramaju-anchor" },
      cache: "no-store",
      ...(init.body ? { body: JSON.stringify(init.body) } : {}),
    });
}
type Api = NonNullable<ReturnType<typeof apiGitHub>>;

async function bacaJson<T>(res: Response, langkah: string): Promise<T> {
  if (!res.ok) throw new Error(`anchor GitHub gagal (${langkah}): ${res.status}`);
  return (await res.json()) as T;
}

/** Buat branch anchor dari branch default. Branch terpisah supaya titik simpan tidak memicu deploy ulang produksi. */
async function buatBranch(api: Api, branch: string): Promise<void> {
  const { default_branch } = await bacaJson<{ default_branch: string }>(await api(""), "baca repo");
  const ref = await bacaJson<{ object: { sha: string } }>(await api(`/git/ref/heads/${default_branch}`), "baca branch default");
  const res = await api("/git/refs", { method: "POST", body: { ref: `refs/heads/${branch}`, sha: ref.object.sha } });
  if (!res.ok && res.status !== 422) throw new Error(`anchor GitHub gagal (buat branch): ${res.status}`); // 422 = sudah dibuat proses lain
}

/** Berkas sudah ada: percobaan sebelumnya berhasil tetapi URL-nya belum tersimpan. Isi berbeda = jangan ditimpa. */
async function anchorLama(api: Api, path: string, branch: string, cp: Omit<Checkpoint, "anchor_commit_url">): Promise<string | null> {
  const ref = encodeURIComponent(branch);
  const berkas = await bacaJson<{ content: string }>(await api(`/contents/${path}?ref=${ref}`), "baca anchor lama");
  const lama = JSON.parse(Buffer.from(berkas.content, "base64").toString("utf8")) as Partial<Checkpoint>;
  if (lama.seq !== cp.seq || lama.head_hash !== cp.head_hash || lama.signature !== cp.signature) {
    throw new Error(`anchor seq ${cp.seq} di GitHub berbeda dengan database`);
  }
  const commits = await bacaJson<{ html_url: string }[]>(await api(`/commits?path=${path}&sha=${ref}&per_page=1`), "baca commit anchor");
  return commits[0]?.html_url ?? null;
}

/** Commit checkpoint sebagai file JSON lewat GitHub Contents API. Mengembalikan URL commit. Aman diulang. */
export async function anchorKeGitHub(ctx: Ctx, cp: Omit<Checkpoint, "anchor_commit_url">, fetchFn: FetchFn = fetch): Promise<string | null> {
  const api = apiGitHub(ctx, fetchFn);
  if (!api) return null;
  const branch = ctx.env.GITHUB_ANCHOR_BRANCH ?? BRANCH_ANCHOR;
  // Potongan tanda tangan membuat nama unik per titik simpan: setelah data demo di-reset, seq yang sama
  // terbit sebagai berkas baru dan berkas lama tetap ada sebagai jejak. Ulangan titik yang sama jatuh ke berkas yang sama.
  const path = `audit-anchors/${String(cp.seq).padStart(6, "0")}-${cp.signature.slice(0, 8)}.json`;
  const { seq, head_hash, ts, signature } = cp;
  const isi = JSON.stringify({ seq, head_hash, ts, signature, pubkey: await pubkeyDariEnv(ctx), catatan: "Checkpoint log audit IndraMaju. Verifikasi di halaman /integritas." }, null, 2) + "\n";
  const tulis = () =>
    api(`/contents/${path}`, {
      method: "PUT",
      body: { message: `chore: anchor checkpoint log audit seq ${seq}`, content: Buffer.from(isi).toString("base64"), branch },
    });
  let res = await tulis();
  if (res.status === 404) {
    await buatBranch(api, branch);
    res = await tulis();
  }
  if (res.status === 422) return anchorLama(api, path, branch, cp);
  const body = await bacaJson<{ commit?: { html_url?: string } }>(res, "tulis berkas");
  return body.commit?.html_url ?? null;
}

/** Terbitkan checkpoint yang belum punya bukti di GitHub, dari yang tertua. Mengembalikan seq → URL yang berhasil. */
async function terbitkanTertunda(ctx: Ctx, fetchFn: FetchFn): Promise<Map<number, string>> {
  const hasil = new Map<number, string>();
  if (!apiGitHub(ctx, fetchFn)) return hasil;
  const { data, error } = await ctx.db.from("checkpoints").select("seq, head_hash, ts, signature").is("anchor_commit_url", null).order("seq").limit(MAKS_ANCHOR_SEKALI);
  if (error) throw error;
  try {
    for (const cp of (data ?? []) as Omit<Checkpoint, "anchor_commit_url">[]) {
      const url = await anchorKeGitHub(ctx, cp, fetchFn);
      if (!url) break;
      const { error: e } = await ctx.db.from("checkpoints").update({ anchor_commit_url: url }).eq("seq", cp.seq);
      if (e) throw e;
      hasil.set(cp.seq, url);
    }
  } catch (e) {
    console.error(e); // checkpoint tetap sah di database; dicoba lagi pada panggilan berikutnya
  }
  return hasil;
}

/**
 * Buat checkpoint bila ada ≥ 20 entri baru atau ≥ 24 jam sejak checkpoint terakhir (atau `paksa`).
 * Setiap panggilan juga menerbitkan checkpoint lama yang gagal di-anchor. Dipanggil cron Vercel.
 */
export function buatCheckpoint(ctx: Ctx, auth: string | null, opsi: { paksa?: boolean } = {}, fetchFn: FetchFn = fetch) {
  return jalankan(async (): Promise<Hasil<Checkpoint | { dilewati: true; alasan: string; anchor_diterbitkan: number }>> => {
    if (!ctx.env.CRON_SECRET || auth !== `Bearer ${ctx.env.CRON_SECRET}`) return gagal(401, "tidak_berwenang", "Token cron tidak valid.");
    if (!ctx.env.ED25519_PRIVATE_KEY) return gagal(500, "kunci_belum_ada", "Kunci penanda tangan belum dikonfigurasi.");

    const kepala = await kepalaRantai(ctx);
    if (!kepala) return ok({ dilewati: true, alasan: "rantai kosong", anchor_diterbitkan: 0 });
    const { data: akhir, error } = await ctx.db.from("checkpoints").select("seq, ts").order("seq", { ascending: false }).limit(1);
    if (error) throw error;
    const terakhir = akhir?.[0];
    const now = sekarang(ctx);
    const entriBaru = kepala.seq - (terakhir?.seq ?? 0);
    const jam = terakhir ? (now.getTime() - new Date(terakhir.ts).getTime()) / 3600000 : Infinity;
    const lewati = async (alasan: string) => ok({ dilewati: true as const, alasan, anchor_diterbitkan: (await terbitkanTertunda(ctx, fetchFn)).size });
    if (entriBaru === 0) return lewati("tidak ada entri baru");
    if (!opsi.paksa && entriBaru < INTERVAL_ENTRI && jam < INTERVAL_JAM) {
      return lewati(`baru ${entriBaru} entri dan ${jam.toFixed(1)} jam`);
    }

    const dasar = { seq: kepala.seq, head_hash: kepala.hash, ts: now.toISOString() };
    const signature = await tandatanganiCheckpoint(dasar, ctx.env.ED25519_PRIVATE_KEY);
    const cp: Checkpoint = { ...dasar, signature, anchor_commit_url: null };
    const { error: eIns } = await ctx.db.from("checkpoints").insert(cp);
    if (eIns) throw eIns;
    cp.anchor_commit_url = (await terbitkanTertunda(ctx, fetchFn)).get(cp.seq) ?? null;
    return ok(cp, 201);
  });
}
