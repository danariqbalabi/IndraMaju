"use client";

import { useEffect, useRef } from "react";

// Latar hero: peta kontur yang hidup. Medan ketinggian = noise Perlin 3D (sumbu ketiga = waktu,
// jadi bukitnya pelan "bernapas"), lalu garis ketinggian ditarik dengan marching squares.
// Kursor mengangkat tanah di bawahnya (muncul lingkaran kontur yang mengikuti), klik mengirim riak.
// Setiap garis ke-5 lebih tebal seperti garis indeks di peta topografi.
// Dibuat sendiri untuk SEMARuANG (canvas 2D murni, tanpa pustaka).

/* ---------- noise Perlin 3D (Ken Perlin, versi "improved") ---------- */

const P = (() => {
  // permutasi tetap (seed deterministik) supaya bentuk medan sama di tiap kunjungan
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = 20261218;
  for (let i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return Uint8Array.from([...p, ...p]);
})();

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + t * (b - a);
function grad(h: number, x: number, y: number, z: number) {
  const k = h & 15;
  const u = k < 8 ? x : y;
  const v = k < 4 ? y : k === 12 || k === 14 ? x : z;
  return ((k & 1) === 0 ? u : -u) + ((k & 2) === 0 ? v : -v);
}
function perlin(x: number, y: number, z: number) {
  const X = Math.floor(x) & 255,
    Y = Math.floor(y) & 255,
    Z = Math.floor(z) & 255;
  x -= Math.floor(x);
  y -= Math.floor(y);
  z -= Math.floor(z);
  const u = fade(x),
    v = fade(y),
    w = fade(z);
  const A = P[X] + Y,
    AA = P[A] + Z,
    AB = P[A + 1] + Z,
    B = P[X + 1] + Y,
    BA = P[B] + Z,
    BB = P[B + 1] + Z;
  return lerp(
    lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    lerp(
      lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u),
      lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u),
      v,
    ),
    w,
  );
}

/* ---------- pengaturan ---------- */

const JUMLAH_GARIS = 14; // garis ketinggian antara -1 dan 1
const SKALA_MEDAN = 0.0042; // makin kecil makin landai bukitnya (per px)
const LAJU_WAKTU = 0.045; // kecepatan medan berubah (per detik)
const ANGKAT = 0.95; // tinggi "bukit" di bawah kursor
const SEBAR = 120; // jari-jari bukit kursor (px)
const RIAK_CEPAT = 420; // px per detik
const RIAK_UMUR = 2.6; // detik

type Riak = { x: number; y: number; t0: number };

