import type { JenisDugaan } from "@indramaju/engine";
import { ctxDefault, daftarLaporan, kirimLaporan } from "@indramaju/server";
import { bacaBerkas, idPerangkat, ipKlien, kirim, peranDemo, teks } from "@/lib/api";

export const dynamic = "force-dynamic";

// query status?, project_id?. Header x-demo-role: dinas → antrean verifikasi (termasuk foto menunggu moderasi)
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  return kirim(await daftarLaporan(ctxDefault(), peranDemo(req), { status: u.get("status") ?? undefined, project_id: u.get("project_id") ?? undefined }, idPerangkat(req)));
}

// multipart: titik ("[lng,lat]" JSON), jenis, deskripsi, device_id, foto?
export async function POST(req: Request) {
  let f: FormData;
  try {
    f = await req.formData();
  } catch {
    return Response.json({ error: "input_tidak_valid", pesan: "Gunakan multipart/form-data." }, { status: 400 });
  }
  let titik: unknown = null;
  try {
    titik = JSON.parse(teks(f, "titik"));
  } catch {}
  return kirim(
    await kirimLaporan(ctxDefault(), {
      titik: titik as [number, number],
      jenis: teks(f, "jenis") as JenisDugaan,
      deskripsi: teks(f, "deskripsi"),
      device_id: teks(f, "device_id"),
      foto: await bacaBerkas(f.get("foto")),
    }, ipKlien(req)),
  );
}
