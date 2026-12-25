import { SLA_HARI_KERJA } from "@indramaju/engine";
import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { DasborInstansi } from "@/components/instansi/dasbor";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Kinerja instansi · SEMARuANG" };

export default function Instansi() {
  return (
    <Halaman>
      <KepalaHalaman judul="Kinerja instansi" deskripsi={`Seberapa cepat instansi menanggapi laporan warga, diukur dari tenggat ${SLA_HARI_KERJA} hari kerja.`} />
      <DasborInstansi />
      <LangkahBerikut
        tujuan={[
          { href: "/lacak", ket: "Cek status satu laporan dengan kode lacaknya." },
          { href: "/integritas", ket: "Pastikan angka ini dihitung dari log yang tidak diubah diam-diam." },
        ]}
      />
    </Halaman>
  );
}
