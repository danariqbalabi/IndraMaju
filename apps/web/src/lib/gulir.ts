"use client";

import { useEffect, useRef } from "react";

const perilaku = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");

/** Pindah langkah formulir: kembali ke atas halaman, supaya layar tidak tertinggal di bawah (paling terasa di HP). */
export function useGulirLangkah(langkah: number) {
  const lalu = useRef(langkah);
  useEffect(() => {
    if (lalu.current === langkah) return;
    lalu.current = langkah;
    window.scrollTo({ top: 0, behavior: perilaku() });
  }, [langkah]);
}

export function gulirKe(el: HTMLElement | null) {
  el?.scrollIntoView({ block: "start", behavior: perilaku() });
}