export function KonturHero() {
  const kanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = kanvas.current;
    const wadah = cv?.parentElement;
    const ctx = cv?.getContext("2d");
    if (!cv || !wadah || !ctx) return;

    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sentuh = window.matchMedia("(hover: none)").matches;
    const sel = sentuh ? 18 : 13; // ukuran sel grid (px CSS)

    let W = 0,
      H = 0,
      kolom = 0,
      baris = 0;
    let nilai = new Float32Array(0);

    const ukur = () => {
      const r = wadah.getBoundingClientRect();
      W = r.width;
      H = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kolom = Math.ceil(W / sel) + 1;
      baris = Math.ceil(H / sel) + 1;
      nilai = new Float32Array(kolom * baris);
    };
    ukur();
    const ro = new ResizeObserver(() => {
      ukur();
      if (diam) gambar();
    });
    ro.observe(wadah);

    // posisi kursor dihaluskan supaya bukitnya meluncur, bukan melompat
    const kursor = { x: W / 2, y: H / 2, tx: W / 2, ty: H / 2, kuat: 0, tkuat: 0 };
    const riak: Riak[] = [];
    let waktu = 0;

    // didengar di window (bukan di hero) supaya kursor di atas header kaca tetap menggerakkan kontur
    const posisi = (e: PointerEvent) => {
      const r = wadah.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      return { x, y, di: x >= 0 && y >= 0 && x <= r.width && y <= r.height };
    };
    const gerak = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = posisi(e);
      kursor.tkuat = p.di ? 1 : 0;
      if (!p.di) return;
      kursor.tx = p.x;
      kursor.ty = p.y;
    };
    const keluar = () => (kursor.tkuat = 0);
    const tekan = (e: PointerEvent) => {
      const p = posisi(e);
      if (!p.di) return;
      riak.push({ x: p.x, y: p.y, t0: waktu });
      if (riak.length > 6) riak.shift();
    };
    if (!diam) {
      window.addEventListener("pointermove", gerak, { passive: true });
      document.documentElement.addEventListener("pointerleave", keluar);
      window.addEventListener("pointerdown", tekan, { passive: true });
    }

    const hitungMedan = () => {
      const z = waktu * LAJU_WAKTU;
      const s2 = 2 * SEBAR * SEBAR;
      for (let j = 0; j < baris; j++) {
        const y = j * sel;
        for (let i = 0; i < kolom; i++) {
          const x = i * sel;
          // dua oktaf: bukit besar + kerut kecil
          let h = perlin(x * SKALA_MEDAN, y * SKALA_MEDAN, z) * 0.85 + perlin(x * SKALA_MEDAN * 2.3, y * SKALA_MEDAN * 2.3, z * 1.7 + 9) * 0.3;
          if (kursor.kuat > 0.001) {
            const dx = x - kursor.x,
              dy = y - kursor.y;
            h += ANGKAT * kursor.kuat * Math.exp(-(dx * dx + dy * dy) / s2);
          }
          for (const r of riak) {
            const umur = waktu - r.t0;
            const d = Math.hypot(x - r.x, y - r.y);
            const depan = d - umur * RIAK_CEPAT;
            if (depan > 60 || depan < -220) continue;
            h += 0.42 * Math.sin(depan / 22) * Math.exp(-(depan * depan) / 9000) * (1 - umur / RIAK_UMUR);
          }
          nilai[j * kolom + i] = h;
        }
      }
    };

    // marching squares: untuk satu level, kumpulkan semua ruas garis ke satu path
    const tarikLevel = (lv: number) => {
      ctx.beginPath();
      for (let j = 0; j < baris - 1; j++) {
        for (let i = 0; i < kolom - 1; i++) {
          const a = nilai[j * kolom + i],
            b = nilai[j * kolom + i + 1],
            c = nilai[(j + 1) * kolom + i + 1],
            d = nilai[(j + 1) * kolom + i];
          const kasus = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
          if (kasus === 0 || kasus === 15) continue;
          const x = i * sel,
            y = j * sel;
          // titik potong di tiap sisi sel (interpolasi linear biar garisnya mulus)
          const atas = () => [x + sel * ((lv - a) / (b - a)), y] as const;
          const kanan = () => [x + sel, y + sel * ((lv - b) / (c - b))] as const;
          const bawah = () => [x + sel * ((lv - d) / (c - d)), y + sel] as const;
          const kiri = () => [x, y + sel * ((lv - a) / (d - a))] as const;
          const ruas = (p: readonly [number, number], q: readonly [number, number]) => {
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(q[0], q[1]);
          };
          switch (kasus) {
            case 1:
            case 14:
              ruas(kiri(), bawah());
              break;
            case 2:
            case 13:
              ruas(bawah(), kanan());
              break;
            case 3:
            case 12:
              ruas(kiri(), kanan());
              break;
            case 4:
            case 11:
              ruas(atas(), kanan());
              break;
            case 6:
            case 9:
              ruas(atas(), bawah());
              break;
            case 7:
            case 8:
              ruas(kiri(), atas());
              break;
            case 5:
              ruas(kiri(), atas());
              ruas(bawah(), kanan());
              break;
            case 10:
              ruas(atas(), kanan());
              ruas(kiri(), bawah());
              break;
          }
        }
      }
    };

    const gambar = () => {
      ctx.clearRect(0, 0, W, H);
      hitungMedan();
      // garis menyala di sekitar kursor, redup di tempat lain
      let warna: CanvasGradient | string = "rgb(108 203 207 / 0.12)";
      let warnaIndeks: CanvasGradient | string = "rgb(201 240 228 / 0.2)";
      if (kursor.kuat > 0.01) {
        const k = kursor.kuat;
        const g = ctx.createRadialGradient(kursor.x, kursor.y, 0, kursor.x, kursor.y, 340);
        g.addColorStop(0, `rgb(201 240 228 / ${0.12 + 0.5 * k})`);
        g.addColorStop(0.45, `rgb(108 203 207 / ${0.12 + 0.18 * k})`);
        g.addColorStop(1, "rgb(108 203 207 / 0.12)");
        warna = g;
        const gi = ctx.createRadialGradient(kursor.x, kursor.y, 0, kursor.x, kursor.y, 340);
        gi.addColorStop(0, `rgb(223 243 226 / ${0.2 + 0.6 * k})`);
        gi.addColorStop(1, "rgb(201 240 228 / 0.2)");
        warnaIndeks = gi;
      }
      for (let n = 1; n < JUMLAH_GARIS; n++) {
        const lv = -1 + (2 * n) / JUMLAH_GARIS;
        const indeks = n % 5 === 0;
        tarikLevel(lv);
        ctx.lineWidth = indeks ? 1.4 : 0.8;
        ctx.strokeStyle = indeks ? warnaIndeks : warna;
        ctx.stroke();
      }
    };

    // jalan hanya saat hero kelihatan dan tab aktif
    let tampak = true;
    const io = new IntersectionObserver(([e]) => (tampak = e.isIntersecting));
    io.observe(wadah);

    let raf = 0;
    let lalu = performance.now();
    const putar = (kini: number) => {
      raf = requestAnimationFrame(putar);
      const dt = Math.min((kini - lalu) / 1000, 0.05);
      lalu = kini;
      if (!tampak || document.hidden) return;
      waktu += dt;
      const ikut = 1 - Math.exp(-dt * 7);
      kursor.x += (kursor.tx - kursor.x) * ikut;
      kursor.y += (kursor.ty - kursor.y) * ikut;
      kursor.kuat += (kursor.tkuat - kursor.kuat) * (1 - Math.exp(-dt * 4));
      for (let i = riak.length - 1; i >= 0; i--) if (waktu - riak[i].t0 > RIAK_UMUR) riak.splice(i, 1);
      gambar();
    };

    if (diam) gambar();
    else raf = requestAnimationFrame(putar);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", gerak);
      document.documentElement.removeEventListener("pointerleave", keluar);
      window.removeEventListener("pointerdown", tekan);
    };
  }, []);

  return (
    <canvas
      ref={kanvas}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(80%_75%_at_50%_35%,#000_45%,transparent_100%)]"
    />
  );
}
