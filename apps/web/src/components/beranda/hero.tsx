import Link from "next/link";
import { PANDUAN } from "@/lib/halaman";
import { Ikon } from "../ikon";
import { LogoHidup } from "../logo";
import { kelasTombol, Tombol } from "../tombol";

const CONTOH = [
  { nama: "Di tengah sawah", href: "/peta?proyek=a" },
  { nama: "Di pinggir sungai", href: "/peta?proyek=e" },
];

/** Adegan 1. Hamparannya ada di pembuka.tsx; kolom cari bisa dipakai sejak awal. */
export function Hero() {
  return (
    <section aria-labelledby="judul-hero" className="relative flex min-h-[640px] flex-col [height:100svh]">
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-[72px] sm:px-8 md:pt-[clamp(72px,11svh,124px)]">
        <div className="-ml-2 w-[230px] md:w-[clamp(260px,22vw,340px)]">
          <LogoHidup className="w-full" />
        </div>
        <h1 id="judul-hero" className="judul mt-5 text-balance text-[clamp(33px,4.500vw,64px)] leading-[1.1] tracking-[-0.038em] text-ink md:mt-7">
          Aplikasi cek tanah dan <br className="hidden sm:block" />
          izin bangunan di Indramayu
        </h1>
        <p className="mt-4 max-w-[50ch] text-pretty text-body-m text-ink md:mt-5 md:text-body-l">
          Cari lokasinya, lihat apakah aman dari sungai dan pantai, dan apakah itu sawah lindung. Dibuat supaya sawah di Indramayu tidak habis jadi bangunan.
        </p>
        <form action="/peta" role="search" className="mt-6 flex max-w-[560px] items-center kaca rounded-full p-1.5 focus-within:outline-2 focus-within:outline-focus md:mt-8">
          <Ikon nama="search" ukuran={20} className="ml-2.5 shrink-0 text-ink-2 md:ml-3.5" />
          <input
            name="cari"
            type="search"
            required
            minLength={3}
            aria-label="Cari desa atau alamat"
            placeholder="Nama desa atau jalan"
            className="h-12 min-w-0 flex-1 rounded-full bg-transparent px-2 text-body-m md:px-3 text-ink outline-none placeholder:text-ink-2 md:text-body-l"
          />
          <Tombol type="submit" ikon={null} className="h-12 px-4 text-body-m md:px-7">
            Cek tanah
          </Tombol>
        </form>
        <p className="mt-4 flex flex-wrap items-center gap-2 text-body-s text-ink">
          <span className="mr-1 w-full sm:w-auto">Belum ada lokasi? Coba contoh:</span>
          {CONTOH.map((c) => (
            <Link key={c.href} href={c.href} className={kelasTombol("secondary", "h-10 px-4")}>
              {c.nama}
            </Link>
          ))}
        </p>
        <Link href={PANDUAN.href} className="mt-2 inline-flex min-h-10 items-center text-body-s text-ink underline decoration-white/35 underline-offset-[5px] transition-colors hover:decoration-accent">
          Baru pertama kali? Lihat cara pakainya
        </Link>
      </div>
    </section>
  );
}
