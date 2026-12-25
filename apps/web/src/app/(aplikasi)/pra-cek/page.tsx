import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { WizardPraCek } from "@/components/pra-cek/wizard";

export const metadata: Metadata = { title: "Pra-cek PBG · IndraMaju" };

export default function PraCek() {
  return (
    <Halaman>
      <KepalaHalaman judul="Pra-cek PBG" deskripsi="Sebelum mengajukan PBG, ketahui dulu status sawahnya, syarat, dan risiko penolakannya." />
      <Suspense>
        <WizardPraCek />
      </Suspense>
    </Halaman>
  );
}
