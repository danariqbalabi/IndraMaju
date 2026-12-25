import { ctxDefault, ekspor } from "@semaruang/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

// URL: /api/export/proyek.csv, /api/export/laporan.csv, /api/export/izin-janggal.csv
export async function GET(_: Request, { params }: { params: Promise<{ jenis: string }> }) {
  const { jenis } = await params;
  return kirim(await ekspor(ctxDefault(), jenis.replace(/\.csv$/, "")));
}
