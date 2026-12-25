"use client";

import { animate, motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useEffect, useRef } from "react";
import { angka } from "@/lib/format";
import { cn } from "@/lib/utils";

// Gerak kecil yang butuh JS. Reveal saat scroll ada di CSS (.muncul-gulir) supaya ringan.

/** Angka yang menghitung naik saat pertama terlihat, lalu bergerak halus tiap nilainya berubah */
export function AngkaNaik({
  nilai,
  desimal = 0,
  durasi = 1.1,
  className,
}: {
  nilai: number;
  desimal?: number;
  durasi?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const terlihat = useInView(ref, { once: true, amount: 0.6 });
  const diam = useReducedMotion();
  const lalu = useRef(0);
  const fmt = (v: number) => angka(v, desimal);

  useEffect(() => {
    const el = ref.current;
    if (!el || !terlihat) return;
    if (diam) {
      el.textContent = fmt(nilai);
      lalu.current = nilai;
      return;
    }
    const kendali = animate(lalu.current, nilai, {
      duration: lalu.current === 0 ? durasi : 0.45,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (v) => {
        el.textContent = fmt(v);
      },
    });
    lalu.current = nilai;
    return () => kendali.stop();
    // fmt hanya bergantung pada desimal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nilai, terlihat, diam, durasi, desimal]);

  // teks awal = nilai akhir supaya pembaca layar & tanpa-JS tetap benar; diganti 0 saat animasi mulai
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {fmt(nilai)}
    </span>
  );
}

/** Pasang isi (mis. grafik Recharts) baru saat terlihat, supaya animasi gambarnya kelihatan */
export function SaatTampak({ children, className, tinggi }: { children: React.ReactNode; className?: string; tinggi?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const terlihat = useInView(ref, { once: true, amount: 0.3 });
  return (
    <div ref={ref} className={className} style={tinggi ? { minHeight: tinggi } : undefined}>
      {terlihat ? children : null}
    </div>
  );
}

/** Garis tipis di bawah header: seberapa jauh halaman sudah dibaca */
export function ProgresBaca() {
  const { scrollYProgress } = useScroll();
  const skala = useSpring(scrollYProgress, { stiffness: 220, damping: 32, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX: skala }}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-[#6ccbcf]/0 via-[#6ccbcf] to-[#c9f0e4]"
    />
  );
}
