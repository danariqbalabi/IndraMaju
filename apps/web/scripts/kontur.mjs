// Generate garis kontur topografi (fiktif) untuk latar dan ilustrasi.
// Medan = value noise berlapis (fbm) + kemiringan umum, lalu diiris jadi garis
// ketinggian pakai d3-contour (marching squares). Hasilnya SVG statis di public/.
// Jalankan: node scripts/kontur.mjs
import { contours } from "d3-contour";
import { writeFileSync } from "node:fs";

function acak(seed) {
  // mulberry32, biar hasilnya sama tiap dijalankan
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(seed) {
  const r = acak(seed);
  const N = 64;
  const tabel = Array.from({ length: N * N }, r);
  const at = (i, j) => tabel[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const halus = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const u = halus(x - i), v = halus(y - j);
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function medan({ w, h, seed, skalaNoise, miring }) {
  const n = noise(seed);
  const v = new Float64Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let z = 0, amp = 1, f = 1 / skalaNoise;
      for (let o = 0; o < 4; o++) {
        z += amp * n(i * f, j * f);
        amp *= 0.5;
        f *= 2;
      }
      // kemiringan umum: makin ke kanan atas makin tinggi (kayak Semarang Atas)
      z += miring * (i / w - j / h);
      v[j * w + i] = z;
    }
  return v;
}

function keSvg({ w, h, skala, level, nilai, lebar }) {
  const garis = contours().size([w, h]).thresholds(level)(nilai);
  const diTepi = ([x, y]) => x <= 0 || y <= 0 || x >= w || y >= h;
  const d = [];
  for (const g of garis)
    for (const poligon of g.coordinates)
      for (const cincin of poligon) {
        // pecah cincin di bagian yang nempel tepi kanvas (itu bukan garis kontur)
        let jalur = [];
        const simpan = () => {
          if (jalur.length >= 6)
            d.push("M" + jalur.map(([x, y]) => `${Math.round(x * skala)} ${Math.round(y * skala)}`).join("L"));
          jalur = [];
        };
        for (const p of cincin) {
          if (diTepi(p)) simpan();
          else jalur.push(p);
        }
        simpan();
      }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * skala} ${h * skala}" preserveAspectRatio="xMidYMid slice"><path d="${d.join("")}" fill="none" stroke="#000" stroke-width="${lebar}" stroke-linejoin="round" stroke-linecap="round"/></svg>\n`;
}

const latar = { w: 240, h: 150, seed: 1942, skalaNoise: 70, miring: 0.9 };
writeFileSync(
  new URL("../public/kontur.svg", import.meta.url),
  keSvg({ ...latar, skala: 8, level: 22, nilai: medan(latar), lebar: 1.2 }),
);

const ilustrasi = { w: 160, h: 120, seed: 77, skalaNoise: 55, miring: 0.6 };
writeFileSync(
  new URL("../public/kontur-tapak.svg", import.meta.url),
  keSvg({ ...ilustrasi, skala: 5, level: 16, nilai: medan(ilustrasi), lebar: 1 }),
);

console.log("kontur.svg + kontur-tapak.svg dibuat");
