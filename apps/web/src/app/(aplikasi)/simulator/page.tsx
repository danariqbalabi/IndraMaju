import type { Metadata } from "next";
import { Halaman } from "@/components/app/halaman";
import { Simulator } from "@/components/simulator/simulator";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Hitung sawah | IndraMaju" };

export default function HalamanSimulator() {
  return (
    <Halaman>
      <Simulator />
      <LangkahBerikut
        tujuan={[
          "/peta",
          "/lapor",
          "/pra-cek",
        ]}
      />
    </Halaman>
  );
}
