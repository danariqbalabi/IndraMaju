import { petakAtap } from "@indramaju/engine";
import { JALUR_DAUN, JALUR_MANGGA } from "../ui/mangga";

// Mesin gambar hamparan sawah di kanvas 2D. Satu dunia datar dilihat dari pematang: petak melengkung
// seperti di logo, Cimanuk mengalir ke arah matahari mangga, Gunung Ciremai di cakrawala.
// Tanah, sungai, dan rumah jauh disimpan sebagai gambar diam; hanya padi dan rumah dekat yang digambar tiap bingkai.

type Titik = [number, number];
type Rumpun = { x: number; y: number; t: number; fase: number; geser: number; laju: number };
type Rumah = { x: number; y: number; l: number; dinding: string; atap: string; nyala: boolean; cetak?: HTMLCanvasElement };
type Petak = {
  baris: number;
  jalur: Path2D;
  alur: Path2D;
  tebalAlur: number;
  warna: RGB;
  padi: Rumpun[];
  rumah: Rumah[];
  /** 0 = sawah, 1 = atap */
  v: number;
  target: number;
  mulai: number;
  basah: boolean;
  /** baru ditanam: petaknya masih tergenang */
  genang: boolean;
  /** baris warna petak ini di atlas padi */
  cap: number;
};
type RGB = [number, number, number];

const BARIS = 14;
const BARIS_DEKAT = 3;
const RASIO = 1.27;
// padi dicetak dulu pada beberapa kemiringan, lalu ditempel; jauh lebih ringan daripada menggaris ribuan batang tiap bingkai
const LANGKAH_CONDONG = 17;
const CONDONG_MAKS = 1.1;

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const campur = (a: RGB, b: RGB, t: number): RGB => a.map((x, i) => x + (b[i]! - x) * t) as RGB;
const css = (c: RGB, a = 1) => `rgb(${c.map(Math.round).join(" ")} / ${a})`;
const jepit = (x: number) => Math.min(1, Math.max(0, x));

// hijau dan kuning dari logo, ditambah petak yang baru digenangi
const PADI = ["#4e8a45", "#659546", "#7ca845", "#94b643", "#a9bf40", "#5b9150", "#c9b83a", "#e3b335", "#7ca845"].map(hex);
const AIR = hex("#4b87a8");
const BIBIT = hex("#8db554");
const TANAH = hex("#6b5647");
const PEMATANG = "#22402f";
const FAJAR = hex("#f2b566");
const MALAM = hex("#0d1b2e");
const DINDING = ["#f1e6cf", "#e3d3b4", "#d5c3a4", "#e9d9c0"];
const ATAP = ["#c9583a", "#b84a31", "#d66b48", "#a8432e"];

