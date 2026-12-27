"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";

// Penggeser: ranting dengan sebutir mangga yang menggantung. Mangganya menyusul tangan dengan pegas dan
// berayun karena lembamnya sendiri. Yang bekerja tetap <input type="range"> bawaan (papan ketik, pembaca layar,
// sentuh); ia bening dan menutupi seluruh gambar, jadi mangganya sendiri bisa dipegang.

type Props = Omit<ComponentProps<"input">, "type" | "onChange" | "value"> & { min: number; max: number; value: number; onUbah: (v: number) => void };

const TANGKAI = "M32 2C31.500 7 31.500 11 33 17";
const BADAN = "M33 16C46 14.500 56 26 55.500 42 55 60 44 76.500 30 77.500 17 78 8.500 65.500 8.500 50 8.500 33 18.500 17 33 16Z";

export function Geser({ min, max, value, onUbah, className = "", ...rest }: Props) {
  const id = useId();
  const p = (value - min) / (max - min);
  const [awal] = useState(p);
  const jalur = useRef<HTMLDivElement>(null);
  const isi = useRef<HTMLDivElement>(null);
  const letak = useRef<HTMLDivElement>(null);
  const buah = useRef<SVGSVGElement>(null);
  const daun = useRef<SVGGElement>(null);
  const tuju = useRef(p);
  const bangun = useRef<() => void>(() => {});

  useEffect(() => {
    tuju.current = p;
    bangun.current();
  }, [p]);

  useEffect(() => {
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)");
    let x = tuju.current;
    let v = 0; // jalur per detik
    let sudut = 0; // radian
    let putar = 0;
    let raf = 0;
    let lalu = 0;
    const pasang = () => {
      letak.current!.style.transform = `translateX(${(x * 100).toFixed(3)}%)`;
      isi.current!.style.transform = `translateX(${((x - 1) * 100).toFixed(3)}%)`;
      buah.current!.style.transform = `rotate(${sudut.toFixed(4)}rad)`;
      daun.current!.style.transform = `rotate(${(sudut * 0.5 - putar * 0.018).toFixed(4)}rad)`;
    };
    const langkah = (kini: number) => {
      raf = 0;
      const w = jalur.current!.clientWidth || 1;
      const n = 4;
      const dt = Math.min(0.034, lalu ? (kini - lalu) / 1000 : 0.016) / n;
      lalu = kini;
      for (let i = 0; i < n; i++) {
        const a = 420 * (tuju.current - x) - 34 * v;
        v += a * dt;
        x += v * dt;
        // bandul: digeser ke kanan, buahnya tertinggal ke kiri
        const dorong = Math.max(-95, Math.min(95, a * w * 0.0125));
        putar += (-95 * Math.sin(sudut) - 3.2 * putar + dorong) * dt;
        sudut = Math.max(-0.85, Math.min(0.85, sudut + putar * dt));
      }
      const diam = Math.abs(tuju.current - x) < 0.0003 && Math.abs(v) < 0.002 && Math.abs(sudut) < 0.004 && Math.abs(putar) < 0.03;
      if (diam) {
        x = tuju.current;
        v = sudut = putar = lalu = 0;
      } else raf = requestAnimationFrame(langkah);
      pasang();
    };
    bangun.current = () => {
      if (!tenang.matches) return void (raf ||= requestAnimationFrame(langkah));
      x = tuju.current;
      pasang();
    };
    pasang();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`relative h-[86px] touch-pan-y select-none ${className}`}>
      <input
        {...rest}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onUbah(Number(e.target.value))}
        className="geser peer absolute inset-0 z-10 size-full cursor-grab opacity-0 active:cursor-grabbing"
      />
      {/* ranting */}
      <div aria-hidden className="absolute inset-x-0 top-2 h-2.5 overflow-hidden rounded-full bg-[#081220]/70 shadow-[inset_0_1px_3px_rgb(0_0_0/.7),0_1px_0_rgb(255_255_255/.14)]">
        <div className="absolute inset-x-[22px] inset-y-0">
          <div ref={isi} className="absolute inset-0" style={{ transform: `translateX(${(awal - 1) * 100}%)` }}>
            <div className="absolute inset-y-0 right-0 -left-[22px] rounded-full bg-[linear-gradient(#ffe08a,#fdc130_45%,#d99412)]" />
          </div>
        </div>
      </div>
      <div ref={jalur} aria-hidden className="absolute inset-x-[22px] top-[13px] h-0">
        <div ref={letak} className="h-0 w-full" style={{ transform: `translateX(${awal * 100}%)` }}>
          <svg ref={buah} viewBox="0 0 64 82" className="absolute -top-px -left-[24px] w-[48px] origin-[50%_2.500%] overflow-visible will-change-transform">
            <defs>
              <radialGradient id={`${id}k`} cx="0.36" cy="0.34" r="0.78">
                <stop offset="0" stopColor="#ffe791" />
                <stop offset="0.420" stopColor="#fdc130" />
                <stop offset="0.780" stopColor="#f29a22" />
                <stop offset="1" stopColor="#c9691a" />
              </radialGradient>
              <radialGradient id={`${id}m`} cx="0.82" cy="0.2" r="0.62">
                <stop offset="0" stopColor="#e4502e" stopOpacity="0.75" />
                <stop offset="1" stopColor="#e4502e" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${id}h`} cx="0.4" cy="0" r="0.42">
                <stop offset="0" stopColor="#7fa53a" stopOpacity="0.8" />
                <stop offset="1" stopColor="#7fa53a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${id}d`} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#4c7a2c" />
                <stop offset="1" stopColor="#a3c94d" />
              </linearGradient>
              {/* kilap dan bayangan dari gradien, bukan filter blur, supaya ayunannya ringan */}
              <radialGradient id={`${id}p`}>
                <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
                <stop offset="0.450" stopColor="#fff" stopOpacity="0.4" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${id}s`}>
                <stop offset="0" stopColor="#030912" stopOpacity="0.5" />
                <stop offset="1" stopColor="#030912" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="33" cy="78.500" rx="21" ry="6" fill={`url(#${id}s)`} />
            <path d={TANGKAI} fill="none" stroke="#6b4a26" strokeWidth="3" strokeLinecap="round" />
            <path d={BADAN} fill={`url(#${id}k)`} />
            <path d={BADAN} fill={`url(#${id}m)`} />
            <path d={BADAN} fill={`url(#${id}h)`} />
            <ellipse cx="22.500" cy="37" rx="7.500" ry="15" transform="rotate(24 22.500 37)" fill={`url(#${id}p)`} />
            <path d="M50 53C47 64 39.500 72 31 74" fill="none" stroke="#ffd98a" strokeWidth="1.600" strokeLinecap="round" opacity="0.6" />
            <g fill="#a85a12" opacity="0.4">
              <circle cx="37" cy="45" r="0.800" />
              <circle cx="31" cy="56" r="0.700" />
              <circle cx="43" cy="56" r="0.800" />
              <circle cx="36" cy="65" r="0.700" />
              <circle cx="44" cy="37" r="0.700" />
            </g>
            <g ref={daun} style={{ transformOrigin: "33px 14px", transformBox: "view-box" }}>
              <path d="M33 14C37 4 49 0 62 4.500 57.500 15 45 20 33 14Z" fill={`url(#${id}d)`} />
              <path d="M35 13.500C43 12 51 9 59 5.500" fill="none" stroke="#e3f0a8" strokeWidth="0.900" opacity="0.6" />
            </g>
          </svg>
          {/* simpul tempat buahnya terikat: ini letak nilainya yang tepat */}
          <span className="absolute -top-[9px] -left-[9px] size-[18px] rounded-full bg-[radial-gradient(circle_at_35%_28%,#fff,#f0e3c0_55%,#b9a273)] shadow-[0_2px_6px_rgb(3_9_18/.7)]" />
        </div>
      </div>
      <span aria-hidden className="pointer-events-none absolute -inset-x-2 -top-2 bottom-0 rounded-2xl peer-focus-visible:outline-2 peer-focus-visible:outline-focus" />
    </div>
  );
}
