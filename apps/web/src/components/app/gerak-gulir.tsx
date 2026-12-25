"use client";

import { useEffect } from "react";

// Pengganti animasi scroll untuk browser yang belum kenal `animation-timeline: view()`
// (Safari iPhone/iPad, Firefox). Elemen .muncul-gulir / .muncul-gulir-kecil / .geser-gulir
// disembunyikan sejak awal oleh skrip di <head> (html[data-gulir]), lalu diberi atribut data-tampak
// saat masuk layar sehingga keyframe yang sama diputar sekali. Atribut, bukan kelas, supaya nggak
// ketimpa className dari React. Chrome tetap pakai versi CSS murni.

const PILIH = ".muncul-gulir, .muncul-gulir-kecil, .geser-gulir";

/** dipasang di <head> sebelum halaman tergambar, supaya elemen nggak kedip tampil lalu hilang */
export const SKRIP_GULIR = `(function(){try{if(!CSS.supports("animation-timeline: view()")){var d=document.documentElement;d.setAttribute("data-gulir","");setTimeout(function(){if(!window.__gulir)d.removeAttribute("data-gulir")},4000)}}catch(e){}})()`;

export function GerakGulir() {
  useEffect(() => {
    // iOS baru menerapkan :active (efek tekan tombol) kalau ada pendengar touchstart
    const kosong = () => {};
    document.addEventListener("touchstart", kosong, { passive: true });

    const akar = document.documentElement;
    if (!akar.hasAttribute("data-gulir")) return () => document.removeEventListener("touchstart", kosong);
    (window as unknown as { __gulir?: boolean }).__gulir = true;

    const io = new IntersectionObserver(
      (entri) => {
        // elemen yang masuk bersamaan (daftar, grid) muncul berurutan, bukan serempak
        let urut = 0;
        for (const e of entri) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.style.animationDelay = `${Math.min(urut, 6) * 70}ms`;
          el.dataset.tampak = "";
          io.unobserve(el);
          urut++;
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );

    const amati = (akarCari: ParentNode) => {
      akarCari.querySelectorAll<HTMLElement>(PILIH).forEach((el) => {
        if (!("tampak" in el.dataset)) io.observe(el);
      });
    };
    amati(document);

    // isi yang datang belakangan (data API, pindah halaman) ikut diamati
    const mo = new MutationObserver((daftar) => {
      for (const m of daftar)
        m.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches(PILIH) && !("tampak" in n.dataset)) io.observe(n);
          amati(n);
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener("touchstart", kosong);
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
