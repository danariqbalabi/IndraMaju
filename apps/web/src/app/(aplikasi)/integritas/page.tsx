import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { Integritas } from "@/components/integritas/integritas";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Integritas log · SEMARuANG" };

export default function HalamanIntegritas() {
  return (
    <Halaman>
      <KepalaHalaman judul="Integritas log" deskripsi="Setiap perubahan status tercatat berantai, jadi tidak bisa diubah diam-diam. Cek sendiri langsung di browser." />
      <Integritas />
      <LangkahBerikut
        tujuan={[
          { href: "/lacak", ket: "Buka satu laporan dan lihat riwayat statusnya yang tercatat di rantai ini." },
          { href: "/instansi", ket: "Seberapa cepat instansi menanggapi laporan, dihitung dari log yang sama." },
          { href: "/data", ket: "Unduh log, laporan, dan aturan untuk diperiksa ulang di luar aplikasi." },
        ]}
      />
    </Halaman>
  );
}
