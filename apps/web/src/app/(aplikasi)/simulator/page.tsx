import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { Simulator } from "@/components/simulator/simulator";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Simulator banjir · SEMARuANG" };

export default function HalamanSimulator() {
  return (
    <Halaman>
      <KepalaHalaman
        judul="Simulator banjir"
        deskripsi="Kalau lahan ditutup beton, seberapa penuh saluran di hilirnya? Geser KDB dan lihat debit airnya."
      />
      <Suspense>
        <Simulator />
      </Suspense>
      <LangkahBerikut
        tujuan={[
          { href: "/peta", ket: "Lihat proyek mana yang berdiri di hulu saluran ini." },
          { href: "/lapor", ket: "Menemukan bangunan yang menutup resapan? Laporkan dengan foto, tanpa login." },
          { href: "/pra-cek", ket: "Mau membangun? Cek dulu syarat dan batas KDB di lokasimu." },
        ]}
      />
    </Halaman>
  );
}
