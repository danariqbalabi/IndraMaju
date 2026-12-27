"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { halamanDari } from "@/lib/halaman";
import { Ikon } from "../ikon";
import { KisiSawah } from "../sawah/kisi-sawah";
import { Perahu } from "../ui/perahu";

// Adegan 3: Cimanuk mengalir ke bawah halaman, perahunya maju mengikuti gulir dan singgah di enam cara memakai aplikasi.
// Alur sungai dihitung dari rumus yang sama untuk gambar dan letak perahu, jadi tidak perlu mengukur path.

const SINGGAHAN = ["/peta", "/pra-cek", "/simulator", "/izin-janggal", "/lapor", "/integritas"].map((h) => halamanDari(h)!);
const N = SINGGAHAN.length;

/** letak sungai (0-100) pada kemajuan t (0-1); tikungannya tepat di tiap singgahan */
const letak = (t: number, pusat: number, ayun: number) => pusat + ayun * Math.cos(Math.PI * (N * t - 0.5));
// ujungnya dilebihkan keluar gambar supaya tidak tampak terpotong
const jalur = (pusat: number, ayun: number) =>
  Array.from({ length: 133 }, (_, i) => `${i ? "L" : "M"}${letak((i - 6) / 120, pusat, ayun).toFixed(2)} ${(((i - 6) / 120) * 100).toFixed(2)}`).join("");
const LEBAR = { pusat: 50, ayun: 10.5 };
const SEMPIT = { pusat: 13, ayun: 4.5 };

/** hulu dan hilirnya memudar, jadi sungainya terasa terus mengalir */
const PUDAR = "linear-gradient(transparent 1%, #000 11%, #000 90%, transparent 99%)";

