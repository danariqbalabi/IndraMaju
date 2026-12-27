import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { WizardPraCek } from "@/components/pra-cek/wizard";

export const metadata: Metadata = { title: "Syarat izin | IndraMaju" };

export default function PraCek() {
  return (
    <Halaman>
      <KepalaHalaman judul="Syarat izin bangunan" deskripsi="Cek apakah izinmu bakal lolos dan dokumen apa saja yang harus disiapkan, sebelum mengajukan." />
      <Suspense>
        <WizardPraCek />
      </Suspense>
    </Halaman>
  );
}
