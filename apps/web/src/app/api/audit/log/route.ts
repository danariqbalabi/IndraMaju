import { ctxDefault, logAudit } from "@semaruang/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const v = new URL(req.url).searchParams.get("from_seq");
  return kirim(await logAudit(ctxDefault(), { from_seq: v ? Number(v) : undefined }));
}
