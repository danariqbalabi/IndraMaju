import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { DaftarIzinJanggal } from "@/components/izin-janggal/daftar";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Izin janggal · SEMARuANG" };

export default function IzinJanggal() {
  return (
    <Halaman lebar="max-w-[1040px]">
      <KepalaHalaman judul="Izin janggal" deskripsi="Izin yang sudah terbit, tapi lokasinya terindikasi tidak sesuai aturan tata ruang dan perlu diverifikasi instansi." />
      <DaftarIzinJanggal />
      <LangkahBerikut
        tujuan={[
          { href: "/lapor", ket: "Tahu kondisi lapangannya? Tambahkan foto lewat laporan warga." },
          { href: "/integritas", ket: "Setiap keputusan atas izin ini tercatat berantai dan bisa diverifikasi." },
          { href: "/data", ket: "Unduh daftar izin janggal sebagai CSV." },
        ]}
      />
    </Halaman>
  );
}
