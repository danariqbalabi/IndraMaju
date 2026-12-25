import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { FormLapor } from "@/components/lapor/form-lapor";

export const metadata: Metadata = { title: "Lapor · SEMARuANG" };

export default function Lapor() {
  return (
    <Halaman>
      <KepalaHalaman judul="Lapor" deskripsi="Lihat bangunan yang janggal? Laporkan dalam tiga langkah tanpa akun, lalu pantau statusnya dengan kode lacak." />
      <Suspense>
        <FormLapor />
      </Suspense>
    </Halaman>
  );
}
