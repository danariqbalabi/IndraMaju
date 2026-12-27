"use client";

import type { Peran } from "@indramaju/engine/types";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "../ikon";
import { usePeran } from "../peran";
import { TautanTombol } from "../tombol";

// Adegan 4: satu kasus berputar di tangan tiga peran. Roda peran di kiri, laptop dan HP-nya di kanan.
// Semua layar mengikuti Kasus A. Tangkapan aplikasi yang sebenarnya (public/layar); kalau diambil ulang, ganti nama
// berkasnya, sebab gambar lama disimpan cache menurut nama.
// Dikembangkan dari FeatureCarousel; geraknya memakai transisi CSS supaya tidak menambah pustaka.

type Isi = { peran: Peran; nama: string; ket: string; href: string; ajakan: string; ikon: NamaIkon; rona: string; /** fitur di tiap layar: [berkas di public/layar, keterangan] */ laptop: [string, string]; hp: [string, string] };
const ISI: Isi[] = [
  { peran: "warga", nama: "Warga", ket: "Cek tanah dan laporkan bangunan yang mencurigakan.", href: "/peta?proyek=a", ajakan: "Coba sebagai warga", ikon: "map-pin", rona: "#2f86b8", laptop: ["warga-cek-tanah-2", "hasil cek tanah di peta"], hp: ["warga-kirim-lapor-2", "formulir lapor"] },
  { peran: "dinas", nama: "Dinas", ket: "Periksa laporan warga dan beri keputusan.", href: "/portal", ajakan: "Coba sebagai dinas", ikon: "shield-check", rona: "#b98a1f", laptop: ["dinas-laporan-2", "daftar laporan"], hp: ["dinas-putuskan-2", "keputusan atas laporan"] },
  { peran: "pengembang", nama: "Pengembang", ket: "Jawab laporan soal proyekmu dan kirim buktinya.", href: "/portal", ajakan: "Coba sebagai pengembang", ikon: "upload", rona: "#5f8f3d", laptop: ["pengembang-jawab-2", "formulir jawaban"], hp: ["pengembang-lihat-temuan-2", "temuan yang harus dijawab"] },
];
const N = ISI.length;
const JEDA = 4500;
const TINGGI = 76;
const sisa = (n: number) => ((n % N) + N) % N;

/** baris tombol papan ketik, digambar mengikuti sudut pandang alasnya */
const TOMBOL = [0, 1, 2, 3].flatMap((r) => {
  const y = 9 + r * 11.5;
  const lebar = 700 + r * 26;
  const n = [14, 13, 12, 11][r]!;
  return Array.from({ length: n }, (_, i) => ({ x: 500 - lebar / 2 + (i * lebar) / n + 3, y, w: lebar / n - 6, h: 8 + r * 0.4 }));
});

