import type { VerifyReportRequest } from "@indramaju/engine";
import { ctxDefault, verifikasiLaporan } from "@indramaju/server";
import { bacaJson, ipKlien, kirim, peranDemo } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const input = await bacaJson<VerifyReportRequest>(req);
  if (!input) return Response.json({ error: "input_tidak_valid", pesan: "Body harus JSON." }, { status: 400 });
  return kirim(await verifikasiLaporan(ctxDefault(), kode, peranDemo(req), input, ipKlien(req)));
}
