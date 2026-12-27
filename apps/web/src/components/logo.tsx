"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Logo IndraMaju. Berkas aslinya di public/merek: logo.svg (diam) dan logo-animasi.svg (petak, sungai, dan daun bergerak).
// Tiap putar ulang memakai alamat blob baru, karena browser menyatukan waktu animasi untuk gambar beralamat sama.

const DIAM = "/merek/logo.svg";
const GERAK = "/merek/logo-animasi.svg";
const RASIO = { width: 1690, height: 590 };

let berkas: Promise<Blob> | null = null;
const ambil = () =>
  (berkas ??= fetch(GERAK)
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("logo"))))
    .then((b) => new Blob([b], { type: "image/svg+xml" }))
    .catch((e: unknown) => {
      berkas = null;
      throw e;
    }));

const gerakDikurangi = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function usePutar() {
  const [src, setSrc] = useState<string | null>(null);
  const alamat = useRef<string | null>(null);
  const lepas = () => {
    if (alamat.current) URL.revokeObjectURL(alamat.current);
    alamat.current = null;
  };
  useEffect(() => lepas, []);
  const putar = useCallback(() => {
    if (gerakDikurangi()) return;
    ambil()
      .then((b) => {
        const baru = URL.createObjectURL(b);
        const lama = alamat.current;
        alamat.current = baru;
        setSrc(baru);
        if (lama) setTimeout(() => URL.revokeObjectURL(lama), 1000);
      })
      .catch(() => {});
  }, []);
  const henti = useCallback(() => setSrc(null), []);
  return { src, putar, henti };
}

/** Logo kecil di bilah menu: diam, bergerak saat disorot. */
export function Logo({ className }: { className?: string }) {
  const { src, putar, henti } = usePutar();
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG beranimasi, tidak perlu dioptimalkan
    <img src={src ?? DIAM} alt="IndraMaju" {...RASIO} onPointerEnter={putar} onPointerLeave={henti} className={cn("h-11 w-auto", className)} />
  );
}

/** Logo besar di hero: tumbuh saat halaman dibuka, tumbuh lagi saat disorot, diketuk, atau ditekan Enter. */
export function LogoHidup({ className }: { className?: string }) {
  const { src, putar } = usePutar();
  const terakhir = useRef(0);
  return (
    <button
      type="button"
      onClick={putar}
      onPointerEnter={(e) => {
        // tunggu tumbuhnya selesai dulu, supaya tidak berkedip saat kursor keluar masuk
        if (e.pointerType !== "mouse" || e.timeStamp - terakhir.current < 4000 || e.timeStamp < 4000) return;
        terakhir.current = e.timeStamp;
        putar();
      }}
      aria-label="IndraMaju, putar ulang animasi logo"
      className={cn("block rounded-md", className)}
    >
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={DIAM} />
        <img src={src ?? GERAK} alt="" {...RASIO} fetchPriority="high" className="h-auto w-full" />
      </picture>
    </button>
  );
}