function Laptop({ isi, aktif }: { isi: Isi; aktif: boolean }) {
  return (
    <div className="relative w-full">
      <div className="tepi-kaca relative mx-[7%] rounded-t-[clamp(10px,1.500vw,20px)] bg-[#060d18] px-[1.300%] pt-[1.900%] pb-[1.500%]">
        <span className="absolute top-[0.900%] left-1/2 size-[clamp(2px,0.350vw,5px)] -translate-x-1/2 rounded-full bg-[#33475f]" />
        <div className="relative aspect-[16/10] overflow-hidden rounded-[clamp(3px,0.500vw,7px)] bg-canvas">
          <Image src={`/layar/${isi.laptop[0]}.webp`} alt={aktif ? `${isi.nama}: ${isi.laptop[1]}` : ""} fill sizes="(min-width: 1024px) 620px, 78vw" className="object-cover object-top" />
          <span className="absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/.1),rgb(255_255_255/.02)_26%,transparent_26.500%)]" />
        </div>
      </div>
      {/* alas dengan papan ketik, dilihat sedikit dari atas */}
      <svg aria-hidden viewBox="0 0 1000 112" className="block w-full drop-shadow-[0_26px_26px_rgb(3_9_18/.7)]">
        <defs>
          <linearGradient id={`alas-${isi.peran}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6f8299" />
            <stop offset="1" stopColor="#c3cfdb" />
          </linearGradient>
          <linearGradient id={`bibir-${isi.peran}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e4ebf2" />
            <stop offset="0.300" stopColor="#94a5b8" />
            <stop offset="1" stopColor="#4a5d74" />
          </linearGradient>
        </defs>
        <path d="M70 0H930L996 94H4Z" fill={`url(#alas-${isi.peran})`} />
        <path d="M70 0H930L933 4H67Z" fill="#26384d" />
        {TOMBOL.map((k) => (
          <rect key={`${k.x}-${k.y}`} x={k.x} y={k.y} width={k.w} height={k.h} rx="2" fill="#1b2b3e" />
        ))}
        <path d="M392 61H608L618 88H382Z" fill="#a9b8c7" stroke="#8597aa" strokeWidth="1" />
        <path d="M2 94H998Q1000 110 978 112H22Q0 110 2 94Z" fill={`url(#bibir-${isi.peran})`} />
        <path d="M430 94H570Q568 101 558 101H442Q432 101 430 94Z" fill="#5b6e85" />
      </svg>
    </div>
  );
}

function Hp({ isi, aktif }: { isi: Isi; aktif: boolean }) {
  return (
    <div className="tepi-kaca relative rounded-[clamp(15px,2.200vw,32px)] bg-[#060d18] p-[4.500%] shadow-[0_30px_50px_-16px_rgb(3_9_18/.95)]">
      <div className="relative aspect-[375/780] overflow-hidden rounded-[clamp(12px,1.800vw,26px)] bg-canvas">
        <Image src={`/layar/${isi.hp[0]}.webp`} alt={aktif ? `${isi.nama}: ${isi.hp[1]}` : ""} fill sizes="(min-width: 1024px) 180px, 22vw" className="object-cover object-top" />
        <span className="absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/.12),rgb(255_255_255/.02)_30%,transparent_30.500%)]" />
      </div>
    </div>
  );
}

/** d: -1 sudah lewat, 0 tampil, 1 berikutnya. Yang masuk datang dari kanan, HP-nya menyusul dari bawah; yang keluar pergi ke kiri. */
function gerakAlat(d: number, hp: boolean): React.CSSProperties {
  if (d === 0) return { transform: "none", opacity: 1, transitionDelay: hp ? "260ms" : "120ms" };
  return {
    transform: hp ? `translate3d(${d * 60}%, ${d > 0 ? 34 : 8}%, 0) rotate(${d * 9}deg) scale(.86)` : `translate3d(${d * 34}%, 0, 0) rotateY(${d * -32}deg) scale(.88)`,
    opacity: 0,
    transitionDelay: hp ? "0ms" : "50ms",
  };
}
const geserAlat = (d: number) => cn("will-change-transform transition-[transform,opacity]", d === 0 ? "duration-[900ms] ease-pegas" : "duration-[380ms] ease-out");

export function TigaPeran() {
  const { setPeran } = usePeran();
  /** terus bertambah atau berkurang; peran yang tampil = sisa baginya */
  const [langkah, setLangkah] = useState(0);
  const [jeda, setJeda] = useState(false);
  const [terlihat, setTerlihat] = useState(false);
  /** sekali dipilih sendiri, tidak berputar otomatis lagi */
  const [dipegang, setDipegang] = useState(false);
  const panggung = useRef<HTMLDivElement>(null);
  const mulaiX = useRef<number | null>(null);
  const pilih = sisa(langkah);
  const isi = ISI[pilih]!;

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => setTerlihat(!!e?.isIntersecting),
      { threshold: 0.35 },
    );
    io.observe(panggung.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (jeda || dipegang || !terlihat || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => !document.hidden && setLangkah((l) => l + 1), JEDA);
    return () => clearInterval(t);
  }, [dipegang, jeda, terlihat]);

  const ke = useCallback((l: number) => {
    setDipegang(true);
    setLangkah(l);
  }, []);

  return (
    <section id="peran" aria-labelledby="judul-peran" className="relative overflow-x-clip py-20 md:py-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div
          ref={panggung}
          onPointerEnter={(e) => e.pointerType === "mouse" && setJeda(true)}
          onPointerLeave={() => setJeda(false)}
          onFocus={() => setJeda(true)}
          onBlur={() => setJeda(false)}
          className="tepi-kaca relative grid grid-cols-1 overflow-hidden rounded-[32px] bg-white/3 shadow-[0_50px_100px_-50px_rgb(3_9_18/.9)] lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)] lg:rounded-[56px]"
        >
          {/* satu lapis warna per peran, bergantian lewat opasitas saja */}
          {ISI.map((x, i) => (
            <span
              key={x.peran}
              aria-hidden
              className={cn("absolute inset-0 transition-opacity duration-1000 bg-[radial-gradient(90%_110%_at_0%_0%,rgb(255_255_255/.16),transparent_45%),radial-gradient(75%_130%_at_-6%_40%,color-mix(in_oklab,var(--rona)_80%,transparent),transparent),radial-gradient(60%_70%_at_74%_40%,color-mix(in_oklab,var(--rona)_30%,transparent),transparent)]", i !== pilih && "opacity-0")}
              style={{ "--rona": x.rona } as React.CSSProperties}
            />
          ))}
          {/* roda peran */}
          <div className="relative z-10 flex flex-col lg:min-h-[640px]">
            <EtongPudar />
            <h2 id="judul-peran" className="judul relative px-7 pt-9 text-[clamp(32px,3.200vw,44px)] leading-[1.1] tracking-[-0.035em] text-ink sm:px-12 lg:pt-14 lg:pl-14">
              Untuk warga,
              <br />
              dinas, dan
              <br />
              pengembang
            </h2>
            <div role="group" aria-label="Lihat sebagai" className="relative min-h-[230px] flex-1 [mask-image:linear-gradient(transparent,#000_24%,#000_76%,transparent)]">
              {[-2, -1, 0, 1, 2].map((d) => {
                const l = langkah + d;
                const x = ISI[sisa(l)]!;
                return (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={Math.abs(d) < 2 ? d === 0 : undefined}
                    aria-hidden={Math.abs(d) === 2 || undefined}
                    tabIndex={Math.abs(d) === 2 ? -1 : undefined}
                    onClick={() => ke(l)}
                    className={cn(
                      "absolute top-1/2 left-7 -mt-[29px] origin-left flex h-[58px] items-center gap-3.5 rounded-full pr-8 pl-6 text-[17px] font-semibold tracking-[-0.015em] whitespace-nowrap transition-[translate,opacity,scale,color] duration-700 ease-pegas sm:left-12 lg:left-14 lg:text-[19px]",
                      d === 0 ? "kaca-gading text-ink-inverse" : "text-ink hover:text-white",
                    )}
                    style={{ translate: `0 ${d * TINGGI}px`, opacity: [1, 0.62, 0][Math.abs(d)], scale: [1, 0.9, 0.8][Math.abs(d)] }}
                  >
                    <Ikon nama={x.ikon} ukuran={22} />
                    {x.nama}
                  </button>
                );
              })}
            </div>
          </div>

          {/* laptop dan HP */}
          <div
            className="relative flex touch-pan-y flex-col justify-center gap-8 px-6 pt-4 pb-10 sm:px-12 lg:px-14 lg:py-14"
            onPointerDown={(e) => (mulaiX.current = e.pointerType === "mouse" ? null : e.clientX)}
            onPointerUp={(e) => {
              const dx = mulaiX.current === null ? 0 : e.clientX - mulaiX.current;
              mulaiX.current = null;
              if (Math.abs(dx) > 40) ke(langkah + (dx < 0 ? 1 : -1));
            }}
          >
            <div className="grid grid-cols-1">
              {ISI.map((x, i) => {
                const d = sisa(i - pilih + 1) - 1; // -1 sebelum, 0 aktif, 1 sesudah
                return (
                  <div key={x.peran} aria-hidden={d !== 0} className={cn("relative pr-[2%] pb-[3%] [grid-area:1/1] [perspective:1800px]", d === 0 ? "z-10" : "pointer-events-none")}>
                    <div className={geserAlat(d)} style={gerakAlat(d, false)}>
                      <Laptop isi={x} aktif={d === 0} />
                    </div>
                    <div className={cn("absolute right-0 bottom-0 w-[23%]", geserAlat(d))} style={gerakAlat(d, true)}>
                      <Hp isi={x} aktif={d === 0} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
              <p key={pilih} aria-live={dipegang ? "polite" : "off"} className="berurut text-[17px] leading-[1.35] font-medium tracking-[-0.015em] text-ink md:text-[19px]">
                <span className="block">{isi.ket}</span>
              </p>
              <TautanTombol href={isi.href} ikon={null} onClick={() => setPeran(isi.peran)} className="h-12 px-6 text-body-m">
                {isi.ajakan}
              </TautanTombol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** ikan etong di antara ombak, mengikuti ragam batik pesisir Paoman; samar di balik roda peran */
function EtongPudar() {
  return (
    <svg aria-hidden className="absolute inset-0 size-full opacity-16 [mask-image:radial-gradient(80%_70%_at_35%_50%,#000,transparent)]">
      <defs>
        <pattern id="etong" width="132" height="84" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
          <g fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">
            <path d="M0 9c11 0 11-6 22-6s11 6 22 6 11-6 22-6 11 6 22 6 11-6 22-6 11 6 22 6" />
            <path d="M18 46c9-15 38-17 52-3l16-11c-3 9-3 19 0 28L70 49c-14 14-43 12-52-3Z" />
            <path d="M34 36c4 6 4 14 0 20M44 33.500c5 8 5 17 0 25M54 35c4 7 4 15 0 22" />
          </g>
          <g fill="#fff">
            <circle cx="26.500" cy="43.500" r="2" />
            <circle cx="109" cy="46" r="2.200" />
            <circle cx="109" cy="35" r="1.500" />
            <circle cx="109" cy="57" r="1.500" />
            <circle cx="99" cy="46" r="1.500" />
            <circle cx="119" cy="46" r="1.500" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#etong)" />
    </svg>
  );
}
