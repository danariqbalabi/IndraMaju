import { ctxDefault, daftarCheckpoint, pubkeyDariEnv } from "@semaruang/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = ctxDefault();
  return kirim(await daftarCheckpoint(ctx, await pubkeyDariEnv(ctx)));
}
