import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { Portal } from "@/components/portal/portal";

export const metadata: Metadata = { title: "Portal instansi & pengembang · SEMARuANG" };

export default function HalamanPortal() {
  return (
    <Halaman>
      <KepalaHalaman judul="Portal instansi & pengembang" deskripsi="Tempat Dinas memverifikasi laporan dan pengembang memberi hak jawab. Setiap aksi tercatat di log publik." />
      <Suspense>
        <Portal />
      </Suspense>
    </Halaman>
  );
}