function acakan(benih: number) {
  let s = (benih * 7919) % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

export type OpsiLukis = { w: number; h: number; cakrawala: number; matahari: number; benih: number; tanpaMatahari?: boolean };

export class Lukisan {
  petak: Petak[] = [];
  private urut: number[] = [];
  private diam: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;
  private sungai!: Path2D;
  private kilau: Path2D[] = [];
  private perahu!: { x: number; y: number; s: number };
  private atlas!: HTMLCanvasElement;
  private cap = { lebar: 0, tinggi: 0, t: 0 };
  private kotor = true;
  private o: OpsiLukis;
  private hy: number;
  private cx: number;

  constructor(o: OpsiLukis, private dpr: number) {
    this.o = o;
    this.hy = o.h * o.cakrawala;
    this.cx = o.w * o.matahari;
    this.diam = document.createElement("canvas");
    this.diam.width = Math.round(o.w * dpr);
    this.diam.height = Math.round(o.h * dpr);
    this.dctx = this.diam.getContext("2d")!;
    this.susun();
    this.cetakPadi();
  }

  /* ---------- dunia → layar ---------- */

  private get G() {
    return this.o.h - this.hy;
  }
  private get U() {
    return Math.max(this.G * 0.52, Math.min(170, this.o.w * 0.34));
  }
  private dalam(u: number) {
    return 0.93 * RASIO ** u;
  }
  private lengkung(u: number) {
    return 0.62 * Math.sin(u * 0.52 + 0.4) * this.dalam(u) ** 0.72;
  }
  private p(x: number, u: number): Titik {
    const d = this.dalam(u);
    const s = this.U / d;
    const gelombang = 0.055 * Math.sin((x / d) * 1.7 + u * 0.8);
    return [this.cx + (x + this.lengkung(u)) * s, this.hy + (this.G / d) * (1 + gelombang)];
  }
  private tengahSungai(u: number) {
    return -0.55 + 0.75 * Math.sin(u * 0.62 + 2.2) * this.dalam(u) ** 0.62;
  }
  private lebarSungai(u: number) {
    return 0.3 * this.dalam(u) ** 0.42;
  }

  /* ---------- menyusun petak ---------- */

  private susun() {
    const r = acakan(this.o.benih);
    const { w } = this.o;
    for (let k = BARIS - 1; k >= 0; k--) {
      const d = this.dalam(k + 1);
      const dari = (-this.cx * d) / this.U - this.lengkung(k + 0.5) - 1.2;
      const sampai = ((w - this.cx) * d) / this.U - this.lengkung(k + 0.5) + 1.2;
      const lebar = 1.12 * 1.13 ** k;
      let x = dari - r() * lebar;
      let miring = (r() - 0.5) * 0.2 * lebar;
      while (x < sampai) {
        const l = lebar * (0.7 + r() * 0.75);
        const miring2 = (r() - 0.5) * 0.2 * lebar;
        this.tambahPetak(k, x, x + l, miring, miring2, r);
        x += l;
        miring = miring2;
      }
    }
    const idx = this.petak.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [idx[i], idx[j]] = [idx[j]!, idx[i]!];
    }
    this.urut = idx;

    // sungai
    const kiri: Titik[] = [];
    const kanan: Titik[] = [];
    for (let i = 0; i <= 72; i++) {
      const u = -0.6 + (i / 72) * (BARIS + 3);
      const c = this.tengahSungai(u);
      const b = this.lebarSungai(u) / 2;
      kiri.push(this.p(c - b, u));
      kanan.push(this.p(c + b, u));
    }
    this.sungai = new Path2D();
    [...kiri, ...kanan.reverse()].forEach(([a, b], i) => (i ? this.sungai.lineTo(a, b) : this.sungai.moveTo(a, b)));
    this.sungai.closePath();
    for (const g of [-0.24, 0.08, 0.27]) {
      const j = new Path2D();
      for (let i = 0; i <= 60; i++) {
        const u = -0.6 + (i / 60) * (BARIS - 3);
        const [a, b] = this.p(this.tengahSungai(u) + g * this.lebarSungai(u), u);
        if (i) j.lineTo(a, b);
        else j.moveTo(a, b);
      }
      this.kilau.push(j);
    }
    const u = 4.1;
    const [px, py] = this.p(this.tengahSungai(u), u);
    this.perahu = { x: px, y: py, s: (this.U / this.dalam(u)) * 0.3 };
  }

  private tambahPetak(k: number, x0: number, x1: number, m0: number, m1: number, r: () => number) {
    const jauh = 1.13 ** k;
    const px = 0.028 * jauh;
    const pu = 0.055;
    const sisi = (x: number, m: number, t: number) => x + m * (t - 0.5);
    const titik: Titik[] = [];
    for (let i = 0; i <= 5; i++) titik.push(this.p(sisi(x0, m0, 0) + px + ((x1 - x0 + (m1 - m0) * -0.5 - 2 * px) * i) / 5, k + pu));
    for (let i = 1; i <= 3; i++) titik.push(this.p(sisi(x1, m1, i / 3) - px, k + pu + ((1 - 2 * pu) * i) / 3));
    for (let i = 5; i >= 0; i--) titik.push(this.p(sisi(x0, m0, 1) + px + ((sisi(x1, m1, 1) - sisi(x0, m0, 1) - 2 * px) * i) / 5, k + 1 - pu));
    for (let i = 2; i >= 1; i--) titik.push(this.p(sisi(x0, m0, i / 3) + px, k + pu + ((1 - 2 * pu) * i) / 3));
    if (titik.every(([x]) => x < -20) || titik.every(([x]) => x > this.o.w + 20)) return;
    const jalur = new Path2D();
    titik.forEach(([a, b], i) => (i ? jalur.lineTo(a, b) : jalur.moveTo(a, b)));
    jalur.closePath();

    // alur tanam memanjang ke cakrawala
    const alur = new Path2D();
    const n = Math.max(3, Math.round(((x1 - x0) / jauh) * (k < 5 ? 11 : 5)));
    if (k < 9)
      for (let i = 1; i < n; i++) {
        const t = i / n;
        for (let j = 0; j <= 3; j++) {
          const v = j / 3;
          const x = sisi(x0, m0, v) + (sisi(x1, m1, v) - sisi(x0, m0, v)) * t;
          const [a, b] = this.p(x, k + pu + (1 - 2 * pu) * v);
          if (j) alur.lineTo(a, b);
          else alur.moveTo(a, b);
        }
      }

    const kering = (x: number, u: number, jarak: number) => Math.abs(x - this.tengahSungai(u)) > this.lebarSungai(u) / 2 + jarak;

    const padi: Rumpun[] = [];
    if (k < BARIS_DEKAT) {
      const kolom = Math.round((x1 - x0) * 8.5);
      const deret = 5 - k;
      for (let j = deret - 1; j >= 0; j--)
        for (let i = 0; i < kolom; i++) {
          const v = (j + 0.5 + (r() - 0.5) * 0.35) / deret;
          const u = k + pu + (1 - 2 * pu) * v;
          const x = sisi(x0, m0, v) + (sisi(x1, m1, v) - sisi(x0, m0, v)) * ((i + 0.5 + (r() - 0.5) * 0.3) / kolom);
          if (!kering(x, u, 0.05)) continue;
          const [a, b] = this.p(x, u);
          if (a < -10 || a > this.o.w + 10) continue;
          padi.push({ x: a, y: b, t: (this.U / this.dalam(u)) * (0.125 + r() * 0.045), fase: r() * 6.28, geser: 0, laju: 0 });
        }
    }

    const rumah: Rumah[] = [];
    const jml = Math.max(1, Math.round((x1 - x0) / (0.62 * jauh)));
    for (let i = 0; i < jml; i++) {
      const v = 0.34 + r() * 0.12;
      const x = sisi(x0, m0, v) + (sisi(x1, m1, v) - sisi(x0, m0, v)) * ((i + 0.5) / jml);
      const l = 0.5 * jauh * (0.88 + r() * 0.24);
      if (!kering(x, k + v, l * 0.62)) continue;
      const [a, b] = this.p(x, k + v);
      rumah.push({
        x: a,
        y: b,
        l: (l * this.U) / this.dalam(k + v),
        dinding: DINDING[Math.floor(r() * 4)]!,
        atap: ATAP[Math.floor(r() * 4)]!,
        nyala: r() < 0.55,
      });
    }

    // warna: makin jauh makin kena cahaya fajar, paling dekat sedikit teduh
    const tergenang = r() < 0.13;
    let warna = tergenang ? AIR : PADI[Math.floor(r() * PADI.length)]!;
    const tengah = titik.reduce((s, t) => s + t[0], 0) / titik.length;
    const dekatMatahari = Math.exp(-(((tengah - this.cx) / (this.o.w * 0.34)) ** 2));
    const jauhnya = k / (BARIS - 1);
    warna = campur(warna, FAJAR, jauhnya ** 1.6 * (0.16 + 0.42 * dekatMatahari));
    warna = campur(warna, MALAM, 0.16 * jepit(1 - k / 3.2) + 0.2 * (1 - dekatMatahari) * jepit(1 - Math.abs(k - 6) / 14));
    this.petak.push({ baris: k, jalur, alur, tebalAlur: Math.max(0.5, 1.9 / (1 + k * 0.45)), warna, padi: tergenang ? padi.filter((_, i) => i % 3 === 0) : padi, rumah, v: 0, target: 0, mulai: 0, basah: false, genang: tergenang, cap: 0 });
  }

  /** Atlas rumpun padi: satu baris per petak dekat, satu kolom per kemiringan. */
  private cetakPadi() {
    const dekat = this.petak.filter((p) => p.padi.length);
    dekat.forEach((p, i) => (p.cap = i));
    const t = Math.min(64, Math.max(12, ...dekat.map((p) => p.padi[0]!.t)) * this.dpr);
    const lebar = Math.ceil(t * 2.9);
    const tinggi = Math.ceil(t * 1.08);
    this.cap = { lebar, tinggi, t };
    this.atlas = document.createElement("canvas");
    this.atlas.width = lebar * LANGKAH_CONDONG;
    this.atlas.height = Math.max(1, tinggi * dekat.length);
    const c = this.atlas.getContext("2d")!;
    c.lineCap = "round";
    for (const p of dekat) {
      const batang = p.genang ? BIBIT : p.warna;
      for (let j = 0; j < LANGKAH_CONDONG; j++) {
        const x = lebar * (j + 0.5);
        const y = tinggi * (p.cap + 1) - 1;
        const miring = ((j / (LANGKAH_CONDONG - 1)) * 2 - 1) * CONDONG_MAKS;
        const s = miring * t;
        c.lineWidth = Math.max(1.1, t * 0.062);
        c.strokeStyle = css(campur(batang, MALAM, 0.2));
        c.beginPath();
        c.moveTo(x - t * 0.1, y);
        c.quadraticCurveTo(x - t * 0.16, y - t * 0.5, x - t * 0.36 + s * 0.7, y - t * 0.72);
        c.moveTo(x + t * 0.1, y);
        c.quadraticCurveTo(x + t * 0.14, y - t * 0.55, x + t * 0.34 + s * 0.85, y - t * 0.78);
        c.stroke();
        c.strokeStyle = css(campur(batang, [255, 244, 170], 0.42));
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + s * 0.2, y - t * 0.6, x + s, y - t * (0.97 - 0.12 * Math.min(1, Math.abs(miring))));
        c.stroke();
      }
    }
  }

  /* ---------- keadaan ---------- */

  get total() {
    return this.petak.length;
  }

  /** Atur berapa bagian yang jadi atap. langsung = tanpa gerak. */
  atur(bagian: number, kini: number, langsung = false) {
    const jumlah = petakAtap(bagian, this.total);
    let berubah = 0;
    const turun = this.urut.filter((i, n) => n >= jumlah && this.petak[i]!.target === 1).length;
    this.urut.forEach((i, n) => {
      const p = this.petak[i]!;
      const t = n < jumlah ? 1 : 0;
      if (p.target === t) return;
      p.target = t;
      p.basah = t === 0;
      // mengembalikan banyak petak sekaligus: berurutan, seluruhnya tetap sekitar 1,6 detik
      const jeda = t === 0 && turun > 4 ? Math.min(40, 750 / turun) : t === 1 ? 14 : 0;
      p.mulai = kini + berubah * jeda;
      berubah++;
      if (langsung) p.v = t;
    });
    if (berubah) this.kotor = true;
  }

  /* ---------- menggambar ---------- */

  private warnaTanah(p: Petak): RGB {
    if (p.v <= 0) return p.warna;
    const redup = campur(p.basah ? AIR : TANAH, MALAM, 0.18);
    if (p.v < 0.36) return campur(p.warna, redup, p.v / 0.36);
    return campur(redup, campur(TANAH, MALAM, 0.22), jepit((p.v - 0.36) * 3));
  }

  private latar(c: CanvasRenderingContext2D) {
    const { w, h } = this.o;
    const { hy, cx } = this;
    const langit = c.createLinearGradient(0, 0, 0, hy);
    langit.addColorStop(0, "#0d1b2e");
    langit.addColorStop(0.42, "#1b3a58");
    langit.addColorStop(0.72, "#4a6b83");
    langit.addColorStop(0.9, "#c99b6a");
    langit.addColorStop(1, "#f6bd6b");
    c.fillStyle = langit;
    c.fillRect(0, 0, w, hy + 2);

    // pendar matahari
    const R = Math.min(w * 0.42, hy * 0.95);
    const pendar = c.createRadialGradient(cx, hy, 0, cx, hy, R);
    pendar.addColorStop(0, "rgb(255 214 128 / .75)");
    pendar.addColorStop(0.35, "rgb(255 190 100 / .28)");
    pendar.addColorStop(1, "rgb(255 180 90 / 0)");
    c.fillStyle = pendar;
    c.fillRect(0, 0, w, hy + 2);

    this.gunung(c);

    c.fillStyle = PEMATANG;
    c.fillRect(0, hy, w, h - hy);
    for (const p of this.petak) {
      c.globalAlpha = 1;
      c.fillStyle = css(this.warnaTanah(p));
      c.fill(p.jalur);
      const hijau = jepit(1 - p.v / 0.36);
      if (hijau > 0) {
        c.globalAlpha = hijau;
        c.strokeStyle = "rgb(245 240 190 / .17)";
        c.lineWidth = p.tebalAlur;
        c.stroke(p.alur);
      }
    }
    c.globalAlpha = 1;

    // Cimanuk memantulkan fajar di kejauhan, biru di dekat kita
    const air = c.createLinearGradient(0, hy, 0, h);
    air.addColorStop(0, "#ffe2a4");
    air.addColorStop(0.1, "#f3cf9c");
    air.addColorStop(0.3, "#7fc3e6");
    air.addColorStop(0.62, "#4a9fd0");
    air.addColorStop(1, "#27628c");
    c.lineJoin = "round";
    c.strokeStyle = "#1d3a2e";
    c.lineWidth = 5;
    c.stroke(this.sungai);
    c.fillStyle = air;
    c.fill(this.sungai);
    c.globalAlpha = 1;

    // kabut tipis di cakrawala
    const kabut = c.createLinearGradient(0, hy - 6, 0, hy + (h - hy) * 0.16);
    kabut.addColorStop(0, "rgb(250 200 130 / .55)");
    kabut.addColorStop(1, "rgb(250 200 130 / 0)");
    c.fillStyle = kabut;
    c.fillRect(0, hy - 6, w, (h - hy) * 0.16 + 6);

    for (const p of this.petak) if (p.baris >= BARIS_DEKAT && p.v > 0.36) for (const r of p.rumah) this.rumah(c, r, p.v);
  }

  private gunung(c: CanvasRenderingContext2D) {
    const { w } = this.o;
    const { hy, cx } = this;
    const R = Math.min(this.o.h * 0.052, 46);
    // matahari berbentuk mangga
    const mx = cx + R * 0.4;
    const my = hy - R * 1.15;
    if (!this.o.tanpaMatahari) {
      c.save();
      c.translate(mx, my);
      c.rotate(0.16);
      c.scale(R / 15, R / 15);
      c.translate(-15, -22);
      c.fillStyle = "#ffdc8c";
      c.fill(new Path2D(JALUR_MANGGA));
      c.fillStyle = "#b9b04e";
      c.fill(new Path2D(JALUR_DAUN));
      c.restore();
    }

    // Ciremai dan perbukitan
    const T = Math.min(hy * 0.3, 120);
    const gx = cx - Math.max(w * 0.33, 170);
    const lereng = Math.max(w * 0.27, 190);
    const g = c.createLinearGradient(0, hy - T, 0, hy);
    g.addColorStop(0, "#27465f");
    g.addColorStop(1, "#6d7a7c");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(gx - lereng, hy + 2);
    c.bezierCurveTo(gx - lereng * 0.5, hy - T * 0.12, gx - lereng * 0.24, hy - T * 0.72, gx - lereng * 0.07, hy - T * 0.98);
    c.lineTo(gx - lereng * 0.052, hy - T * 0.985);
    c.quadraticCurveTo(gx - lereng * 0.01, hy - T * 0.925, gx + lereng * 0.03, hy - T * 0.955);
    c.lineTo(gx + lereng * 0.062, hy - T * 0.915);
    c.bezierCurveTo(gx + lereng * 0.26, hy - T * 0.62, gx + lereng * 0.52, hy - T * 0.14, gx + lereng * 1.1, hy + 2);
    c.fill();
    c.fillStyle = "#34584f";
    c.beginPath();
    c.moveTo(0, hy + 2);
    for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, hy - 5 - 5 * Math.sin(x * 0.006 + 1) - 2.5 * Math.sin(x * 0.031) - 1.4 * Math.sin(x * 0.11));
    c.lineTo(w, hy + 2);
    c.fill();
  }

  private rumah(c: CanvasRenderingContext2D, r: Rumah, v: number) {
    const t = jepit((v - 0.36) / 0.64);
    const s = 1.35;
    const naik = 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; // pantulan kecil
    const l = r.l;
    const dinding = l * 0.4 * naik;
    const atap = l * 0.36 * naik;
    const kiri = r.x - l / 2;
    const y = r.y;
    if (naik <= 0) return;
    if (l > 14) {
      c.fillStyle = "rgb(8 16 28 / .32)";
      c.beginPath();
      c.ellipse(r.x - l * 0.08, y, l * 0.62, l * 0.07, 0, 0, 6.3);
      c.fill();
    }
    c.fillStyle = r.dinding;
    c.fillRect(kiri + l * 0.07, y - dinding, l * 0.86, dinding);
    if (l > 14) {
      c.fillStyle = "rgb(13 27 46 / .16)";
      c.fillRect(kiri + l * 0.07, y - dinding, l * 0.86, dinding * 0.16);
      c.fillStyle = "#54392b";
      c.fillRect(r.x - l * 0.08, y - dinding * 0.68, l * 0.16, dinding * 0.68);
      c.fillStyle = r.nyala ? "#ffcf62" : "#46617a";
      c.fillRect(r.x - l * 0.33, y - dinding * 0.62, l * 0.14, dinding * 0.3);
      c.fillRect(r.x + l * 0.19, y - dinding * 0.62, l * 0.14, dinding * 0.3);
    }
    c.fillStyle = r.atap;
    c.beginPath();
    c.moveTo(kiri - l * 0.05, y - dinding);
    c.lineTo(kiri + l * 0.2, y - dinding - atap);
    c.lineTo(kiri + l * 0.8, y - dinding - atap);
    c.lineTo(kiri + l * 1.05, y - dinding);
    c.fill();
    if (l > 40) {
      c.strokeStyle = "rgb(40 14 8 / .22)";
      c.lineWidth = Math.max(1, l * 0.008);
      c.beginPath();
      for (let i = 1; i < 5; i++) {
        const q = i / 5;
        c.moveTo(kiri - l * 0.05 + l * 0.25 * q, y - dinding - atap * q);
        c.lineTo(kiri + l * 1.05 - l * 0.25 * q, y - dinding - atap * q);
      }
      c.stroke();
      c.fillStyle = "rgb(255 214 170 / .35)";
      c.fillRect(kiri + l * 0.2, y - dinding - atap, l * 0.6, Math.max(1, l * 0.018));
    }
  }

  /** Rumah yang sudah berdiri tidak berubah lagi, jadi cukup digambar sekali lalu ditempel. */
  private tempelRumah(c: CanvasRenderingContext2D, r: Rumah) {
    const w = r.l * 1.34;
    const h = r.l * 0.96;
    const kiri = r.x - w / 2;
    const atas = r.y - r.l * 0.86;
    if (!r.cetak) {
      r.cetak = document.createElement("canvas");
      r.cetak.width = Math.ceil(w * this.dpr);
      r.cetak.height = Math.ceil(h * this.dpr);
      const k = r.cetak.getContext("2d")!;
      k.setTransform(this.dpr, 0, 0, this.dpr, -kiri * this.dpr, -atas * this.dpr);
      this.rumah(k, r, 1);
    }
    c.drawImage(r.cetak, kiri, atas, r.cetak.width / this.dpr, r.cetak.height / this.dpr);
  }

  private lukisPerahu(c: CanvasRenderingContext2D, kini: number) {
    const { x, y, s } = this.perahu;
    c.save();
    c.translate(x, y + Math.sin(kini / 900) * s * 0.03);
    c.rotate(Math.sin(kini / 1300) * 0.03);
    c.scale(s / 40, s / 40);
    c.fillStyle = "rgb(8 30 50 / .3)";
    c.beginPath();
    c.ellipse(0, 3, 24, 3.4, 0, 0, 6.3);
    c.fill();
    c.fillStyle = "#e9573f";
    c.fill(new Path2D("M-25 -9C-16 -3 14 -3 26 -11C22 0 14 4 0 4C-14 4 -21 0 -25 -9Z"));
    c.fillStyle = "#f7f1e1";
    c.fill(new Path2D("M-1 -8L-1 -48L20 -11Z"));
    c.fillStyle = "#fdc130";
    c.fill(new Path2D("M-4 -8L-4 -40L-18 -10Z"));
    c.restore();
  }

  /** Gambar satu bingkai. Mengembalikan true selama masih ada yang bergerak selain angin. */
  bingkai(c: CanvasRenderingContext2D, kini: number, dt: number, o: { angin: boolean; kursor: Titik | null; riak: { x: number; y: number; t: number } | null }) {
    let bergerak = false;
    for (const p of this.petak) {
      if (p.v === p.target || kini < p.mulai) {
        if (p.v !== p.target) bergerak = true;
        continue;
      }
      const langkah = p.target === 1 ? dt / 500 : -dt / 850;
      p.v = jepit(p.v + langkah);
      bergerak = true;
    }
    if (bergerak || this.kotor) {
      this.dctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.dctx.clearRect(0, 0, this.o.w, this.o.h);
      this.latar(this.dctx);
      this.kotor = false;
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.diam, 0, 0);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    c.strokeStyle = "rgb(255 255 255 / .38)";
    c.lineCap = "round";
    this.kilau.forEach((j, i) => {
      c.lineWidth = 1.6;
      c.setLineDash([26 + i * 14, 150 + i * 60]);
      c.lineDashOffset = o.angin ? kini / (26 + i * 9) : i * 40;
      c.stroke(j);
    });
    c.setLineDash([]);
    this.lukisPerahu(c, o.angin ? kini : 0);

    // baris dekat: padi lalu rumah, dari belakang ke depan
    const { w } = this.o;
    const embus = ((kini % 7000) / 7000) * (w + 900) - 450;
    const dts = Math.min(dt, 40) / 1000;
    for (let k = BARIS_DEKAT - 1; k >= 0; k--) {
      for (const p of this.petak) {
        if (p.baris !== k) continue;
        const tinggi = jepit(1 - p.v / 0.36);
        if (tinggi <= 0 || !p.padi.length) continue;
        const { lebar: lc, tinggi: tc, t: tt } = this.cap;
        for (const r of p.padi) {
          let arah = 0;
          if (o.angin) {
            const g = (r.x - embus) / 130;
            arah = 0.1 * Math.sin(kini / 620 + r.fase * 0.5 + r.x * 0.01) + 0.62 * Math.exp(-g * g);
          }
          if (o.kursor) {
            const dx = r.x - o.kursor[0];
            const jarak = Math.hypot(dx, r.y - r.t * 0.5 - o.kursor[1]);
            if (jarak < 140) r.laju += (Math.sign(dx || 1) * (1 - jarak / 140) * 1.25 - r.geser) * 190 * dts;
          }
          if (o.riak) {
            const muka = (kini - o.riak.t) * 0.32;
            const jarak = Math.hypot(r.x - o.riak.x, r.y - o.riak.y);
            r.laju += Math.sign(r.x - o.riak.x || 1) * Math.exp(-(((jarak - muka) / 34) ** 2)) * jepit(1 - muka / 260) * 90 * dts;
          }
          r.laju += (-60 * r.geser - 14 * r.laju) * dts;
          r.geser += r.laju * dts;
          const condong = Math.max(-1, Math.min(1, (arah + r.geser) / CONDONG_MAKS));
          const kolom = Math.round(((condong + 1) / 2) * (LANGKAH_CONDONG - 1));
          const sk = (r.t * tinggi) / tt;
          c.drawImage(this.atlas, kolom * lc, p.cap * tc, lc, tc, r.x - (lc * sk) / 2, r.y - tc * sk, lc * sk, tc * sk);
        }
      }
      for (const p of this.petak) {
        if (p.baris !== k || p.v <= 0.36) continue;
        for (const r of p.rumah) {
          if (p.v < 1) this.rumah(c, r, p.v);
          else this.tempelRumah(c, r);
        }
      }
    }
    return bergerak;
  }
}
