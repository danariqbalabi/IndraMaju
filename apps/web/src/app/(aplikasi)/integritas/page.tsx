import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { Integritas } from "@/components/integritas/integritas";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Catatan keputusan | IndraMaju" };

export default function HalamanIntegritas() {
  return (
    <Halaman>
      <KepalaHalaman judul="Catatan keputusan" deskripsi="Semua keputusan dinas dicatat di sini dan tidak bisa diubah diam-diam. Coba ubah satu untuk membuktikannya." />
      <Integritas />
      <LangkahBerikut
        tujuan={[
          "/lacak",
          "/instansi",
          "/data",
        ]}
      />
    </Halaman>
  );
}
