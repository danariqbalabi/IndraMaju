"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

// Judul yang "menyala" kata demi kata mengikuti scroll: redup saat baru masuk layar,
// terang penuh saat mencapai ~sepertiga atas. Bagian kedua menyala ke warna aksen.
// Reduced motion: langsung terang.

type Bagian = { teks: string; warna: string };

export function JudulTerungkap({ id, bagian, className }: { id?: string; bagian: Bagian[]; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const kurangiGerak = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "start 0.38"] });

  const kata = bagian.flatMap((b) => b.teks.split(" ").map((k) => ({ k, warna: b.warna })));
  const n = kata.length;

  return (
    <h2 ref={ref} id={id} className={className} aria-label={bagian.map((b) => b.teks).join(" ")}>
      {kata.map((w, i) => (
        <span key={i} aria-hidden>
          <Kata kemajuan={scrollYProgress} mulai={i / n} selesai={Math.min(1, (i + 2.5) / n)} warna={w.warna} statis={kurangiGerak}>
            {w.k}
          </Kata>
          {i < n - 1 ? " " : null}
        </span>
      ))}
    </h2>
  );
}

function Kata({
  kemajuan,
  mulai,
  selesai,
  warna,
  statis,
  children,
}: {
  kemajuan: MotionValue<number>;
  mulai: number;
  selesai: number;
  warna: string;
  statis: boolean;
  children: string;
}) {
  const opacity = useTransform(kemajuan, [mulai, selesai], [0.13, 1]);
  const blur = useTransform(kemajuan, [mulai, selesai], ["blur(3px)", "blur(0px)"]);
  return (
    <motion.span className="inline-block" style={{ color: warna, opacity: statis ? 1 : opacity, filter: statis ? "none" : blur }}>
      {children}
    </motion.span>
  );
}
