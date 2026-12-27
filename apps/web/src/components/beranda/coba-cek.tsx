"use client";

import type { Project } from "@indramaju/engine/types";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Kerangka } from "../app/keadaan";
import { Hamparan } from "../sawah/hamparan";
import { StatusPin } from "../status";
import { TautanTombol } from "../tombol";
import { JALUR_DAUN, JALUR_MANGGA } from "../ui/mangga";
import { Bangunan, type JenisBangunan } from "./bangunan";
import { PadiMalam } from "./padi-malam";

// Adegan penutup: lima bangunan contoh berdiri di sawah. Diketuk satu, hasil ceknya langsung muncul.
// Selama digulir ke kaki halaman, matahari mangganya terbenam, jendela menyala, dan kunang-kunang keluar.

const KartuTanah = dynamic(() => import("./kartu-tanah"), { ssr: false, loading: () => <Kerangka baris={3} /> });

/** letak kaki bangunan (% adegan) dan ukurannya, untuk laptop lalu HP; makin jauh makin kecil */
type Letak = [x: number, y: number, skala: number];
const CONTOH: { id: string; nama: string; jenis: JenisBangunan; lebar: Letak; sempit: Letak }[] = [
  { id: "proyek-c", nama: "Ruko", jenis: "ruko", lebar: [46, 61, 0.66], sempit: [17, 49.5, 0.72] },
  { id: "proyek-d", nama: "Rumah", jenis: "rumah", lebar: [75, 60, 0.62], sempit: [84, 49.5, 0.7] },
  { id: "proyek-b", nama: "Gudang", jenis: "gudang", lebar: [90, 72, 0.92], sempit: [84, 63.5, 0.94] },
  { id: "proyek-a", nama: "Perumahan", jenis: "klaster", lebar: [45, 83, 1.12], sempit: [36, 59.5, 1.04] },
  { id: "proyek-e", nama: "Pinggir sungai", jenis: "tepi", lebar: [73, 83, 1.08], sempit: [66, 55.5, 0.8] },
];

const ID_CONTOH = CONTOH.map((c) => c.id);

// dibulatkan supaya gambar dari server dan browser persis sama
const acak = (n: number, benih: number) => Math.round((((Math.sin(n * 127.1 + benih * 311.7) * 437.585) % 1) + 1) * 1000) % 1000 / 1000;
const BINTANG = Array.from({ length: 34 }, (_, i) => ({ x: (acak(i, 1) * 100).toFixed(1), y: (acak(i, 2) * 34).toFixed(1), r: acak(i, 3) > 0.6 ? 2 : 1.5 }));
const KUNANG = Array.from({ length: 16 }, (_, i) => ({ x: (3 + acak(i, 4) * 94).toFixed(1), y: (60 + acak(i, 5) * 38).toFixed(1), d: (5 + acak(i, 6) * 5).toFixed(1), t: (acak(i, 7) * -9).toFixed(1) }));

