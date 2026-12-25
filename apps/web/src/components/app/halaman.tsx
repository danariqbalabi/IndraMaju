"use client";

import { usePathname } from "next/navigation";
import { halamanDari } from "@/lib/halaman";
import { Jendela } from "../sketsa/jendela";
import { KakiSitus } from "./kaki";

// Kerangka halaman layar kerja (selain peta yang layar penuh): satu jendela berisi judul,
// penjelasan singkat, lalu isinya.

export function Halaman({ children, lebar = "max-w-[1200px]" }: { children: React.ReactNode; lebar?: string }) {
  const judul = halamanDari(usePathname())?.label ?? "IndraMaju";
  return (
    <>
      <main id="isi" className="px-3 pt-5 pb-8 sm:px-6 sm:pt-8 print:p-0">
        <Jendela judul={judul} tanda="Simulasi" className={lebar}>
          {children}
        </Jendela>
      </main>
      <KakiSitus />
    </>
  );
}

export function KepalaHalaman({ judul, deskripsi }: { judul: string; deskripsi?: string }) {
  return (
    <div className="mb-8 max-w-[640px]">
      <h1 className="text-h2 font-semibold text-ink">{judul}</h1>
      {deskripsi && <p className="mt-2 text-body-m text-pretty text-ink-2">{deskripsi}</p>}
    </div>
  );
}
