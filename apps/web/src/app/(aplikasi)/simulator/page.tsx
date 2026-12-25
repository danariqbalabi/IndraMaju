import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { Simulator } from "@/components/simulator/simulator";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Simulator sawah hilang · IndraMaju" };

export default function HalamanSimulator() {
  return (
    <Halaman>
      <KepalaHalaman
        judul="Simulator sawah hilang"
        deskripsi="Kalau sawah dibangun, berapa orang yang kehilangan beras setahun? Geser luasnya dan lihat angkanya."
      />
      <Suspense>
        <Simulator />
      </Suspense>
      <LangkahBerikut
        tujuan={[
          { href: "/peta", ket: "Cek apakah petak sawah di dekatmu termasuk sawah lindung." },
          { href: "/lapor", ket: "Melihat sawah yang mulai diurug? Laporkan dengan foto, tanpa login." },
          { href: "/pra-cek", ket: "Mau membangun? Cek dulu syarat dan batas KDB di lokasimu." },
        ]}
      />
    </Halaman>
  );
}
