// Sawah dilihat dari udara: petak melengkung mengikuti kontur tanah, bukan kotak papan catur.
// Petak menerang halus di dekat kursor, tertanam bertahap, dan bisa berubah jadi permukiman.
// Petak yang diam disimpan sebagai gambar; tiap bingkai hanya petak yang berubah yang digambar.

export type Pola = "kosong" | "hero" | "penuh" | "aliran";
type RGB = [number, number, number];
type Titik = [number, number];
type Rumah = { x: number; y: number; w: number; h: number; warna: [string, string, string] };

type Petak = {
  bentuk: Path2D;
  /** petak sampai tengah pematang: alas gelap di bawahnya, juga batas saat dihapus */
  alas: Path2D;
  /** garis kontur di sisi atas; hanya ini yang tampak selama tanahnya kosong */
  kontur: Path2D;
  larik: Path2D;
  /** pusat dan ukuran (px) */
  x: number;
  y: number;
  w: number;
  h: number;
  sudut: number;
  warna: RGB;
  isi: CanvasGradient;
  garis: string;
  /** kotak pembatas (px layar) dan letaknya di lembar cap */
  kotak: [x: number, y: number, w: number, h: number];
  cap: [x: number, y: number];
  nyala: string;
  rumah: Rumah[];
  /** 0-1: seberapa boleh tampak; petak di belakang tulisan diredupkan */
  redup: number;
  /** 0 = tanah kosong, 1 = tertanam */
  t: number;
  tujuT: number;
  /** 0 = sawah, 1 = permukiman */
  a: number;
  tujuA: number;
  mulai: number;
  /** sudah dihapus dari gambar diam karena sedang berubah */
  lepas: boolean;
  /** nilai tanam di tepi hamparan (pola hero dan aliran): sebagian saja, supaya sawahnya larut ke garis kontur */
  awal: number;
  /** tertanam penuh begitu nilai `penuh` melewati ambang ini; Infinity = selalu kosong */
  ambang: number;
  /** pola aliran: singgahan ke berapa yang menyalakannya */
  ke: number;
  acak: number;
  /** terang sekarang (0-1) dan awal denyutnya */
  l: number;
  denyut: number;
};

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const campur = (a: RGB, b: RGB, t: number): RGB => a.map((x, i) => x + (b[i]! - x) * t) as RGB;
const css = (c: RGB, alfa = 1) => `rgb(${c.map(Math.round).join(" ")} / ${alfa})`;
const jepit = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const halus = (a: number, b: number, x: number) => {
  const t = jepit((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** umur padi, dari bibit sampai siap panen; warna logo yang sedikit diredam */
const PADI = ["#1f5f52", "#337049", "#53853f", "#7ea043", "#b3bd45", "#e9b63c"].map(hex);
/** cahaya di tanah kosong: sungai di atas, panen di bawah */
const SAPUAN = ["#5db8ea", "#46a6a4", "#6c9a43", "#a4bd45", "#fdc130"].map(hex);
const GADING = hex("#fff3c4");
const MALAM = hex("#0d1b2e");
const LANGIT = hex("#a8d8ee");
const AIR = hex("#2f7ea9");
const TANAH = hex("#30323c");
const PEMATANG = "#143633";
const GENTENG = ["#c9583a", "#d2694a", "#b34a33", "#c66a4e", "#9f4a3b"].map(hex);

const SAMAR = 0.12;
const DENYUT = 3200;
const ANGIN = 5200;

function tangga(warna: RGB[], t: number): RGB {
  const x = jepit(t) * (warna.length - 1);
  const i = Math.min(warna.length - 2, Math.floor(x));
  return campur(warna[i]!, warna[i + 1]!, x - i);
}

/** acak yang selalu sama untuk petak yang sama */
function cacah(x: number, y: number, benih: number) {
  let h = (x * 374761393 + y * 668265263 + benih * 144269) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function derau(x: number, y: number, benih: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = halus(0, 1, x - xi);
  const v = halus(0, 1, y - yi);
  const a = cacah(xi, yi, benih) + (cacah(xi + 1, yi, benih) - cacah(xi, yi, benih)) * u;
  const b = cacah(xi, yi + 1, benih) + (cacah(xi + 1, yi + 1, benih) - cacah(xi, yi + 1, benih)) * u;
  return a + (b - a) * v;
}

const antara = (a: Titik, b: Titik, t: number): Titik => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** titik sejauh d dari a ke arah b */
const maju = (a: Titik, b: Titik, d: number) => antara(a, b, Math.min(0.5, d / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)));
/** titik kendali supaya lengkungnya melewati m */
const kendali = (a: Titik, m: Titik, b: Titik): Titik => [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];

export type OpsiKisi = {
  w: number;
  h: number;
  sel: number;
  /** jumlah petak pasti (simulator); tanpa ini petaknya bersusun bebas mengikuti kontur */
  tetap?: [kolom: number, baris: number];
  benih: number;
  pola: Pola;
  /** lebar pudar cahaya di sekitar tulisan, dalam petak */
  pudar: number;
  larut?: Larut;
};

/** tepi yang memudar, bagian dari tinggi atau lebar. Digambar di kanvas; mask CSS jauh lebih berat saat digulir */
export type Larut = { atas?: number; bawah?: number; sisi?: number };

export function larutkan(c: CanvasRenderingContext2D, w: number, h: number, { atas = 0, bawah = 0, sisi = 0 }: Larut) {
  const hapus = (x0: number, y0: number, x1: number, y1: number, kotak: [number, number, number, number]) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "#000");
    g.addColorStop(0.5, "rgb(0 0 0 / .5)");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(...kotak);
  };
  c.globalAlpha = 1;
  c.globalCompositeOperation = "destination-out";
  if (atas) hapus(0, 0, 0, h * atas, [0, 0, w, h * atas]);
  if (bawah) hapus(0, h, 0, h * (1 - bawah), [0, h * (1 - bawah), w, h * bawah]);
  if (sisi) {
    hapus(0, 0, w * sisi, 0, [0, 0, w * sisi, h]);
    hapus(w, 0, w * (1 - sisi), 0, [w * (1 - sisi), 0, w * sisi, h]);
  }
  c.globalCompositeOperation = "source-over";
}

export class Kisi {
  petak: Petak[] = [];
  private urut: Petak[] = [];
  private diam = document.createElement("canvas");
  private d: CanvasRenderingContext2D;
  private sungai: HTMLCanvasElement | null = null;
  private capSawah: HTMLCanvasElement | null = null;
  private capAtap: HTMLCanvasElement | null = null;
  /** kiri dan lebar bagian kanvas yang berisi sungai */
  private kotakSungai: [number, number] = [0, 0];
  private angin = -1;
  private tuju: Titik | null = null;
  private kini: Titik | null = null;
  /** kuat cahaya kursor, 0-1 */
  private sorot = 0;

  constructor(
    readonly o: OpsiKisi,
    private dpr: number,
  ) {
    this.diam.width = Math.round(o.w * dpr);
    this.diam.height = Math.round(o.h * dpr);
    this.d = this.diam.getContext("2d")!;
    this.d.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.susun();
  }

  /* ---------- bentuk ---------- */

  private susun() {
    const { w, h, sel: s, tetap, benih } = this.o;
    if (tetap) {
      // jumlahnya pasti, jadi susunannya berjajar; garisnya tetap melengkung, tepinya lurus
      const [kolom, baris] = tetap;
      const v = (c: number, r: number): Titik => [
        c * s + Math.sin(r * 0.42 + c * 0.13 + benih) * s * 0.3 * jepit(Math.min(c, kolom - c)),
        r * s + Math.sin(c * 0.26 + r * 0.16 + benih) * s * 0.42 * jepit(Math.min(r, baris - r)),
      ];
      for (let r = 0; r < baris; r++) for (let c = 0; c < kolom; c++) this.tambah(v(c, r), v(c + 0.5, r), v(c + 1, r), v(c + 1, r + 1), v(c + 0.5, r + 1), v(c, r + 1), c, r);
    } else {
      const H = s * 0.8;
      const L = Math.max(260, w * 0.24);
      const kontur = (x: number, r: number) => r * H + s * 1.9 * Math.sin(x / L + r * 0.15 + benih) + s * 0.62 * Math.sin(x / (L * 0.45) - r * 0.24 + benih * 1.7);
      const lereng = (x: number, r: number) => (kontur(x + 4, r) - kontur(x - 4, r)) / 8;
      for (let r = -4; r * H < h + s * 3; r++) {
        let x = -s * (1 + cacah(r, 0, benih) * 4);
        for (let c = 0; x < w + s; c++) {
          const x2 = x + s * (1.7 + 3.4 * cacah(c, r, benih + 21) ** 1.4);
          // galengan tegak lurus kontur
          const titik = (px: number, bawah: 0 | 1): Titik => {
            const qx = px + (bawah ? -1 : 1) * lereng(px, r + 0.5) * H * 0.5;
            return [qx, kontur(qx, r + bawah)];
          };
          const m = (x + x2) / 2;
          this.tambah(titik(x, 0), titik(m, 0), titik(x2, 0), titik(x2, 1), titik(m, 1), titik(x, 1), c, r);
          x = x2;
        }
      }
    }

    // permukiman merambat dari beberapa titik, seperti di lapangan, bukan muncul acak merata
    const inti = [0, 1, 2, 3].map((i) => [cacah(i, 1, benih) * w, cacah(i, 2, benih) * h, i * 1.7 * s] as const);
    const nilai = new Map(this.petak.map((p) => [p, Math.min(...inti.map(([x, y, tunda]) => Math.hypot(p.x - x, (p.y - y) * 1.2) + tunda)) + p.acak * 4 * s]));
    this.urut = this.petak.filter((p) => p.ambang < Infinity).sort((a, b) => nilai.get(a)! - nilai.get(b)!);
    if (this.bersungai) this.lukisSungai();
    this.buatCap();
  }

  /**
   * Tiap petak dilukis sekali sebagai cap: satu lembar versi sawah, satu lembar versi permukiman.
   * Sesudah itu semua perubahan hanya menempel cap, yang jauh lebih ringan daripada mengisi ratusan lengkung tiap bingkai.
   */
  private buatCap() {
    const daftar = this.petak.filter((p) => p.ambang < Infinity || p.ke >= 0).sort((a, b) => a.kotak[3] - b.kotak[3]);
    if (!daftar.length) return;
    const lebar = 2048;
    let [x, y, tinggi] = [0, 0, 0];
    for (const p of daftar) {
      if (x + p.kotak[2] > lebar) [x, y, tinggi] = [0, y + tinggi, 0];
      p.cap = [x, y];
      x += p.kotak[2];
      tinggi = Math.max(tinggi, p.kotak[3]);
    }
    const lembar = (gambar: (c: CanvasRenderingContext2D, p: Petak) => void) => {
      const el = document.createElement("canvas");
      el.width = lebar;
      el.height = y + tinggi;
      const c = el.getContext("2d")!;
      for (const p of daftar) {
        c.setTransform(this.dpr, 0, 0, this.dpr, p.cap[0] - p.kotak[0], p.cap[1] - p.kotak[1]);
        gambar(c, p);
      }
      return el;
    };
    this.capSawah = lembar((c, p) => {
      c.fillStyle = PEMATANG;
      c.fill(p.alas);
      c.fillStyle = p.isi;
      c.fill(p.bentuk);
      c.strokeStyle = p.garis;
      c.lineWidth = Math.max(0.8, this.o.sel * 0.026);
      c.stroke(p.larik);
    });
    if (this.urut.length) this.capAtap = lembar((c, p) => this.permukiman(c, p));
  }

  private tempel(c: CanvasRenderingContext2D, lembar: HTMLCanvasElement | null, p: Petak, k = 1) {
    if (!lembar) return;
    const [x, y, w, h] = p.kotak;
    const d = this.dpr;
    c.drawImage(lembar, p.cap[0], p.cap[1], w, h, (x + (w * (1 - k)) / 2) / d, (y + (h * (1 - k)) / 2) / d, (w * k) / d, (h * k) / d);
  }

  private get bersungai() {
    return (this.o.pola === "hero" || this.o.pola === "penuh") && !this.o.tetap;
  }
  private pusatSungai(y: number) {
    const { w, h } = this.o;
    const t = y / h;
    return w * ((w < 700 ? 0.93 : 0.87) + 0.055 * Math.sin(t * 5.2 + 0.6) + 0.02 * Math.sin(t * 10.5));
  }
  private lebarSungai(y: number) {
    return this.o.sel * (this.o.w < 700 ? 0.66 : 1) * (0.8 + (y / this.o.h) * 0.55 + 0.12 * Math.sin((y / this.o.h) * 17));
  }

  private tambah(tl: Titik, tm: Titik, tr: Titik, br: Titik, bm: Titik, bl: Titik, c: number, r: number) {
    const { w: W, h: H, sel: s, benih, pola, tetap } = this.o;
    const x = (tl[0] + tr[0] + br[0] + bl[0]) / 4;
    const y = (tm[1] + bm[1]) / 2;
    const w = (tr[0] - tl[0] + br[0] - bl[0]) / 2;
    const h = bm[1] - tm[1];
    if (x < -w || x > W + w || y < -h || y > H + h) return;

    // disusutkan sedikit untuk pematang, lalu sudutnya dibulatkan
    const celah = Math.max(1.3, s * 0.04);
    const susut = ([px, py]: Titik): Titik => [x + (px - x) * (1 - celah / w), y + (py - y) * (1 - celah / h)];
    const [a, am, b, d, dm, e] = [tl, tm, tr, br, bm, bl].map(susut) as [Titik, Titik, Titik, Titik, Titik, Titik];
    const j = Math.min(w, h) * (tetap ? 0.13 : 0.2);
    const bentuk = new Path2D();
    bentuk.moveTo(...maju(a, b, j));
    bentuk.quadraticCurveTo(...kendali(a, am, b), ...maju(b, a, j));
    bentuk.quadraticCurveTo(...b, ...maju(b, d, j));
    bentuk.lineTo(...maju(d, b, j));
    bentuk.quadraticCurveTo(...d, ...maju(d, e, j));
    bentuk.quadraticCurveTo(...kendali(d, dm, e), ...maju(e, d, j));
    bentuk.quadraticCurveTo(...e, ...maju(e, a, j));
    bentuk.lineTo(...maju(a, e, j));
    bentuk.quadraticCurveTo(...a, ...maju(a, b, j));
    bentuk.closePath();

    const alas = new Path2D();
    alas.moveTo(...tl);
    alas.quadraticCurveTo(...kendali(tl, tm, tr), ...tr);
    alas.lineTo(...br);
    alas.quadraticCurveTo(...kendali(br, bm, bl), ...bl);
    alas.closePath();
    const kontur = new Path2D();
    kontur.moveTo(...tl);
    kontur.quadraticCurveTo(...kendali(tl, tm, tr), ...tr);

    // larik tanam mengikuti lengkung petaknya
    const larik = new Path2D();
    const n = Math.max(2, Math.round(h / Math.max(5, s * 0.15)));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const kiri = antara(a, e, t);
      const kanan = antara(b, d, t);
      larik.moveTo(...antara(kiri, kanan, 0.05));
      larik.quadraticCurveTo(...kendali(kiri, antara(am, dm, t), kanan), ...antara(kiri, kanan, 0.95));
    }

    const nx = x / W;
    const ny = y / H;
    const acak = cacah(c, r, benih);
    const sudut = Math.atan2(tr[1] - tl[1], tr[0] - tl[0]);
    // sawah dikelola per hamparan: petak bertetangga seumur, sebagian baru digenangi dan memantulkan langit
    const px = x / s;
    const py = y / s;
    const umur = derau(px / 12, py / 7, benih) * 1.06 + derau(px / 5, py / 2, benih + 9) * 0.24 - 0.04;
    const genang = !tetap && derau(px / 7, py / 4, benih + 40) > 0.8;
    // cahaya dari kanan atas: lereng yang menghadapnya lebih terang
    const lereng = jepit(-sudut * 1.2 + (acak - 0.5) * 0.14, -0.34, 0.34);
    const dasar = genang ? campur(AIR, tangga(PADI, 0.3), 0.3) : tangga(PADI, umur);
    const warna = lereng > 0 ? campur(dasar, GADING, lereng * 0.7) : campur(dasar, MALAM, -lereng * 0.75);
    const isi = this.d.createLinearGradient(x + w * 0.35, y - h * 0.6, x - w * 0.35, y + h * 0.6);
    isi.addColorStop(0, css(campur(warna, genang ? LANGIT : GADING, genang ? 0.5 : 0.17)));
    isi.addColorStop(0.5, css(warna));
    isi.addColorStop(1, css(campur(warna, MALAM, 0.17)));

    const sempit = W < 700;
    let awal = 0;
    let ambang = pola === "penuh" ? 0 : Infinity;
    let ke = -1;
    if (pola === "hero") {
      const tepi = sempit ? 0.56 - 0.08 * nx : 0.6 - 0.5 * halus(0.42, 0.9, nx);
      const lebat = (ny - tepi + 0.04 * Math.sin(nx * 11 + 1)) / 0.24 + (acak - 0.5) * 0.3;
      awal = Math.round(halus(-0.1, 1.05, lebat) * 20) / 20;
      ambang = awal === 1 ? 0 : jepit((tepi - ny) / Math.max(0.2, tepi) + acak * 0.22, 0.08, 1);
    }
    if (pola === "aliran" && !sempit) {
      ke = Math.min(5, Math.floor(ny * 6));
      const jarak = (nx - (0.5 + 0.105 * Math.cos(Math.PI * ke))) * (ke % 2 === 0 ? -1 : 1); // seberang dari tulisan
      const lebat = jarak - w / W / 2 > -0.07 ? 2 - Math.max(0, jarak) * 4.2 - Math.abs(ny * 6 - ke - 0.5) * 1.5 + (acak - 0.5) * 0.4 : 0;
      awal = Math.round(halus(0.05, 0.95, lebat) * 20) / 20;
      if (!awal) ke = -1;
    }

    const banyak = Math.max(1, Math.round(w / (s * 0.8)));
    const rumah = Array.from({ length: banyak }, (_, i): Rumah => {
      const g = GENTENG[Math.floor(cacah(c * 7 + i, r, benih + 5) * 4.99)]!;
      const rw = (w / banyak) * (0.66 + cacah(i, c, r) * 0.1);
      const u = (i + 0.5) / banyak - 0.5;
      const geser = (cacah(i + 3, c, r) - 0.5) * h * 0.08;
      return { x: u * w * 0.94, y: geser, w: rw, h: h * 0.56, warna: [css(campur(g, GADING, 0.2)), css(campur(g, MALAM, 0.26)), css(campur(g, GADING, 0.55))] };
    });

    const xs = [tl, tr, br, bl].map((q) => q[0]);
    const ys = [tl, tm, tr, br, bm, bl].map((q) => q[1]);
    const kx = Math.floor(Math.min(...xs) * this.dpr) - 2;
    const ky = Math.floor(Math.min(...ys) * this.dpr) - 4;
    const kotak: Petak["kotak"] = [kx, ky, Math.ceil(Math.max(...xs) * this.dpr) + 2 - kx, Math.ceil(Math.max(...ys) * this.dpr) + 4 - ky];

    this.petak.push({
      kotak, cap: [0, 0],
      bentuk, alas, kontur, larik, x, y, w, h, sudut, warna, isi, rumah, awal, ambang, ke, acak,
      garis: css(campur(warna, genang ? LANGIT : MALAM, genang ? 0.35 : 0.5), 0.24),
      nyala: css(campur(ambang < Infinity || ke >= 0 ? warna : tangga(SAPUAN, ny + (nx - 0.5) * 0.3), GADING, 0.3)),
      redup: 1, t: 0, tujuT: ambang <= 0 ? 1 : pola === "hero" ? awal : 0, a: 0, tujuA: 0, mulai: 0, lepas: false, l: 0, denyut: -1,
    });
  }

  /** sungai satu pita utuh dengan pantulan langit, digambar sekali */
  private lukisSungai() {
    const { w, h } = this.o;
    const el = (this.sungai = document.createElement("canvas"));
    el.width = this.diam.width;
    el.height = this.diam.height;
    const c = el.getContext("2d")!;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const pita = (melar: number, geser = 0) => {
      const p = new Path2D();
      const n = 60;
      for (let i = 0; i <= n; i++) p.lineTo(this.pusatSungai((i / n) * h) + (geser - melar) * this.lebarSungai((i / n) * h), (i / n) * h);
      for (let i = n; i >= 0; i--) p.lineTo(this.pusatSungai((i / n) * h) + (geser + melar) * this.lebarSungai((i / n) * h), (i / n) * h);
      return p;
    };
    c.fillStyle = "#102f38";
    c.fill(pita(0.78));
    const g = c.createLinearGradient(0, 0, w * 0.1, h);
    g.addColorStop(0, "#3a8fbd");
    g.addColorStop(0.3, "#2c78a5");
    g.addColorStop(0.55, "#4a9fcb");
    g.addColorStop(0.8, "#2b769f");
    g.addColorStop(1, "#3f93c0");
    c.fillStyle = g;
    c.fill(pita(0.68));
    // langit terpantul lembut di satu sisi, dasar sungai lebih gelap di sisi lain
    c.save();
    c.clip(pita(0.68));
    c.filter = `blur(${Math.round(this.o.sel * 0.26 * this.dpr)}px)`;
    c.fillStyle = "rgb(200 233 249 / .24)";
    c.fill(pita(0.2, 0.42));
    c.fillStyle = "rgb(9 38 60 / .42)";
    c.fill(pita(0.16, -0.62));
    c.restore();
    const tepi = Array.from({ length: 41 }, (_, i) => (i / 40) * h).flatMap((y) => [this.pusatSungai(y) - this.lebarSungai(y), this.pusatSungai(y) + this.lebarSungai(y)]);
    const kiri = Math.max(0, Math.floor(Math.min(...tepi) * this.dpr));
    this.kotakSungai = [kiri, Math.min(el.width, Math.ceil(Math.max(...tepi) * this.dpr)) - kiri];
  }

  /* ---------- keadaan ---------- */

  get jumlahSawah() {
    return this.urut.length;
  }
  get jumlahAtap() {
    return this.urut.reduce((n, p) => n + p.tujuA, 0);
  }

  /** Jadikan tepat `jumlah` petak permukiman. Yang sudah dipilih pengguna dipertahankan. */
  atur(jumlah: number, kini: number, langsung = false) {
    let selisih = jumlah - this.jumlahAtap;
    if (!selisih) return;
    const naik = selisih > 0;
    const daftar = naik ? this.urut : [...this.urut].reverse();
    const jeda = Math.min(18, 900 / Math.abs(selisih));
    let n = 0;
    for (const p of daftar) {
      if (!selisih) break;
      if (p.tujuA === (naik ? 1 : 0)) continue;
      p.tujuA = naik ? 1 : 0;
      p.mulai = kini + n++ * jeda;
      if (langsung) p.a = p.tujuA;
      selisih += naik ? -1 : 1;
    }
    if (langsung) this.cetakSemua();
  }

  /** Lukis satu petak di bawah penunjuk. Mengembalikan jumlah atap sekarang, atau null kalau tidak berubah. */
  lukis(x: number, y: number, jadi: 0 | 1, kini: number) {
    const p = this.di(x, y);
    if (!p || p.tujuT === 0 || p.tujuA === jadi) return null;
    p.tujuA = jadi;
    p.mulai = kini;
    return this.jumlahAtap;
  }
  atapDi(x: number, y: number) {
    return this.di(x, y)?.tujuA ?? 0;
  }
  private di(x: number, y: number) {
    let hasil: Petak | undefined;
    let dekat = this.o.sel * 1.2;
    for (const p of this.petak) {
      const j = Math.hypot(p.x - x, p.y - y);
      if (j < dekat) [dekat, hasil] = [j, p];
    }
    return hasil;
  }

  /** Pola hero: tanah kosong ikut tertanam seiring `penuh` naik 0 → 1. */
  penuhi(penuh: number, kini: number, langsung = false) {
    this.tujukan((p) => (p.ambang <= penuh ? 1 : p.awal), kini, 260, langsung);
  }
  /** Pola aliran: singgahan sampai `lewat` tertanam. */
  alirkan(lewat: number, kini: number, langsung = false) {
    this.tujukan((p) => (p.ke >= 0 && p.ke <= lewat ? p.awal : 0), kini, 620, langsung);
  }
  private tujukan(nilai: (p: Petak) => number, kini: number, sebar: number, langsung: boolean) {
    for (const p of this.petak) {
      const t = nilai(p);
      if (p.tujuT === t) continue;
      p.tujuT = t;
      p.mulai = kini + p.acak * sebar;
      if (langsung) p.t = t;
    }
    if (langsung) this.cetakSemua();
  }

  /** Tanam semua: serempak, atau menyebar dari kanan bawah. */
  tanam(kini: number, langsung: boolean) {
    const { w, h } = this.o;
    for (const p of this.petak) {
      if (!p.tujuT) continue;
      if (langsung) p.t = p.tujuT;
      else p.mulai = kini + (Math.hypot(1 - p.x / w, 1 - p.y / h) * 0.95 + p.acak * 0.16) * 1000;
    }
    this.cetakSemua();
  }

  /** Redupkan petak di dekat baris tulisan. */
  hindari(kotak: DOMRect[]) {
    const lebar = this.o.pudar * this.o.sel;
    for (const p of this.petak) {
      let dekat = Infinity;
      for (const k of kotak) dekat = Math.min(dekat, Math.hypot(Math.max(k.left - p.x, 0, p.x - k.right), Math.max(k.top - p.y, 0, p.y - k.bottom)));
      p.redup = dekat === Infinity ? 1 : SAMAR + (1 - SAMAR) * halus(0, 1, dekat / lebar);
    }
    this.cetakSemua();
  }

  /* ---------- cahaya ---------- */

  /** Letak kursor; null = pergi. Cahayanya menyusul pelan, jadi geraknya mengalir. */
  kursor(x: number | null, y = 0) {
    this.tuju = x === null ? null : [x, y];
    if (this.tuju && (!this.kini || this.sorot < 0.02)) this.kini = [...this.tuju];
  }
  /** Beberapa petak bernapas sendiri, jadi hamparannya hidup juga di layar tanpa kursor. */
  denyut(n: number, kini: number) {
    for (let i = 0; i < n; i++) {
      const p = this.petak[Math.floor(Math.random() * this.petak.length)];
      if (p && p.denyut < 0) p.denyut = kini;
    }
  }
  embus(kini: number) {
    if (this.angin < 0) this.angin = kini;
  }

  /* ---------- menggambar ---------- */

  private permukiman(c: CanvasRenderingContext2D, p: Petak) {
    c.fillStyle = "#1d222c";
    c.fill(p.alas);
    c.fillStyle = css(TANAH);
    c.fill(p.bentuk);
    c.translate(p.x, p.y);
    c.rotate(p.sudut);
    const b = Math.max(0.5, this.o.sel * 0.035);
    for (const { x: tengah, y, w, h, warna } of p.rumah) {
      const x = tengah - w / 2;
      const atas = y - h / 2;
      c.fillStyle = "rgb(4 9 17 / .45)";
      c.fillRect(x + b, atas + b * 2, w + b, h + b);
      c.fillStyle = warna[0];
      c.fillRect(x, atas, w, h);
      c.fillStyle = warna[1];
      c.fillRect(x, y, w, h / 2);
      c.fillStyle = warna[2];
      c.fillRect(x, y - b / 2, w, b);
    }
  }

  private satu(c: CanvasRenderingContext2D, p: Petak) {
    if (p.t < 1) {
      // garis kontur samar di tanah kosong
      c.globalAlpha = 0.1 * p.redup * (1 - p.t);
      c.strokeStyle = css(GADING);
      c.lineWidth = 1;
      c.stroke(p.kontur);
    }
    if (p.t <= 0) return;
    const t = halus(0, 1, p.t);
    if (p.a < 1) {
      c.globalAlpha = p.redup * t;
      this.tempel(c, this.capSawah, p, 0.9 + 0.1 * t);
    }
    if (p.a > 0) {
      const a = halus(0, 1, p.a);
      c.globalAlpha = p.redup * t * a;
      this.tempel(c, this.capAtap, p, 0.9 + 0.1 * a);
    }
  }

  private cetakSemua() {
    this.d.clearRect(0, 0, this.o.w, this.o.h);
    for (const p of this.petak) {
      p.lepas = p.t !== p.tujuT || p.a !== p.tujuA;
      if (!p.lepas) this.satu(this.d, p);
    }
    this.d.globalAlpha = 1;
  }

  private hapus(p: Petak) {
    p.lepas = true;
    this.d.globalAlpha = 1;
    this.d.globalCompositeOperation = "destination-out";
    if (this.capSawah) this.tempel(this.d, this.capSawah, p);
    this.d.globalCompositeOperation = "source-over";
  }

  /** Gambar satu bingkai; true selama masih ada yang berubah. */
  bingkai(c: CanvasRenderingContext2D, kini: number, dt: number) {
    const s = this.o.sel;
    let sibuk = false;
    for (const p of this.petak) {
      if (p.t === p.tujuT && p.a === p.tujuA) continue;
      sibuk = true;
      if (!p.lepas) this.hapus(p);
      if (kini < p.mulai) continue;
      if (p.t !== p.tujuT) p.t = p.t < p.tujuT ? Math.min(p.tujuT, p.t + dt / 620) : Math.max(p.tujuT, p.t - dt / 620);
      if (p.a !== p.tujuA) p.a = jepit(p.a + (p.tujuA ? dt / 560 : -dt / 760));
      if (p.t === p.tujuT && p.a === p.tujuA) {
        p.lepas = false;
        this.satu(this.d, p);
        this.d.globalAlpha = 1;
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.drawImage(this.diam, 0, 0);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (sibuk) for (const p of this.petak) if (p.lepas) this.satu(c, p);

    if (this.kini && this.tuju) {
      const k = 1 - Math.exp(-dt / 90);
      const dx = this.tuju[0] - this.kini[0];
      const dy = this.tuju[1] - this.kini[1];
      this.kini = [this.kini[0] + dx * k, this.kini[1] + dy * k];
      if (Math.hypot(dx, dy) > 0.5) sibuk = true;
    }
    const tujuSorot = this.tuju ? 1 : 0;
    if (Math.abs(tujuSorot - this.sorot) > 0.004) {
      this.sorot += (tujuSorot - this.sorot) * (1 - Math.exp(-dt / (tujuSorot ? 160 : 420)));
      sibuk = true;
    } else this.sorot = tujuSorot;
    const depan = this.angin < 0 ? null : ((kini - this.angin) / ANGIN) * (this.o.w + this.o.h * 0.5 + s * 16) - s * 8;
    if (depan !== null) {
      sibuk = true;
      if (kini - this.angin > ANGIN) this.angin = -1;
    }

    // cahaya kursor dan angin masing-masing satu bidang yang hanya menempel pada yang sudah tergambar
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-atop";
    if (this.kini && this.sorot > 0.004) {
      const [x, y] = this.kini;
      const R = s * 5.2;
      const g = c.createRadialGradient(x, y, 0, x, y, R);
      for (const [di, kuat] of [[0, 0.5], [0.25, 0.35], [0.55, 0.13], [1, 0]] as const) g.addColorStop(di, css(GADING, kuat * this.sorot));
      c.fillStyle = g;
      c.fillRect(x - R, y - R, R * 2, R * 2);
    }
    if (depan !== null) {
      const R = s * 7;
      const g = c.createLinearGradient(depan - R, 0, depan - R + R * 1.6, R * 0.8);
      g.addColorStop(0, css(GADING, 0));
      g.addColorStop(0.5, css(GADING, 0.15));
      g.addColorStop(1, css(GADING, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, this.o.w, this.o.h);
    }
    c.globalCompositeOperation = "source-over";

    const jangkau = s * 3.4;
    const naik = 1 - Math.exp(-dt / 110);
    const turun = 1 - Math.exp(-dt / 620);
    for (const p of this.petak) {
      let tuju = 0;
      if (this.kini && this.tuju) {
        const j = Math.hypot(Math.max(0, Math.abs(p.x - this.kini[0]) - p.w * 0.3), p.y - this.kini[1]) / jangkau;
        if (j < 1.8) tuju = Math.exp(-j * j * 1.9) * (0.8 + p.acak * 0.2);
      }
      if (p.denyut >= 0) {
        const u = (kini - p.denyut) / DENYUT;
        if (u >= 1) p.denyut = -1;
        else {
          tuju = Math.max(tuju, Math.sin(Math.PI * u) ** 2 * (p.t < 0.5 ? 0.34 : 0.62));
          sibuk = true;
        }
      }
      const beda = tuju - p.l;
      if (Math.abs(beda) > 0.004) {
        p.l += beda * (beda > 0 ? naik : turun);
        sibuk = true;
      } else p.l = tuju;

      // di tanah kosong kursor memperlihatkan sawahnya; di sawah cukup cahaya kursor tadi
      const kosong = p.t < 0.5;
      const terang = kosong ? p.l * (p.ambang < Infinity ? 0.72 : 0.4) * p.redup : p.denyut >= 0 ? p.l * 0.3 * p.redup : 0;
      if (terang < 0.01) continue;
      c.globalAlpha = terang;
      if (kosong && p.ambang < Infinity) this.tempel(c, this.capSawah, p);
      else {
        c.fillStyle = p.nyala;
        c.fill(p.bentuk);
      }
    }
    if (this.sungai) {
      c.globalAlpha = 1;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const [x, l] = this.kotakSungai;
      c.drawImage(this.sungai, x, 0, l, this.sungai.height, x, 0, l, this.sungai.height);
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    if (this.o.larut) larutkan(c, this.o.w, this.o.h, this.o.larut);
    c.globalAlpha = 1;
    return sibuk;
  }
}
