import { buatCheckpoint, ctxDefault } from "@indramaju/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

// Vercel Cron memanggil GET dengan "Authorization: Bearer $CRON_SECRET"; POST untuk pemicu manual.
async function jalan(req: Request) {
  return kirim(await buatCheckpoint(ctxDefault(), req.headers.get("authorization")));
}
export const GET = jalan;
export const POST = jalan;
