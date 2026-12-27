"use client";

import { useEffect } from "react";

/** Titik cahaya di permukaan kaca mengikuti kursor. Satu pendengar untuk semua tombol kaca. */
export function Cahaya() {
  useEffect(() => {
    let raf = 0;
    let e: PointerEvent | null = null;
    let lama: HTMLElement | null = null;
    const pasang = () => {
      raf = 0;
      const el = e?.target instanceof Element ? e.target.closest<HTMLElement>(".kaca, .kaca-madu") : null;
      if (lama && lama !== el) {
        lama.style.removeProperty("--mx");
        lama.style.removeProperty("--my");
      }
      lama = el;
      if (!el || !e) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
      el.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
    };
    const gerak = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      e = ev;
      raf ||= requestAnimationFrame(pasang);
    };
    window.addEventListener("pointermove", gerak, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", gerak);
    };
  }, []);
  return null;
}