export function PerahuCimanuk() {
  const wadah = useRef<HTMLDivElement>(null);
  const perahu = useRef<HTMLDivElement>(null);
  const terang = useRef<HTMLDivElement>(null);
  const terangSempit = useRef<HTMLDivElement>(null);
  const [lewat, setLewat] = useState(-1);

  useEffect(() => {
    const el = wadah.current!;
    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lebar = window.matchMedia("(min-width: 768px)");
    let kini = diam ? 1 : 0;
    let tuju = kini;
    let raf = 0;
    let terlihat = false;

    const pasang = () => {
      const { pusat, ayun } = lebar.matches ? LEBAR : SEMPIT;
      const x = letak(kini, pusat, ayun);
      const dx = ((letak(kini + 0.002, pusat, ayun) - x) / 100) * el.clientWidth;
      const dy = 0.002 * el.clientHeight;
      const p = perahu.current!;
      p.style.transform = `translate(${((x / 100) * el.clientWidth).toFixed(1)}px, ${(kini * el.clientHeight).toFixed(1)}px) rotate(${Math.max(-14, Math.min(14, (dx / dy) * 9)).toFixed(1)}deg) scaleX(${dx < -0.05 ? -1 : 1})`;
      // airnya menyala sampai sedikit di depan perahu, ujungnya larut
      // bingkainya digeser turun dan isinya digeser balik, jadi sungainya tidak pernah digambar ulang
      const sisa = 100 - kini * 106;
      const bingkai = (lebar.matches ? terang : terangSempit).current;
      if (bingkai) {
        bingkai.style.transform = `translateY(${-sisa}%)`;
        (bingkai.firstElementChild as HTMLElement).style.transform = `translateY(${sisa}%)`;
      }
      setLewat(Math.floor(kini * N + 0.52) - 1);
    };
    const langkah = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      if (!diam) {
        // perahu berada di sekitar 58% tinggi layar, melambat di tiap singgahan
        const p = Math.min(1, Math.max(0, (window.innerHeight * 0.58 - r.top) / r.height));
        tuju = Math.min(0.972, p - (Math.sin(2 * Math.PI * (N * p - 0.5)) / (2 * Math.PI * N)) * 0.7);
      }
      kini += (tuju - kini) * 0.12;
      if (Math.abs(tuju - kini) < 0.0004) kini = tuju;
      pasang();
      if (terlihat && kini !== tuju) raf = requestAnimationFrame(langkah);
    };
    const minta = () => {
      if (terlihat) raf ||= requestAnimationFrame(langkah);
    };
    const io = new IntersectionObserver(([e]) => {
      terlihat = !!e?.isIntersecting;
      minta();
    });
    io.observe(el);
    pasang();
    window.addEventListener("scroll", minta, { passive: true });
    window.addEventListener("resize", minta);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", minta);
      window.removeEventListener("resize", minta);
    };
  }, []);

  const sungai = (o: { pusat: number; ayun: number }, tebal: number, ref: React.RefObject<HTMLDivElement | null>, kelas: string) => {
    const d = jalur(o.pusat, o.ayun);
    const garis = { d, fill: "none", vectorEffect: "non-scaling-stroke" as const };
    return (
      <>
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("absolute inset-0 h-full w-full", kelas)} style={{ maskImage: PUDAR }}>
          <path {...garis} stroke="#1a3650" strokeWidth={tebal} />
        </svg>
        <div ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden will-change-transform [mask-image:linear-gradient(#000_calc(100%-90px),transparent)]", kelas)} style={{ transform: "translateY(-100%)" }}>
        <div className="absolute inset-0 will-change-transform" style={{ transform: "translateY(100%)" }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ maskImage: PUDAR }}>
          <path {...garis} stroke="#102f38" strokeWidth={tebal * 1.14} />
          <path {...garis} stroke="#2f7fac" strokeWidth={tebal} />
          {/* langit terpantul di sisi kanan, makin ke tengah makin terang */}
          {[0.62, 0.44, 0.26].map((l) => (
            <path key={l} {...garis} transform={`translate(${((tebal * 0.12) / 12.8).toFixed(2)} 0)`} stroke="#9fd6f2" strokeWidth={tebal * l} opacity={0.15} />
          ))}
          {/* riak pendek yang tidak sejajar, supaya terbaca air, bukan marka jalan */}
          {[-0.17, 0.08, 0.24].map((g, i) => (
            <path key={g} {...garis} transform={`translate(${((g * tebal) / 12).toFixed(2)} 0)`} stroke="#bfe6fb" strokeWidth={2} strokeLinecap="round" strokeDasharray={["14 96 22 140", "26 170 10 120", "12 130 18 90"][i]} strokeDashoffset={i * 47} opacity={0.6} />
          ))}
        </svg>
        </div>
        </div>
      </>
    );
  };

  return (
    <section id="cara-kerja" aria-labelledby="judul-cara" className="relative overflow-x-clip pt-[36svh] pb-10">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <h2 id="judul-cara" className="judul text-[clamp(32px,4vw,56px)] leading-[1.1] tracking-[-0.035em] text-ink">
          Fitur IndraMaju
        </h2>
        <div ref={wadah} className="relative mt-12 md:mt-6">
          <KisiSawah pola="aliran" benih={31} lewat={lewat} denyut={1} larut={{ atas: 0.08, bawah: 0.08, sisi: 0.16 }} />
          {sungai(LEBAR, 62, terang, "hidden md:block")}
          {sungai(SEMPIT, 34, terangSempit, "md:hidden")}

          <ol className="relative">
            {SINGGAHAN.map((s, i) => {
              const kanan = i % 2 === 0;
              const menyala = i <= lewat;
              const xl = letak((i + 0.5) / N, LEBAR.pusat, LEBAR.ayun);
              const xs = letak((i + 0.5) / N, SEMPIT.pusat, SEMPIT.ayun);
              return (
                <li key={s.href} className="relative flex h-[132px] items-center md:h-[216px]" style={{ "--xl": `${xl}%`, "--xs": `${xs}%` } as React.CSSProperties}>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-(--xs) flex size-12 -translate-x-1/2 items-center justify-center rounded-full transition-colors duration-slow md:left-(--xl) md:size-[68px]",
                      menyala ? "kaca-madu text-on-accent" : "kaca text-ink-2",
                    )}
                  >
                    <Ikon nama={s.ikon} className="size-[46%]" />
                  </span>
                  <Link
                    href={s.href}
                    className={cn(
                      "group ml-[27%] flex flex-col gap-1 rounded-sm py-3 md:absolute md:ml-0",
                      kanan ? "md:left-[calc(var(--xl)+58px)]" : "md:right-[calc(100%-var(--xl)+58px)] md:items-end md:text-right",
                    )}
                  >
                    <span data-hindar className={cn("judul text-[20px] leading-[1.2] tracking-[-0.022em] underline decoration-transparent decoration-2 underline-offset-[6px] text-ink transition-colors duration-slow group-hover:decoration-accent md:text-[27px]")}>{s.label}</span>
                    <span data-hindar className="max-w-[31ch] text-body-m text-balance text-ink-2">{s.ket}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div ref={perahu} aria-hidden className="pointer-events-none absolute top-0 left-0 z-10 -mt-14 -ml-8 w-16 origin-bottom will-change-transform md:-mt-[78px] md:-ml-11 md:w-[88px]">
            <Perahu className="w-full drop-shadow-[0_8px_8px_rgb(3_9_18/.5)]" />
          </div>
        </div>
      </div>
    </section>
  );
}
