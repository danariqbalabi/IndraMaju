import type { CreateReplyRequest } from "@indramaju/engine";
import { ctxDefault, kirimHakJawab } from "@indramaju/server";
import { bacaBerkas, ipKlien, kirim, peranDemo, teks } from "@/lib/api";

export const dynamic = "force-dynamic";

// multipart: project_id, peran, jenis_dokumen, ringkasan, dokumen?
export async function POST(req: Request) {
  let f: FormData;
  try {
    f = await req.formData();
  } catch {
    return Response.json({ error: "input_tidak_valid", pesan: "Gunakan multipart/form-data." }, { status: 400 });
  }
  return kirim(
    await kirimHakJawab(ctxDefault(), peranDemo(req), {
      project_id: teks(f, "project_id"),
      peran: teks(f, "peran") as CreateReplyRequest["peran"],
      jenis_dokumen: teks(f, "jenis_dokumen") as CreateReplyRequest["jenis_dokumen"],
      ringkasan: teks(f, "ringkasan"),
      dokumen: await bacaBerkas(f.get("dokumen")),
    }, ipKlien(req)),
  );
}
