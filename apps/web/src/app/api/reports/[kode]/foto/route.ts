import type { ModerateFotoRequest } from "@indramaju/engine";
import { ctxDefault, moderasiFoto } from "@indramaju/server";
import { bacaJson, idPerangkat, ipKlien, kirim, peranDemo } from "@/lib/api";

export const dynamic = "force-dynamic";

// segmen [kode] berisi id laporan (uuid). Body { setujui: boolean }, header x-demo-role: dinas
export async function POST(req: Request, { params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const input = await bacaJson<ModerateFotoRequest>(req);
  if (!input) return Response.json({ error: "input_tidak_valid", pesan: "Body harus JSON." }, { status: 400 });
  return kirim(await moderasiFoto(ctxDefault(), kode, peranDemo(req), input, ipKlien(req), idPerangkat(req)));
}
