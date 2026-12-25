import type { Hasil, Berkas } from "@indramaju/server";

/** Ubah hasil handler (framework-agnostic) jadi Response Next. */
export function kirim<T>(r: Hasil<T>): Response {
  const headers = new Headers(r.headers);
  if (typeof r.body === "string") {
    if (!headers.has("content-type")) headers.set("content-type", "text/plain; charset=utf-8");
    return new Response(r.body, { status: r.status, headers });
  }
  return Response.json(r.body, { status: r.status, headers });
}

export const peranDemo = (req: Request) => req.headers.get("x-demo-role");

/** ID acak perangkat (localStorage), untuk mencocokkan foto yang belum dimoderasi dengan pengirimnya. */
export const idPerangkat = (req: Request) => req.headers.get("x-device-id");

/** IP klien dari header proxy Vercel, untuk rate limit tulis (disimpan sebagai hash di server). */
export const ipKlien = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;

export async function bacaBerkas(v: FormDataEntryValue | null): Promise<Berkas | undefined> {
  if (!(v instanceof File) || v.size === 0) return undefined;
  return { bytes: new Uint8Array(await v.arrayBuffer()), tipe: v.type, nama: v.name };
}

export const teks = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

export async function bacaJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}
