"use client";

import { hitungSawahHilang, orangPerHa } from "@indramaju/engine";
import { useEffect, useId, useRef, useState } from "react";
import { angka } from "@/lib/format";
import { AngkaNaik } from "../app/gerak";
import { Tombol } from "../tombol";
import { Geser } from "../ui/geser";

const MAKS = 12;
// sedikit jeda di awal dan akhir supaya keadaan utuh dan habis sempat dilihat
const AWAL = 0.1;
const AKHIR = 0.86;

/**
 * Adegan 2: digulir, petak berubah jadi atap satu per satu dan hitungan orangnya naik.
 * Penggeser memutar adegan yang sama; ia memindahkan gulir, jadi keduanya tidak pernah berselisih.
 */
export function SawahJadiAtap({ onBagian }: { onBagian: (bagian: number) => void }) {
  const id = useId();
  const ref = useRef<HTMLElement>(null);
  const [ha, setHa] = useState(0);
  const [pulih, setPulih] = useState(false);
  const tampil = pulih ? 0 : ha;
  const orang = tampil === 0 ? Math.round(orangPerHa()) : hitungSawahHilang(tampil).orang;

  useEffect(() => onBagian(tampil / MAKS), [onBagian, tampil]);

  useEffect(() => {
    const el = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const baca = () => {
      raf = 0;
      const jalan = el.offsetHeight - window.innerHeight;
      const p = -el.getBoundingClientRect().top / jalan;
      const b = Math.min(1, Math.max(0, (p - AWAL) / (AKHIR - AWAL)));
      const baru = Math.round(b * MAKS * 2) / 2;
      setHa(baru);
      if (baru < MAKS - 1) setPulih(false);
    };
    const gulir = () => (raf ||= requestAnimationFrame(baca));
    baca();
    window.addEventListener("scroll", gulir, { passive: true });
    window.addEventListener("resize", gulir);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", gulir);
      window.removeEventListener("resize", gulir);
    };
  }, []);

  const geser = (v: number) => {
    const el = ref.current!;
    const jalan = el.offsetHeight - window.innerHeight;
    setPulih(false);
    if (jalan < 80) return setHa(v);
    const atas = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: atas + (AWAL + (v / MAKS) * (AKHIR - AWAL)) * jalan, behavior: "instant" });
  };

  return (
    <section ref={ref} id="masalah" aria-labelledby="judul-masalah" className="relative h-[280svh] motion-reduce:h-auto">
      <div className="sticky top-0 flex min-h-[600px] flex-col justify-end [height:100svh]">
        <div className="mx-auto w-full max-w-[1280px] px-3 pb-24 sm:px-8 lg:pb-10">
          {/* angka dan penggesernya satu kotak: yang digeser dan akibatnya terbaca bareng */}
          <div className="kotak melayang w-full rounded-[28px] px-5 pt-6 pb-4 sm:max-w-[500px] sm:px-8 sm:pt-8 sm:pb-6">
            <h2 id="judul-masalah" className="flex flex-col">
              <span className="text-body-m font-medium text-ink-2">Kenapa sawah perlu dijaga</span>
              {/* geseran kecil ke kiri meratakan sisi angkanya dengan tulisan di bawahnya */}
              <AngkaNaik nilai={orang} className="judul mt-2 -ml-[0.055em] w-fit text-[clamp(76px,8vw,112px)] leading-none tracking-[-0.05em] text-accent-ink" />
              <span className="mt-1 min-h-[2.6em] text-[19px] leading-[1.3] font-medium tracking-[-0.018em] text-pretty text-ink sm:text-[22px]">
                {tampil === 0 ? "orang bisa makan setahun dari 1\u00a0hektare sawah di Indramayu." : `orang kehilangan beras setahun kalau ${angka(tampil)}\u00a0hektare sawah dibangun.`}
              </span>
            </h2>
            <div className="mt-5 flex min-h-11 items-center justify-between gap-4 border-t border-line pt-3">
              <label htmlFor={id} className="text-label-m text-ink">
                {pulih ? "Aslinya sulit dikembalikan" : "Geser untuk membangun"}
              </label>
              {tampil >= MAKS ? (
                <Tombol ikon={null} className="h-10 px-4" onClick={() => setPulih(true)}>
                  Kembalikan sawah
                </Tombol>
              ) : (
                <span className="text-data-l font-semibold whitespace-nowrap tabular-nums text-ink">{angka(tampil)} ha</span>
              )}
            </div>
            <Geser id={id} min={0} max={MAKS} step={0.5} value={tampil} onUbah={geser} aria-valuetext={`${angka(tampil)} hektare`} className="mt-1.5" />
            <p className="text-label-s font-normal text-ink-3">Angka perkiraan dari rata-rata panen Kabupaten Indramayu 2025.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
