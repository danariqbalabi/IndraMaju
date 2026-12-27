"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { larutkan } from "./kisi";
import { Lukisan } from "./lukis";

// Hamparan sawah dari pematang, untuk adegan penutup. Sawah dari atas ada di kisi-sawah.tsx.
// Berhenti saat tidak terlihat; langsung ke keadaan akhir kalau pengguna memilih gerak dikurangi.

export function Hamparan({
  bagianAtap,
  benih = 7,
  interaktif = false,
  cakrawala = 0.34,
  matahari = 0.7,
  tanpaMatahari = false,
  className,
}: {
  /** 0 = semua sawah, 1 = semua atap */
  bagianAtap: number;
  benih?: number;
  /** padi merunduk menjauhi kursor; di HP ketukan membuat riak */
  interaktif?: boolean;
  /** tinggi garis cakrawala, bagian dari tinggi gambar */
  cakrawala?: number;
  /** letak matahari dan titik hilang, bagian dari lebar gambar */
  matahari?: number;
  /** mangganya digambar pemanggil, mis. supaya bisa terbenam */
  tanpaMatahari?: boolean;
  className?: string;
}) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const bagian = useRef(bagianAtap);
  const minta = useRef<() => void>(() => {});

  useEffect(() => {
    bagian.current = bagianAtap;
    minta.current();
  }, [bagianAtap]);

  useEffect(() => {
    const el = kanvas.current!;
    const c = el.getContext("2d")!;
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lukisan: Lukisan | null = null;
    let terlihat = false;
    let raf = 0;
    let lalu = 0;
    let kursor: [number, number] | null = null;
    // perangkat yang tidak sanggup tiap bingkai: angin digambar selang satu, supaya gulir tetap halus
    let rata = 16;
    let rafLalu = 0;
    let hemat = false;
    let bergerak = true;
    let lompat = false;
    let riak: { x: number; y: number; t: number } | null = null;

    const gambar = (kini: number) => {
      raf = 0;
      if (!lukisan) return;
      const diam = tenang.matches;
      if (rafLalu) rata += (Math.min(kini - rafLalu, 80) - rata) * 0.05;
      rafLalu = kini;
      if (rata > 19.5) hemat = true;
      lompat = hemat && !bergerak && !lompat;
      if (lompat && !diam) {
        raf = requestAnimationFrame(gambar);
        return;
      }
      lukisan.atur(bagian.current, kini, diam);
      bergerak = lukisan.bingkai(c, kini, lalu ? Math.min(kini - lalu, 50) : 16, { angin: !diam, kursor: diam ? null : kursor, riak });
      // langit dan pematang terdepan larut ke latar halaman
      c.setTransform(1, 0, 0, 1, 0, 0);
      larutkan(c, el.width, el.height, { atas: 0.38, bawah: 0.26 });
      lalu = kini;
      if (terlihat && !diam) raf = requestAnimationFrame(gambar);
    };
    const jalan = () => {
      if (!raf && terlihat) {
        lalu = 0;
        rafLalu = 0;
        bergerak = true;
        raf = requestAnimationFrame(gambar);
      }
    };
    minta.current = jalan;

    const ukur = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (w < 10 || h < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, w > 1100 ? 1.5 : 2);
      if (lukisan && el.width === Math.round(w * dpr) && el.height === Math.round(h * dpr)) return;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      lukisan = new Lukisan({ w, h, cakrawala, matahari, benih, tanpaMatahari }, dpr);
      lukisan.atur(bagian.current, 0, true);
      jalan();
    };
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      terlihat = !!e?.isIntersecting;
      if (terlihat) jalan();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(el);

    const gerak = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      kursor = e.clientY > r.top && e.clientY < r.bottom ? [e.clientX - r.left, e.clientY - r.top] : null;
    };
    const ketuk = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      riak = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
    };
    if (interaktif) {
      window.addEventListener("pointermove", gerak, { passive: true });
      window.addEventListener("pointerdown", ketuk, { passive: true });
    }
    const ubahGerak = () => jalan();
    tenang.addEventListener("change", ubahGerak);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", gerak);
      window.removeEventListener("pointerdown", ketuk);
      tenang.removeEventListener("change", ubahGerak);
      minta.current = () => {};
    };
  }, [benih, cakrawala, interaktif, matahari, tanpaMatahari]);

  const persen = Math.round(Math.min(1, Math.max(0, bagianAtap)) * 100);
  return (
    <canvas
      ref={kanvas}
      role="img"
      aria-label={persen === 0 ? "Hamparan sawah Indramayu sampai cakrawala, dilewati Sungai Cimanuk" : `Hamparan sawah, ${persen} persen petaknya sudah menjadi atap rumah`}
      className={cn("block h-full w-full", className)}
    />
  );
}
