import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { DaftarIzinJanggal } from "@/components/izin-janggal/daftar";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Izin janggal | IndraMaju" };

export default function IzinJanggal() {
  return (
    <Halaman>
      <KepalaHalaman judul="Izin janggal" deskripsi="Daftar bangunan yang sudah punya izin, tapi lokasi atau ukurannya tidak sesuai aturan." />
      <DaftarIzinJanggal />
      <LangkahBerikut
        tujuan={[
          "/lapor",
          "/integritas",
          "/data",
        ]}
      />
    </Halaman>
  );
}
