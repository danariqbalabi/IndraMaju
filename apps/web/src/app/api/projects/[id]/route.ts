import { ctxDefault, detailProyek } from "@semaruang/server";
import { kirim } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return kirim(await detailProyek(ctxDefault(), id));
}
