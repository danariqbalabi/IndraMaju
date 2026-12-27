import type { Metadata } from "next";
import { Halaman } from "@/components/app/halaman";
import { DetailLacak } from "@/components/lacak/lacak";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export async function generateMetadata({ params }: { params: Promise<{ kode: string }> }): Promise<Metadata> {
  const { kode } = await params;
  return { title: `${decodeURIComponent(kode).toUpperCase()} | IndraMaju` };
}

export default async function DetailLaporan({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  return (
    <Halaman>
      <DetailLacak kode={decodeURIComponent(kode).toUpperCase()} />
      <LangkahBerikut
        tujuan={[
          "/integritas",
          "/instansi",
          "/peta",
        ]}
      />
    </Halaman>
  );
}
