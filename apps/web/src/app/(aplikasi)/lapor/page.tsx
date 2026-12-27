import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { FormLapor } from "@/components/lapor/form-lapor";

export const metadata: Metadata = { title: "Lapor | IndraMaju" };

export default function Lapor() {
  return (
    <Halaman>
      <KepalaHalaman judul="Lapor bangunan" deskripsi="Laporkan bangunan yang mencurigakan. Tidak perlu akun, cukup lokasi dan apa yang kamu lihat." />
      <Suspense>
        <FormLapor />
      </Suspense>
    </Halaman>
  );
}
