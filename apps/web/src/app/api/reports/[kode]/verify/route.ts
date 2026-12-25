import type { VerifyReportRequest } from "@semaruang/engine";
import { ctxDefault, verifikasiLaporan } from "@semaruang/server";
import { bacaJson, ipKlien, kirim, peranDemo } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const input = await bacaJson<VerifyReportRequest>(req);
  if (!input) return Response.json({ error: "input_tidak_valid", pesan: "Body harus JSON." }, { status: 400 });
  return kirim(await verifikasiLaporan(ctxDefault(), kode, peranDemo(req), input, ipKlien(req)));
}
