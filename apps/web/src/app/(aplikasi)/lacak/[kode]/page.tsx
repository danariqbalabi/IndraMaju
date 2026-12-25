import type { Metadata } from "next";
import { Halaman } from "@/components/app/halaman";
import { DetailLacak } from "@/components/lacak/lacak";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export async function generateMetadata({ params }: { params: Promise<{ kode: string }> }): Promise<Metadata> {
  const { kode } = await params;
  return { title: `${decodeURIComponent(kode).toUpperCase()} · Lacak laporan · SEMARuANG` };
}

export default async function DetailLaporan({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  return (
    <Halaman lebar="max-w-[1040px]">
      <DetailLacak kode={decodeURIComponent(kode).toUpperCase()} />
      <LangkahBerikut
        tujuan={[
          { href: "/integritas", ket: "Pastikan riwayat laporan ini tidak diubah diam-diam." },
          { href: "/instansi", ket: "Bandingkan dengan kecepatan tanggapan instansi lainnya." },
          { href: "/peta", ket: "Lihat lokasi dan proyek di sekitar laporan ini." },
        ]}
      />
    </Halaman>
  );
}
