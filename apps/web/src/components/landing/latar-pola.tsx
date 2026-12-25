"use client";

import { useEffect, useRef, useState } from "react";

// Pola halus di bawah hero: grid koordinat + garis kontur samar, seperti lembar peta topografi.
// Konturnya digambar SEKALI ke satu ubin canvas yang bisa diulang tanpa sambungan (noise periodik),
// lalu dipakai sebagai background-image. Nggak ada animasi, jadi ringan di HP.
// Dengan mouse: lapisan kedua (kontur + grid lebih terang) hanya terlihat di lingkaran sekitar kursor,
// seperti menyenter lembar peta. Posisinya dihaluskan, dan loop rAF berhenti sendiri saat kursor diam.

const UBIN = 960; // px CSS
const PERIODE = 4; // sel lattice per ubin (harus pembagi supaya mulus di tepi)
const LEVEL = 10;

function buatPermutasi(seed: number) {
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = seed;
  for (let i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}
const P = buatPermutasi(7031990);

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const GRAD = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Perlin 2D yang berulang tiap `per` satuan, jadi ubinnya menyambung di keempat sisi */
function perlinPeriodik(x: number, y: number, per: number) {
  const x0 = Math.floor(x),
    y0 = Math.floor(y);
  const fx = x - x0,
    fy = y - y0;
  const g = (ix: number, iy: number, dx: number, dy: number) => {
    const h = P[(P[((ix % per) + per) % per] + (((iy % per) + per) % per)) & 255] & 7;
    return GRAD[h][0] * dx + GRAD[h][1] * dy;
  };
  const u = fade(fx),
    v = fade(fy);
  const a = g(x0, y0, fx, fy),
    b = g(x0 + 1, y0, fx - 1, fy),
    c = g(x0, y0 + 1, fx, fy - 1),
    d = g(x0 + 1, y0 + 1, fx - 1, fy - 1);
  return a + u * (b - a) + v * (c + u * (d - c) - (a + u * (b - a)));
}

function gambarUbin(): string | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cv = document.createElement("canvas");
  cv.width = cv.height = UBIN * dpr;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.scale(dpr, dpr);

  const sel = 12;
  const n = UBIN / sel; // 80 sel, pas membagi ubin
  const nilai = new Float32Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * PERIODE,
        y = (j / n) * PERIODE;
      nilai[j * (n + 1) + i] = perlinPeriodik(x, y, PERIODE) * 0.9 + perlinPeriodik(x * 2, y * 2, PERIODE * 2) * 0.35;
    }

  for (let k = 1; k < LEVEL; k++) {
    const lv = -0.9 + (1.8 * k) / LEVEL;
    ctx.beginPath();
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = nilai[j * (n + 1) + i],
          b = nilai[j * (n + 1) + i + 1],
          c = nilai[(j + 1) * (n + 1) + i + 1],
          d = nilai[(j + 1) * (n + 1) + i];
        const kasus = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
        if (kasus === 0 || kasus === 15) continue;
        const x = i * sel,
          y = j * sel;
        const T: [number, number] = [x + sel * ((lv - a) / (b - a)), y];
        const R: [number, number] = [x + sel, y + sel * ((lv - b) / (c - b))];
        const B: [number, number] = [x + sel * ((lv - d) / (c - d)), y + sel];
        const L: [number, number] = [x, y + sel * ((lv - a) / (d - a))];
        const ruas = (p: [number, number], q: [number, number]) => {
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
        };
        if (kasus === 1 || kasus === 14) ruas(L, B);
        else if (kasus === 2 || kasus === 13) ruas(B, R);
        else if (kasus === 3 || kasus === 12) ruas(L, R);
        else if (kasus === 4 || kasus === 11) ruas(T, R);
        else if (kasus === 6 || kasus === 9) ruas(T, B);
        else if (kasus === 7 || kasus === 8) ruas(L, T);
        else if (kasus === 5) (ruas(L, T), ruas(B, R));
        else if (kasus === 10) (ruas(T, R), ruas(L, B));
      }
    const indeks = k % 5 === 0;
    ctx.lineWidth = indeks ? 1.2 : 0.7;
    ctx.strokeStyle = indeks ? "rgb(201 240 228 / 0.55)" : "rgb(108 203 207 / 0.38)";
    ctx.stroke();
  }
  return cv.toDataURL("image/png");
}

