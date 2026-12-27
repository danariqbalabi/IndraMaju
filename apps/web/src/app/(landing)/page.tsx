import { KakiSitus } from "@/components/app/kaki";
import { CobaCek } from "@/components/beranda/coba-cek";
import { Hero } from "@/components/beranda/hero";
import { PerahuCimanuk } from "@/components/beranda/perahu-cimanuk";
import { Pembuka } from "@/components/beranda/pembuka";
import { TigaPeran } from "@/components/beranda/tiga-peran";

// Beranda bercerita: sawahnya, kehilangannya, jalan keluarnya, siapa yang memakai, lalu mencobanya langsung.

export default function Beranda() {
  return (
    <>
      <main id="isi">
        <Pembuka>
          <Hero />
        </Pembuka>
        <PerahuCimanuk />
        <TigaPeran />
        <CobaCek />
      </main>
      <KakiSitus beranda />
    </>
  );
}
