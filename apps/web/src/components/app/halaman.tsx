import { cn } from "@/lib/utils";
import { KakiSitus } from "./kaki";

// Kerangka halaman selain peta. Isinya langsung di atas latar, tanpa kotak pembungkus:
// kotak hanya dipakai untuk hal yang memang berdiri sendiri (formulir, hasil, kartu kasus).

export function Halaman({ children, lebar = "max-w-[1120px]" }: { children: React.ReactNode; lebar?: string }) {
  return (
    <>
      <main id="isi" className={cn("mx-auto w-full px-5 pt-7 pb-16 sm:px-8 sm:pt-14 print:p-0", lebar)}>
        {children}
      </main>
      <KakiSitus />
    </>
  );
}

export function KepalaHalaman({ judul, deskripsi, children }: { judul: string; deskripsi?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 max-w-[680px] sm:mb-11">
      <h1 className="judul text-[32px] leading-[1.12] tracking-[-0.03em] text-balance text-ink md:text-[48px]">{judul}</h1>
      {deskripsi && <p className="mt-3 max-w-[52ch] text-body-m text-pretty text-ink-2 md:mt-4 md:text-body-l">{deskripsi}</p>}
      {children}
    </div>
  );
}
