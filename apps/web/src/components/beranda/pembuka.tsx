"use client";

import { useEffect, useState } from "react";
import { KisiSawah } from "../sawah/kisi-sawah";
import { SawahJadiAtap } from "./sawah-jadi-atap";

/**
 * Adegan 1 dan 2 berbagi satu hamparan yang diam di belakang isi. Digulir, tanah kosongnya tertanam penuh,
 * lalu petaknya berubah jadi permukiman. Karena hamparannya satu, tidak ada sambungan di antaranya.
 */
export function Pembuka({ children }: { children: React.ReactNode }) {
  const [penuh, setPenuh] = useState(0);
  const [bagian, setBagian] = useState(0);

  useEffect(() => {
    // selesai tertanam sebelum adegan 2 mulai menghitung
    const baca = () => setPenuh(Math.round(Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.8))) * 24) / 24);
    baca();
    window.addEventListener("scroll", baca, { passive: true });
    return () => window.removeEventListener("scroll", baca);
  }, []);

  return (
    <div className="relative isolate overflow-x-clip">
      <div className="absolute inset-0 -z-10">
        <div className="sticky top-0 [height:100svh]">
          {/* sepertiga di bawah layar memudar, baru terlihat saat hamparannya ikut bergulir pergi */}
          <KisiSawah pola="hero" benih={12} penuh={penuh} bagianAtap={bagian} hindar="" denyut={3} larut={{ bawah: 0.3 }} className="bottom-auto h-[134%]" />
        </div>
      </div>
      {children}
      <SawahJadiAtap onBagian={setBagian} />
    </div>
  );
}
