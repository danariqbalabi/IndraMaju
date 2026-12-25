import { ctxDefault, mulaiVerifikasi } from "@semaruang/server";
import { ipKlien, kirim, peranDemo } from "@/lib/api";

export const dynamic = "force-dynamic";

// segmen [kode] di sini berisi id laporan (uuid)
export async function POST(req: Request, { params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  return kirim(await mulaiVerifikasi(ctxDefault(), kode, peranDemo(req), ipKlien(req)));
}
