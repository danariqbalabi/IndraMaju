import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { Portal } from "@/components/portal/portal";

export const metadata: Metadata = { title: "Portal hak jawab · SEMARuANG" };

export default function HalamanPortal() {
  return (
    <Halaman>
      <KepalaHalaman judul="Portal hak jawab" deskripsi="Tempat Dinas memverifikasi laporan, serta pengembang dan pemilik rumah memberi hak jawab. Setiap aksi tercatat di log publik." />
      <Suspense>
        <Portal />
      </Suspense>
    </Halaman>
  );
}
