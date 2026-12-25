import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { CariKode } from "@/components/lacak/lacak";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Lacak laporan · SEMARuANG" };

export default function Lacak() {
  return (
    <Halaman lebar="max-w-[1040px]">
      <KepalaHalaman judul="Lacak laporan" deskripsi="Masukkan kode lacak yang kamu terima saat mengirim laporan untuk melihat statusnya." />
      <CariKode />
      <LangkahBerikut
        tujuan={[
          { href: "/lapor", ket: "Belum punya kode? Kirim laporan baru, tanpa login." },
          { href: "/instansi", ket: "Lihat seberapa cepat instansi biasanya menanggapi." },
        ]}
      />
    </Halaman>
  );
}