export function CobaCek() {
  const ref = useRef<HTMLElement>(null);
  const [dekat, setDekat] = useState(false);
  const [tampil, setTampil] = useState(false);
  const [pilih, setPilih] = useState("proyek-a");
  const daftar = usePermintaan<Project[]>(dekat ? "/api/projects" : null);

  useEffect(() => {
    const el = ref.current!;
    // datanya diambil sedikit sebelum adegannya terlihat
    const ambil = new IntersectionObserver(([e]) => e?.isIntersecting && setDekat(true), { rootMargin: "600px" });
    const lihat = new IntersectionObserver(([e]) => e?.isIntersecting && setTampil(true), { threshold: 0.35 });
    ambil.observe(el);
    lihat.observe(el);
    let raf = 0;
    const senja = () => {
      raf = 0;
      const atas = el.getBoundingClientRect().top;
      const vh = window.innerHeight;
      if (atas > vh) return;
      const sisa = document.documentElement.scrollHeight - vh - window.scrollY;
      const mulai = -0.02 * vh;
      el.style.setProperty("--malam", Math.min(1, Math.max(0, (mulai - atas) / (mulai - atas + sisa || 1))).toFixed(3));
    };
    const gulir = () => (raf ||= requestAnimationFrame(senja));
    senja();
    window.addEventListener("scroll", gulir, { passive: true });
    window.addEventListener("resize", gulir);
    return () => {
      ambil.disconnect();
      lihat.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", gulir);
      window.removeEventListener("resize", gulir);
    };
  }, []);

  return (
    <section ref={ref} aria-labelledby="judul-mulai" className="adegan-coba relative isolate overflow-hidden" style={{ "--malam": 0 } as React.CSSProperties}>
      <div aria-hidden className="absolute inset-0 -z-10">
        <Hamparan bagianAtap={0} benih={23} cakrawala={0.44} matahari={0.62} tanpaMatahari interaktif />
        {/* matahari mangga; tenggelam di balik garis sawah */}
        <div className="absolute inset-x-0 top-0 h-[43.4%] overflow-hidden">
          <svg viewBox="0 0 30 38" className="matahari absolute bottom-0 left-[62%] w-[92px] overflow-visible md:w-[132px]">
            <defs>
              <radialGradient id="surya" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0" stopColor="#fff3c4" />
                <stop offset="0.5" stopColor="#ffd77a" />
                <stop offset="1" stopColor="#f59a3c" />
              </radialGradient>
            </defs>
            <path d={JALUR_MANGGA} fill="url(#surya)" />
            <path d={JALUR_DAUN} fill="#a9a946" />
          </svg>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(#0d1b2e,#101f3b_44%,#0d1b2e)]" style={{ opacity: "calc(var(--malam) * .74)" }} />
        <div className="absolute inset-0" style={{ opacity: "var(--malam)" }}>
          {BINTANG.map((b, i) => (
            <span key={i} className="absolute rounded-full bg-[#fdf3d6]" style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.r, height: b.r }} />
          ))}
          {KUNANG.map((k, i) => (
            <span key={i} className="kunang absolute" style={{ left: `${k.x}%`, top: `${k.y}%`, animationDuration: `${k.d}s`, animationDelay: `${k.t}s` }} />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-5 pt-24 sm:px-8 md:pt-28">
        <h2 id="judul-mulai" className="judul text-[clamp(34px,4.500vw,64px)] leading-[1.08] tracking-[-0.038em] text-ink">
          Coba cek di sini
        </h2>
        <p className="mt-3 max-w-[34ch] text-body-m text-ink md:mt-4 md:text-body-l">Ketuk salah satu bangunan. Hasil ceknya langsung muncul.</p>
      </div>

      <div role="group" aria-label="Bangunan contoh">
        {CONTOH.map((c) => {
          const p = daftar.data?.find((x) => x.id === c.id);
          const aktif = pilih === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={aktif}
              onClick={() => setPilih(c.id)}
              className="contoh group absolute flex flex-col items-center"
              style={{ "--xl": `${c.lebar[0]}%`, "--yl": `${c.lebar[1]}%`, "--sl": c.lebar[2], "--xs": `${c.sempit[0]}%`, "--ys": `${c.sempit[1]}%`, "--ss": c.sempit[2] } as React.CSSProperties}
            >
              <span className={cn("transition-[translate,scale] duration-base ease-pegas origin-bottom", aktif ? "scale-125" : "group-hover:-translate-y-1")}>
                {p && tampil ? <StatusPin status={p.status_kepatuhan} className="jatuh" /> : <span className="block h-10" />}
              </span>
              <span className="relative -mt-1 block w-full">
                <span aria-hidden className={cn("absolute -inset-x-[4%] bottom-[-7%] h-[26%] rounded-[50%] border-2 border-accent bg-accent/20 transition-[opacity,scale] duration-base", aktif ? "opacity-100" : "scale-75 opacity-0")} />
                <Bangunan jenis={c.jenis} className="relative w-full" />
              </span>
              <span className={cn("mt-1.5 rounded-full px-2.5 py-1 text-[12.500px] leading-none font-medium whitespace-nowrap transition-colors duration-base md:text-label-s md:leading-none", aktif ? "bg-inverse text-ink-inverse" : "bg-[#0b1728]/78 text-ink group-hover:bg-[#0b1728]")}>{c.nama}</span>
            </button>
          );
        })}
      </div>

      <PadiMalam className="pointer-events-none absolute inset-x-0 bottom-0 h-[150px]" />

      {/* wadahnya selebar halaman dan menutupi bangunan, jadi hanya kartunya yang menerima ketukan */}
      <div className="pointer-events-none absolute inset-x-0 bottom-20 mx-auto max-w-[1280px] px-3 sm:px-8 md:bottom-[124px]">
        <div aria-live="polite" className="kotak melayang pointer-events-auto flex min-h-[292px] flex-col justify-between gap-5 rounded-[24px] p-5 sm:max-w-[400px] md:min-h-[294px] lg:min-h-[350px] lg:max-w-[320px] xl:min-h-[294px] xl:max-w-[400px] md:p-6">
          {dekat ? <KartuTanah id={pilih} semua={ID_CONTOH} /> : <Kerangka baris={3} />}
          <div className="grid grid-cols-2 gap-2.5">
            <TautanTombol href={`/peta?proyek=${pilih.replace("proyek-", "")}`} varian="secondary" ikon={null} className="h-12 px-2">
              Lihat alasannya
            </TautanTombol>
            <TautanTombol href="/peta" ikon={null} className="h-12 px-2">
              Cek tanah lain
            </TautanTombol>
          </div>
        </div>
      </div>
    </section>
  );
}
