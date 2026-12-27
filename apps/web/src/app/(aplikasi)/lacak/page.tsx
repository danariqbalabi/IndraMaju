import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { CariKode } from "@/components/lacak/lacak";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Cek laporan | IndraMaju" };

export default function Lacak() {
  return (
    <Halaman>
      <KepalaHalaman judul="Cek laporan" deskripsi="Lihat laporanmu sudah diproses sampai mana. Masukkan kode yang kamu dapat waktu melapor." />
      <CariKode />
      <LangkahBerikut
        tujuan={[
          "/lapor",
          "/instansi",
        ]}
      />
    </Halaman>
  );
}