const MASKER =
  "linear-gradient(to bottom, transparent 0, transparent 560px, #000 1100px, #000 100%)";

const GRID = "linear-gradient(rgb(238 240 234 / 0.035) 1px, transparent 1px), linear-gradient(90deg, rgb(238 240 234 / 0.035) 1px, transparent 1px)";
const GRID_TERANG = "linear-gradient(rgb(201 240 228 / 0.12) 1px, transparent 1px), linear-gradient(90deg, rgb(201 240 228 / 0.12) 1px, transparent 1px)";

export function LatarPola() {
  const [ubin, setUbin] = useState<string | null>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const senter = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = wadah.current;
    const el = senter.current;
    if (!w || !el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const pos = { x: 0, y: 0, tx: 0, ty: 0, siap: false };
    let raf = 0;
    const langkah = () => {
      pos.x += (pos.tx - pos.x) * 0.16;
      pos.y += (pos.ty - pos.y) * 0.16;
      el.style.setProperty("--mx", `${pos.x}px`);
      el.style.setProperty("--my", `${pos.y}px`);
      raf = Math.abs(pos.tx - pos.x) + Math.abs(pos.ty - pos.y) > 0.5 ? requestAnimationFrame(langkah) : 0;
    };
    const gerak = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = w.getBoundingClientRect();
      pos.tx = e.clientX - r.left;
      pos.ty = e.clientY - r.top;
      if (!pos.siap) {
        pos.x = pos.tx;
        pos.y = pos.ty;
        pos.siap = true;
      }
      el.style.opacity = "0.7";
      if (!raf) raf = requestAnimationFrame(langkah);
    };
    // posisi relatif wadah berubah saat scroll walau mouse diam: geser target sebesar perubahan scroll
    let scrollLalu = window.scrollY;
    const gulir = () => {
      const d = window.scrollY - scrollLalu;
      scrollLalu = window.scrollY;
      if (!pos.siap) return;
      pos.ty += d;
      pos.y += d;
      el.style.setProperty("--my", `${pos.y}px`);
    };
    const keluar = () => (el.style.opacity = "0");
    window.addEventListener("pointermove", gerak, { passive: true });
    window.addEventListener("scroll", gulir, { passive: true });
    document.documentElement.addEventListener("pointerleave", keluar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", gerak);
      window.removeEventListener("scroll", gulir);
      document.documentElement.removeEventListener("pointerleave", keluar);
    };
  }, []);
  useEffect(() => {
    // digambar setelah halaman siap supaya nggak menunda tampilan pertama;
    // timeout karena animasi hero yang jalan terus bisa bikin browser nggak pernah "nganggur"
    const id = window.requestIdleCallback ? window.requestIdleCallback(() => setUbin(gambarUbin()), { timeout: 1200 }) : window.setTimeout(() => setUbin(gambarUbin()), 200);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  return (
    <div
      ref={wadah}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-20"
      style={{ maskImage: MASKER, WebkitMaskImage: MASKER }}
    >
      {/* grid koordinat, sama dengan latar paling atas */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: GRID,
          backgroundSize: "72px 72px",
          backgroundPosition: "center top",
        }}
      />
      {/* kontur samar, muncul pelan setelah ubinnya selesai digambar */}
      <div
        className="absolute inset-0 transition-opacity duration-1000 ease-out"
        style={{
          backgroundImage: ubin ? `url(${ubin})` : undefined,
          backgroundSize: `${UBIN}px ${UBIN}px`,
          backgroundPosition: "center 0",
          opacity: ubin ? 0.24 : 0,
        }}
      />
      {/* senter kursor: kontur + grid yang sama, lebih terang, hanya di sekitar kursor */}
      <div
        ref={senter}
        className="absolute inset-0 opacity-0 transition-opacity duration-500"
        style={{
          backgroundImage: ubin ? `url(${ubin}), ${GRID_TERANG}` : GRID_TERANG,
          backgroundSize: `${UBIN}px ${UBIN}px, 72px 72px, 72px 72px`,
          backgroundPosition: "center 0, center top, center top",
          maskImage: "radial-gradient(300px circle at var(--mx, -999px) var(--my, -999px), #000 0%, rgb(0 0 0 / 0.5) 45%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(300px circle at var(--mx, -999px) var(--my, -999px), #000 0%, rgb(0 0 0 / 0.5) 45%, transparent 100%)",
        }}
      />
    </div>
  );
}
