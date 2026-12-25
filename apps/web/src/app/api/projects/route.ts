import { ctxDefault, daftarProyek } from "@indramaju/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const kecamatan = new URL(req.url).searchParams.get("kecamatan") ?? undefined;
  return kirim(await daftarProyek(ctxDefault(), { kecamatan }));
}
