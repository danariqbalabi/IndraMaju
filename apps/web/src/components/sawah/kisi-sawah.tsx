"use client";

import { petakAtap } from "@indramaju/engine";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Kisi, type Larut, type Pola } from "./kisi";

// Kisi sawah di React: mengukur ruang, mendengar kursor, dan menidurkan kanvas saat tidak ada yang berubah.
// Hiasan di belakang isi; tidak menangkap kursor kecuali pada mode lukis (simulator).

type Props = {
  pola?: Pola;
  benih?: number;
  /** 0-1: bagian sawah yang sudah jadi atap */
  bagianAtap?: number;
  /** pola hero, 0-1: seberapa jauh tanah kosongnya sudah tertanam */
  penuh?: number;
  /** pola aliran: singgahan terakhir yang sudah dilewati */
  lewat?: number;
  /** ukuran petak di layar lebar dan sempit (px) */
  sel?: [lebar: number, sempit: number];
  /** jumlah petak tetap; ukurannya mengikuti lebar. [kolom, baris] untuk layar lebar dan sempit */
  jumlah?: [lebar: [number, number], sempit: [number, number]];
  /** tulisan yang dihindari cahaya, dicari di dalam induk; "" = tidak ada */
  hindar?: string;
  pudar?: number;
  /** tepi yang memudar ke latar */
  larut?: Larut;
  /** petak yang menyala sendiri tiap denyut */
  denyut?: number;
  /** dipanggil saat pengguna melukis atap langsung di kisi */
  onLukis?: (jumlahAtap: number) => void;
  label?: string;
  className?: string;
};

