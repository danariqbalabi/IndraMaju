import { ctxDefault, lacakLaporan } from "@indramaju/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  return kirim(await lacakLaporan(ctxDefault(), kode));
}
