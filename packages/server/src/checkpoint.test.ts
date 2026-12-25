import { buatKunciBaru, tandatanganiCheckpoint } from "@indramaju/engine";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { anchorKeGitHub, buatCheckpoint } from "./checkpoint";
import type { Ctx } from "./core";
import { logAudit } from "./handlers";

const kunci = buatKunciBaru();
const env = { ED25519_PRIVATE_KEY: kunci, CRON_SECRET: "c", GITHUB_ANCHOR_TOKEN: "t", GITHUB_ANCHOR_REPO: "o/r" };
const dasar = { seq: 22, head_hash: "ab".repeat(32), ts: "2026-12-25T00:00:00.000Z" };
const cp = { ...dasar, signature: await tandatanganiCheckpoint(dasar, kunci) };
const nama = (c: { signature: string }) => `audit-anchors/000022-${c.signature.slice(0, 8)}.json`;

/** GitHub tiruan: menyimpan branch dan berkas seperti Contents API */
function githubTiruan(awal: { branch?: string[]; mati?: boolean } = {}) {
  const g = { branch: new Set(awal.branch ?? ["main"]), berkas: new Map<string, string>(), mati: awal.mati ?? false, panggilan: [] as string[] };
  const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status });
  const fetchFn = (async (url: string, init: { method?: string; body?: string }) => {
    const u = new URL(url);
    const p = u.pathname.replace("/repos/o/r", "");
    g.panggilan.push(`${init.method} ${p}`);
    if (g.mati) return json(503, {});
    if (p === "") return json(200, { default_branch: "main" });
    if (p.startsWith("/git/ref/")) return json(200, { object: { sha: "s" } });
    if (p === "/git/refs") return g.branch.add(JSON.parse(init.body!).ref.replace("refs/heads/", "")), json(201, {});
    if (p === "/commits") return json(200, [{ html_url: `https://github.com/lama/${u.searchParams.get("path")}` }]);
    if (init.method === "PUT") {
      const b = JSON.parse(init.body!);
      if (!g.branch.has(b.branch)) return json(404, {});
      if (g.berkas.has(p)) return json(422, {});
      g.berkas.set(p, b.content);
      return json(201, { commit: { html_url: `https://github.com/baru${p}` } });
    }
    return json(200, { content: g.berkas.get(p) });
  }) as unknown as typeof fetch;
  return { g, fetchFn };
}

/** Tabel tiruan yang cukup untuk checkpoint.ts */
function dbTiruan(events: { seq: number; hash: string }[], checkpoints: Record<string, unknown>[]) {
  const from = (t: string) => {
    let baris: Record<string, unknown>[] = t === "checkpoints" ? checkpoints : events;
    let ubah: Record<string, unknown> | null = null;
    const q = {
      select: () => q,
      insert: async (b: Record<string, unknown>) => (checkpoints.push({ ...b }), { error: null }),
      update: (b: Record<string, unknown>) => ((ubah = b), q),
      is: (k: string, v: unknown) => ((baris = baris.filter((x) => x[k] === v)), q),
      eq: async (k: string, v: unknown) => (baris.filter((x) => x[k] === v).forEach((x) => Object.assign(x, ubah)), { error: null }),
      gte: (k: string, v: number) => ((baris = baris.filter((x) => (x[k] as number) >= v)), q),
      order: (k: string, o?: { ascending: boolean }) => ((baris = [...baris].sort((a, b) => ((a[k] as number) - (b[k] as number)) * (o?.ascending === false ? -1 : 1))), q),
      limit: async (n: number) => ({ data: baris.slice(0, Math.min(n, 1000)), error: null }),
    };
    return q;
  };
  return { env, db: { from } } as unknown as Ctx;
}

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));

describe("anchor ke GitHub", () => {
  it("branch audit-anchors dibuat sendiri bila belum ada", async () => {
    const { g, fetchFn } = githubTiruan();
    expect(await anchorKeGitHub({ env } as Ctx, cp, fetchFn)).toBe(`https://github.com/baru/contents/${nama(cp)}`);
    expect([...g.branch]).toEqual(["main", "audit-anchors"]);
  });

  it("diulang dengan isi sama memakai commit lama, isi berbeda ditolak", async () => {
    const { fetchFn } = githubTiruan({ branch: ["main", "audit-anchors"] });
    await anchorKeGitHub({ env } as Ctx, cp, fetchFn);
    expect(await anchorKeGitHub({ env } as Ctx, cp, fetchFn)).toBe(`https://github.com/lama/${nama(cp)}`);
    await expect(anchorKeGitHub({ env } as Ctx, { ...cp, head_hash: "cd".repeat(32) }, fetchFn)).rejects.toThrow("berbeda dengan database");
  });

  it("setelah data demo di-reset, seq yang sama terbit sebagai berkas baru tanpa menimpa yang lama", async () => {
    const { g, fetchFn } = githubTiruan({ branch: ["main", "audit-anchors"] });
    const lagi = { ...dasar, ts: "2026-12-28T00:00:00.000Z" };
    const cp2 = { ...lagi, signature: await tandatanganiCheckpoint(lagi, kunci) };
    await anchorKeGitHub({ env } as Ctx, cp, fetchFn);
    expect(await anchorKeGitHub({ env } as Ctx, cp2, fetchFn)).toContain(nama(cp2));
    expect(g.berkas.size).toBe(2);
  });

  it("anchor yang gagal diterbitkan lagi pada panggilan berikutnya walau tidak ada entri baru", async () => {
    const { g, fetchFn } = githubTiruan({ mati: true });
    const checkpoints: Record<string, unknown>[] = [];
    const ctx = dbTiruan([{ seq: 22, hash: cp.head_hash }], checkpoints);
    const r1 = await buatCheckpoint(ctx, "Bearer c", { paksa: true }, fetchFn);
    expect(r1.status).toBe(201);
    expect(checkpoints[0]!.anchor_commit_url).toBeNull();
    g.mati = false;
    expect((await buatCheckpoint(ctx, "Bearer c", {}, fetchFn)).body).toMatchObject({ dilewati: true, anchor_diterbitkan: 1 });
    expect(checkpoints[0]!.anchor_commit_url).toContain("000022-");
    expect((await buatCheckpoint(ctx, "Bearer c", {}, fetchFn)).body).toMatchObject({ anchor_diterbitkan: 0 });
  });
});

describe("log audit panjang", () => {
  it("dibaca utuh walau database membatasi 1000 baris per permintaan", async () => {
    const events = Array.from({ length: 2300 }, (_, i) => ({ seq: i + 1, hash: String(i) }));
    const r = await logAudit(dbTiruan(events, []), {});
    expect((r.body as { events: { seq: number }[] }).events.map((e) => e.seq)).toEqual(events.map((e) => e.seq));
  });
});
