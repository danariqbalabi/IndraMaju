import { SLA_HARI_KERJA } from "@indramaju/engine";
import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { DasborInstansi } from "@/components/instansi/dasbor";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Rapor dinas | IndraMaju" };

export default function Instansi() {
  return (
    <Halaman>
      <KepalaHalaman judul="Rapor dinas" deskripsi={`Lihat seberapa cepat tiap dinas menanggapi laporan. Batasnya ${SLA_HARI_KERJA} hari kerja.`} />
      <DasborInstansi />
      <LangkahBerikut
        tujuan={[
          "/lacak",
          "/integritas",
        ]}
      />
    </Halaman>
  );
}
