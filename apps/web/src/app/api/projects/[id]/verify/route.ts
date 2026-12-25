import type { VerifyProjectRequest } from "@semaruang/engine";
import { ctxDefault, keputusanProyek } from "@semaruang/server";
import { bacaJson, ipKlien, kirim, peranDemo } from "@/lib/api";

export const dynamic = "force-dynamic";

// Body VerifyProjectRequest, header x-demo-role: dinas
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await bacaJson<VerifyProjectRequest>(req);
  if (!input) return Response.json({ error: "input_tidak_valid", pesan: "Body harus JSON." }, { status: 400 });
  return kirim(await keputusanProyek(ctxDefault(), id, peranDemo(req), input, ipKlien(req)));
}
