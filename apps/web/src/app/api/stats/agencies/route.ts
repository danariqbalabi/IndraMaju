import { ctxDefault, statistikInstansi } from "@indramaju/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return kirim(await statistikInstansi(ctxDefault()));
}