export function KisiSawah({ pola = "kosong", benih = 7, bagianAtap = 0, penuh = 0, lewat = -1, sel = [46, 36], jumlah, hindar = "[data-hindar]", pudar = 3, larut, denyut = 2, onLukis, label, className }: Props) {
  const kotak = useRef<HTMLDivElement>(null);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const nilai = useRef({ bagianAtap, penuh, lewat, onLukis });
  const terapkan = useRef<() => void>(() => {});

  useEffect(() => {
    nilai.current = { bagianAtap, penuh, lewat, onLukis };
    terapkan.current();
  }, [bagianAtap, penuh, lewat, onLukis]);

  const [selLebar, selSempit] = sel;
  const kunciLarut = larut ? JSON.stringify(larut) : "";
  const kunciJumlah = jumlah ? JSON.stringify(jumlah) : "";
  const bisaLukis = !!onLukis;

  useEffect(() => {
    const el = kotak.current!;
    const kertas = kanvas.current!;
    const c = kertas.getContext("2d")!;
    const tetap = kunciJumlah ? (JSON.parse(kunciJumlah) as NonNullable<Props["jumlah"]>) : null;
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)");
    let kisi: Kisi | null = null;
    let raf = 0;
    let lalu = 0;
    let terlihat = false;
    let ditanam = false;

    const gambar = (kini: number) => {
      raf = 0;
      if (!kisi) return;
      const lagi = kisi.bingkai(c, kini, lalu ? Math.min(kini - lalu, 50) : 16);
      lalu = kini;
      if (lagi && terlihat) raf = requestAnimationFrame(gambar);
    };
    const bangun = () => {
      if (raf || !terlihat) return;
      lalu = 0;
      raf = requestAnimationFrame(gambar);
    };
    const isi = (langsung: boolean) => {
      if (!kisi) return;
      const kini = performance.now();
      if (pola === "aliran") kisi.alirkan(nilai.current.lewat, kini, langsung);
      if (pola === "hero") kisi.penuhi(nilai.current.penuh, kini, langsung);
      if (pola === "hero" || pola === "penuh") kisi.atur(petakAtap(nilai.current.bagianAtap, kisi.jumlahSawah), kini, langsung);
      bangun();
    };
    // selagi dilukis, nilai dari React bisa tertinggal satu dua petak; jangan sampai menukar petak pilihan pengguna
    let melukis = false;
    let usai = 0;
    terapkan.current = () => {
      if (!melukis) isi(tenang.matches);
    };

    // yang dilindungi baris tulisannya, bukan kotak paragrafnya; data-hindar="kotak" memakai kotaknya
    const ukurTulisan = () => {
      if (!kisi || !hindar) return;
      const b = el.getBoundingClientRect();
      const daftar = [...(el.parentElement?.querySelectorAll<HTMLElement>(hindar) ?? [])].flatMap((n) => {
        if (n.dataset.hindar === "kotak") return [n.getBoundingClientRect()];
        const j = document.createRange();
        j.selectNodeContents(n);
        return [...j.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
      });
      kisi.hindari(daftar.map((r) => new DOMRect(r.left - b.left - 6, r.top - b.top - 6, r.width + 12, r.height + 12)));
      bangun();
    };

    const ukur = () => {
      const w = el.clientWidth;
      if (w < 10) return;
      const sempit = w < 700;
      let s = sempit ? selSempit : selLebar;
      let h = el.clientHeight;
      if (tetap) {
        const [kolom, baris] = tetap[sempit ? 1 : 0];
        s = w / kolom;
        h = s * baris;
        el.style.height = `${h}px`;
      }
      if (h < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (kisi && kisi.o.w === w && kisi.o.h === h) return;
      kertas.width = Math.round(w * dpr);
      kertas.height = Math.round(h * dpr);
      kisi = new Kisi({ w, h, sel: s, tetap: tetap?.[sempit ? 1 : 0], benih, pola, pudar, larut: kunciLarut ? (JSON.parse(kunciLarut) as Larut) : undefined }, dpr);
      ukurTulisan();
      // tumbuh sekali saat pertama tampil; sesudah itu (layar diputar) langsung jadi
      if (terlihat || ditanam) kisi.tanam(performance.now(), ditanam || tenang.matches);
      if (terlihat) ditanam = true;
      isi(true);
    };

    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      terlihat = !!e?.isIntersecting;
      if (terlihat && !ditanam && kisi) {
        ditanam = true;
        kisi.tanam(performance.now(), tenang.matches);
        isi(true);
      }
      if (terlihat) bangun();
    });
    io.observe(el);
    let cek = 0;
    const mo = new MutationObserver(() => {
      cek ||= requestAnimationFrame(() => {
        cek = 0;
        ukurTulisan();
      });
    });
    if (hindar) el.parentElement?.querySelectorAll(hindar).forEach((n) => mo.observe(n, { childList: true, subtree: true, characterData: true }));
    document.fonts?.ready.then(ukurTulisan).catch(() => {});

    /* kursor */
    const pergi = () => {
      kisi?.kursor(null);
      bangun();
    };
    const gerak = (e: PointerEvent) => {
      if (tenang.matches || !terlihat) return;
      const b = el.getBoundingClientRect();
      if (e.clientY < b.top - 60 || e.clientY > b.bottom + 60) return pergi();
      kisi?.kursor(e.clientX - b.left, e.clientY - b.top);
      bangun();
    };
    // jari diangkat: cahayanya padam pelan. Kursor yang keluar jendela juga
    const angkat = (e: PointerEvent) => e.pointerType !== "mouse" && pergi();
    window.addEventListener("pointermove", gerak, { passive: true });
    window.addEventListener("pointerdown", gerak, { passive: true });
    window.addEventListener("pointerup", angkat);
    window.addEventListener("pointercancel", angkat);
    document.documentElement.addEventListener("pointerleave", pergi);

    /* melukis atap (simulator) */
    let kuas: 0 | 1 | null = null;
    const lukis = (e: PointerEvent) => {
      if (kuas === null || !kisi) return;
      const b = el.getBoundingClientRect();
      const n = kisi.lukis(e.clientX - b.left, e.clientY - b.top, kuas, performance.now());
      if (n === null) return;
      nilai.current.bagianAtap = n / kisi.jumlahSawah;
      nilai.current.onLukis?.(n);
      bangun();
    };
    const tekan = (e: PointerEvent) => {
      if (!kisi || e.button !== 0) return;
      const b = el.getBoundingClientRect();
      melukis = true;
      clearTimeout(usai);
      kuas = kisi.atapDi(e.clientX - b.left, e.clientY - b.top) ? 0 : 1;
      el.setPointerCapture(e.pointerId);
      lukis(e);
    };
    const lepas = () => {
      if (kuas === null) return;
      kuas = null;
      usai = window.setTimeout(() => {
        melukis = false;
        isi(tenang.matches);
      }, 150);
    };
    if (bisaLukis) {
      el.addEventListener("pointerdown", tekan);
      el.addEventListener("pointermove", lukis);
      el.addEventListener("pointerup", lepas);
      el.addEventListener("pointercancel", lepas);
    }

    let detak = 0;
    let ke = 0;
    const irama = () => {
      detak = window.setTimeout(irama, 1400 + Math.random() * 1500);
      if (!terlihat || document.hidden || !kisi || tenang.matches) return;
      const kini = performance.now();
      kisi.denyut(denyut, kini);
      if (pola !== "kosong" && ke++ % 3 === 1) kisi.embus(kini);
      bangun();
    };
    detak = window.setTimeout(irama, 900);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(cek);
      clearTimeout(detak);
      clearTimeout(usai);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", gerak);
      window.removeEventListener("pointerdown", gerak);
      window.removeEventListener("pointerup", angkat);
      window.removeEventListener("pointercancel", angkat);
      document.documentElement.removeEventListener("pointerleave", pergi);
      el.removeEventListener("pointerdown", tekan);
      el.removeEventListener("pointermove", lukis);
      el.removeEventListener("pointerup", lepas);
      el.removeEventListener("pointercancel", lepas);
      terapkan.current = () => {};
    };
  }, [benih, bisaLukis, denyut, hindar, kunciJumlah, kunciLarut, pola, pudar, selLebar, selSempit]);

  return (
    <div
      ref={kotak}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      className={cn(bisaLukis ? "relative cursor-cell touch-pan-y" : "pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <canvas ref={kanvas} className="absolute inset-0 size-full" />
    </div>
  );
}
