import type { Metadata } from "next";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { LangkahPeran } from "@/components/panduan/langkah-peran";
import { VideoPanduan } from "@/components/panduan/video";

export const metadata: Metadata = { title: "Cara pakai | IndraMaju" };

export default function Panduan() {
  return (
    <Halaman>
      <KepalaHalaman judul="Cara pakai" deskripsi="Pilih kamu siapa, lalu ikuti langkahnya. Tidak perlu akun, jadi semua peran boleh dicoba." />
      <VideoPanduan />
      <LangkahPeran />
    </Halaman>
  );
}
