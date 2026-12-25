"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "../ikon";
import { VisualIzin, VisualLapor, VisualLog, VisualPeta, VisualPraCek, VisualSimulator } from "./ilustrasi-alur";

// Roadmap demo berbentuk aliran sungai yang bermuara ke laut, seperti Cimanuk.
// Jalur sungai dihitung dari posisi tiap pelabuhan/stasiun (ResizeObserver), lalu "air" mengisi alur
// mengikuti scroll, dengan kapal di ujung air. Ujung air sejajar ~60% tinggi layar, tetapi "ditarik"
// ke tiap titik sandar sehingga kapal melambat dan berlabuh sejenak di setiap pelabuhan.
// Pelabuhan yang sudah disinggahi menyala dan ilustrasinya bergerak; yang belum, redup dan diam.
// Reduced motion: sungai langsung penuh, kapal bersandar di muara, semua pelabuhan menyala.

type DataStasiun = {
  href: string;
  judul: string;
  isi: string;
  cta: string;
  ikon: NamaIkon;
  tema: string;
  sdg: string;
  Visual: () => React.ReactNode;
};

const STASIUN: DataStasiun[] = [
  {
    href: "/peta?proyek=a",
    judul: "Cek satu proyek",
    isi: "Klik Proyek A di peta. Mesin aturan memeriksa sawah lindung, sempadan sungai, sempadan pantai, dan KDB, lalu menampilkan skor risiko beserta pasal dan cara menghitungnya.",
    cta: "Buka Proyek A",
    ikon: "map-pin",
    tema: "Transparansi",
    sdg: "SDG 16.6",
    Visual: VisualPeta,
  },
  {
    href: "/izin-janggal",
    judul: "Temukan izin janggal",
    isi: "PBG yang aktif di lokasi terlarang, atau KDB di izin yang jauh dari kondisi lapangan, ditandai sebagai indikasi untuk diverifikasi instansi.",
    cta: "Lihat daftar izin janggal",
    ikon: "file-alert",
    tema: "Antikorupsi",
    sdg: "SDG 16.5",
    Visual: VisualIzin,
  },
  {
    href: "/pra-cek",
    judul: "Pra-cek sebelum mengajukan",
    isi: "Mulai dari status sawahnya, lalu syarat dokumen dan tahapan beserta dasar hukumnya. Pungutan di luar ketentuan bisa langsung dilaporkan.",
    cta: "Coba pra-cek PBG",
    ikon: "calc",
    tema: "Efisiensi layanan",
    sdg: "SDG 16.5",
    Visual: VisualPraCek,
  },
  {
    href: "/simulator",
    judul: "Lihat dampaknya",
    isi: "Geser luas sawah yang dibangun, lalu lihat berapa ton beras hilang dan berapa orang yang biasa makan darinya. Simulasi edukatif.",
    cta: "Buka simulator sawah",
    ikon: "sawah",
    tema: "Bukti dampak",
    sdg: "SDG 16.7",
    Visual: VisualSimulator,
  },
  {
    href: "/lapor",
    judul: "Lapor dan kawal",
    isi: "Warga melapor tanpa login dan mendapat kode lacak. Dinas wajib memverifikasi dalam 5 hari kerja, dan pengembang atau pemilik rumah bisa memberi hak jawab.",
    cta: "Kirim laporan",
    ikon: "pena",
    tema: "Akuntabilitas",
    sdg: "SDG 16.7",
    Visual: VisualLapor,
  },
  {
    href: "/integritas",
    judul: "Uji log audit",
    isi: "Setiap perubahan status dirantai hash dan ditandatangani. Coba palsukan satu entri, dan browser kamu langsung menunjukkan di mana rantainya putus.",
    cta: "Cek integritas log",
    ikon: "shield-check",
    tema: "Akuntabilitas",
    sdg: "SDG 16.6",
    Visual: VisualLog,
  },
];

type Titik = { x: number; y: number };
type Geometri = { d: string; lebar: number; tinggi: number; simpul: Titik[] };

/**
 * Jalur sungai: dari puncak wadah, melewati tiap simpul, berakhir di simpul terakhir (muara).
 * Tiap ruas dibagi dua kurva kubik lewat titik tengah yang digeser ke samping (bergantian kiri/kanan),
 * sehingga sungai berkelok tetapi tetap melewati simpul secara tegak. y selalu naik → bisa dicari
 * panjang-untuk-y dengan pencarian biner.
 */
function bangunJalur(simpul: Titik[], amp: number): string {
  const titik = [{ x: simpul[0]!.x, y: 0 }, ...simpul];
  let d = `M${titik[0]!.x},${titik[0]!.y}`;
  for (let i = 1; i < titik.length; i++) {
    const a = titik[i - 1]!;
    const b = titik[i]!;
    const dy = b.y - a.y;
    const s = (i % 2 ? 1 : -1) * Math.min(amp, dy * 0.35);
    const m = { x: (a.x + b.x) / 2 + s, y: a.y + dy / 2 };
    const k = dy * 0.25;
    d += ` C${a.x},${a.y + k} ${m.x},${m.y - k} ${m.x},${m.y}`;
    d += ` C${m.x},${m.y + k} ${b.x},${b.y - k} ${b.x},${b.y}`;
  }
  return d;
}

/** ukuran kapal dan jarak titik sandarnya di atas pusat pelabuhan (setengah simpul + setengah kapal + celah) */
const ukuranKapal = (lebar: number) => (lebar >= 1024 ? { skala: 1.4, sandar: 60 } : { skala: 1, sandar: 48 });
/** radius tarikan pelabuhan: di dalamnya gerak kapal diperlambat (kurva kubik, kontinu di tepi) */
const RADIUS_SANDAR = 80;

function tarikKePelabuhan(y: number, sandar: number[]): number {
  for (const t of sandar) {
    const d = y - t;
    if (Math.abs(d) < RADIUS_SANDAR) return t + Math.sign(d) * RADIUS_SANDAR * Math.abs(d / RADIUS_SANDAR) ** 3;
  }
  return y;
}

const kurangiGerak = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function RoadmapSungai() {
  const idMask = useId().replace(/:/g, "");
  const wadah = useRef<HTMLDivElement>(null);
  const simpulRef = useRef<(HTMLSpanElement | null)[]>([]);
  const air = useRef<SVGPathElement>(null);
  const cahaya = useRef<SVGPathElement>(null);
  const topeng = useRef<SVGPathElement>(null);
  const ujung = useRef<SVGGElement>(null);
  const kapal = useRef<SVGGElement>(null);
  const panjang = useRef(0);
  const simpulY = useRef<number[]>([]);
  const aktifRef = useRef(0);
  const [geo, setGeo] = useState<Geometri | null>(null);
  const [aktif, setAktif] = useState(0);

  /* ukur posisi simpul → jalur sungai */
  const ukur = useCallback(() => {
    const w = wadah.current;
    if (!w) return;
    const r = w.getBoundingClientRect();
    const simpul = simpulRef.current.flatMap((el) => {
      if (!el) return [];
      const s = el.getBoundingClientRect();
      return [
        {
          x: Math.round(s.left + s.width / 2 - r.left),
          y: Math.round(s.top + s.height / 2 - r.top),
        },
      ];
    });
    if (simpul.length < 2) return;
    const amp = r.width >= 1024 ? 72 : 14;
    const d = bangunJalur(simpul, amp);
    setGeo((g) =>
      g?.d === d
        ? g
        : {
            d,
            lebar: Math.round(r.width),
            tinggi: Math.round(r.height),
            simpul,
          },
    );
  }, []);

  useEffect(() => {
    const w = wadah.current;
    if (!w) return;
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(w);
    return () => ro.disconnect();
  }, [ukur]);

  /* isi air sampai ujung yang sejajar posisi scroll */
  const perbarui = useCallback(() => {
    const w = wadah.current;
    const p = air.current;
    if (!w || !p || !geo || !panjang.current) return;
    const total = panjang.current;
    const r = w.getBoundingClientRect();
    const jarak = ukuranKapal(geo.lebar).sandar;
    const sandar = geo.simpul.map((s) => s.y - jarak);
    const dasar = sandar.at(-1)!;
    const mentah = window.innerHeight * 0.6 - r.top;
    const ujungY = kurangiGerak() ? dasar : Math.min(dasar, Math.max(0, tarikKePelabuhan(mentah, sandar)));

    let lo = 0;
    let hi = total;
    for (let k = 0; k < 22; k++) {
      const tengah = (lo + hi) / 2;
      if (p.getPointAtLength(tengah).y < ujungY) lo = tengah;
      else hi = tengah;
    }
    const sisa = String(total - lo);
    for (const el of [air.current, cahaya.current, topeng.current]) if (el) el.style.strokeDashoffset = sisa;
    const t = p.getPointAtLength(lo);
    if (ujung.current) {
      ujung.current.style.transform = `translate(${t.x}px, ${t.y}px)`;
      ujung.current.style.opacity = lo > 4 ? "1" : "0";
    }
    if (kapal.current) {
      // haluan mengikuti arah alur: arah dari titik sedikit di belakang ke titik sekarang
      const b = p.getPointAtLength(Math.max(0, lo - 10));
      const sudut = lo > 10 ? (Math.atan2(t.y - b.y, t.x - b.x) * 180) / Math.PI : 90;
      kapal.current.style.transform = `translate(${t.x}px, ${t.y}px) rotate(${sudut}deg)`;
      kapal.current.style.opacity = lo > 4 ? "1" : "0";
    }
    // pelabuhan menyala saat kapal sudah bersandar di depannya
    const n = simpulY.current.filter((y) => y - jarak <= ujungY + 2).length;
    if (n !== aktifRef.current) {
      aktifRef.current = n;
      setAktif(n);
    }
  }, [geo]);

  useEffect(() => {
    if (!geo || !air.current) return;
    const total = air.current.getTotalLength();
    panjang.current = total;
    simpulY.current = geo.simpul.map((s) => s.y);
    for (const el of [air.current, cahaya.current, topeng.current]) if (el) el.style.strokeDasharray = `${total} ${total}`;
    perbarui();

    let bingkai = 0;
    const jadwal = () => {
      if (!bingkai)
        bingkai = requestAnimationFrame(() => {
          bingkai = 0;
          perbarui();
        });
    };
    window.addEventListener("scroll", jadwal, { passive: true });
    window.addEventListener("resize", jadwal);
    return () => {
      window.removeEventListener("scroll", jadwal);
      window.removeEventListener("resize", jadwal);
      cancelAnimationFrame(bingkai);
    };
  }, [geo, perbarui]);

  const lebarSungai = geo && geo.lebar >= 1024 ? 1 : 0.6;

  return (
    <section id="alur" aria-labelledby="judul-alur" className="relative scroll-mt-24 px-5 pt-28 pb-10">
      <div className="mx-auto flex max-w-[760px] flex-col items-center text-center">
        <p className="text-label-s tracking-[0.08em] text-[#6ccbcf] uppercase">Cara kerja</p>
        <h2 id="judul-alur" className="mt-3 text-[38px] leading-[1.05] font-medium tracking-[-0.03em] text-balance md:text-[56px]">
          Ikuti alirannya, <span className="teks-aurora">enam langkah</span>
        </h2>
        <p className="mt-4 max-w-[540px] text-[17px] leading-relaxed text-white/55">
          Dari mengecek satu proyek sampai menguji log audit, kira-kira tiga menit. Tanpa akun; semua data adalah simulasi.
        </p>
      </div>

      <div ref={wadah} className="relative mx-auto mt-6 max-w-[1180px] pt-20 pb-6">
        {/* sungai */}
        {geo && (
          <svg
            aria-hidden
            width={geo.lebar}
            height={geo.tinggi}
            viewBox={`0 0 ${geo.lebar} ${geo.tinggi}`}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <defs>
              <linearGradient id={`${idMask}-air`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={geo.tinggi}>
                <stop offset="0" stopColor="#a3d0a8" />
                <stop offset="0.5" stopColor="#6ccbcf" />
                <stop offset="1" stopColor="#9db0f5" />
              </linearGradient>
              <mask id={`${idMask}-mask`} maskUnits="userSpaceOnUse" x="-200" y="0" width={geo.lebar + 400} height={geo.tinggi}>
                <path ref={topeng} d={geo.d} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" />
              </mask>
            </defs>
            {/* koridor sempadan: pita lebar samar di kiri-kanan alur */}
            <path d={geo.d} fill="none" stroke="#6ccbcf" strokeOpacity={0.05} strokeWidth={72 * lebarSungai} strokeLinecap="round" />
            <path
              d={geo.d}
              fill="none"
              stroke="#6ccbcf"
              strokeOpacity={0.14}
              strokeWidth={1}
              strokeDasharray="2 7"
              transform={`translate(${-34 * lebarSungai} 0)`}
            />
            <path
              d={geo.d}
              fill="none"
              stroke="#6ccbcf"
              strokeOpacity={0.14}
              strokeWidth={1}
              strokeDasharray="2 7"
              transform={`translate(${34 * lebarSungai} 0)`}
            />
            {/* dasar alur yang masih kering */}
            <path d={geo.d} fill="none" stroke="rgb(255 255 255 / 0.09)" strokeWidth={4} strokeLinecap="round" />
            {/* air: cahaya lebar + garis utama, diisi mengikuti scroll */}
            <path ref={cahaya} d={geo.d} fill="none" stroke={`url(#${idMask}-air)`} strokeOpacity={0.22} strokeWidth={16} strokeLinecap="round" />
            <path ref={air} d={geo.d} fill="none" stroke={`url(#${idMask}-air)`} strokeWidth={4} strokeLinecap="round" />
            {/* arus: garis putus-putus yang terus mengalir, hanya di bagian yang sudah berair */}
            <path
              d={geo.d}
              fill="none"
              stroke="#f2fbf6"
              strokeOpacity={0.8}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeDasharray="3 15"
              mask={`url(#${idMask}-mask)`}
              className="sungai-arus"
            />
            {/* ujung air */}
            {/* riak di ujung air */}
            <g ref={ujung} style={{ opacity: 0 }}>
              <circle r={18} fill="#6ccbcf" fillOpacity={0.18} className="sungai-riak" />
            </g>
          </svg>
        )}

        <ol className="relative flex flex-col gap-16 lg:gap-28">
          {STASIUN.map((s, i) => (
            <Stasiun
              key={s.href}
              s={s}
              nomor={i + 1}
              kanan={i % 2 === 1}
              aktif={i < aktif}
              refSimpul={(el) => {
                simpulRef.current[i] = el;
              }}
            />
          ))}
          {/* muara */}
          <li
            data-aktif={aktif > STASIUN.length}
            className="group/stasiun grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-4 pt-4 lg:grid-cols-[minmax(0,1fr)_160px_minmax(0,1fr)]"
          >
            <span
              ref={(el) => {
                simpulRef.current[STASIUN.length] = el;
              }}
              className="mx-auto flex size-9 items-center justify-center rounded-full border border-white/15 bg-[#0a1215] text-white/40 transition-[background-color,color,border-color,box-shadow] duration-700 group-data-[aktif=true]/stasiun:border-transparent group-data-[aktif=true]/stasiun:bg-[#9db0f5] group-data-[aktif=true]/stasiun:text-[#0a1215] group-data-[aktif=true]/stasiun:shadow-[0_0_30px_rgb(157_176_245/0.6)] lg:col-start-2"
            >
              <Ikon nama="check" ukuran={16} />
            </span>
            <p className="text-[15px] leading-relaxed text-white/45 transition-colors duration-700 group-data-[aktif=true]/stasiun:text-white/80 lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:mt-5 lg:text-center">
              Semua langkah tercatat, terbuka, dan bisa diperiksa ulang siapa saja.
            </p>
          </li>
        </ol>

        {/* kapal: lapisan sendiri di atas pelabuhan supaya tetap terlihat saat melintas */}
        {geo && (
          <svg
            aria-hidden
            width={geo.lebar}
            height={geo.tinggi}
            viewBox={`0 0 ${geo.lebar} ${geo.tinggi}`}
            className="pointer-events-none absolute inset-0 z-20 overflow-visible"
          >
            <g ref={kapal} style={{ opacity: 0, transition: "opacity 400ms" }}>
              <Kapal skala={ukuranKapal(geo.lebar).skala} />
            </g>
          </svg>
        )}
      </div>
    </section>
  );
}

function Stasiun({
  s,
  nomor,
  kanan,
  aktif,
  refSimpul,
}: {
  s: DataStasiun;
  nomor: number;
  kanan: boolean;
  aktif: boolean;
  refSimpul: (el: HTMLSpanElement | null) => void;
}) {
  const kartu = useRef<HTMLAnchorElement>(null);
  const nomorTeks = String(nomor).padStart(2, "0");

  function sorot(e: React.PointerEvent) {
    const el = kartu.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  }

  return (
    <li
      data-aktif={aktif}
      className="stasiun group/stasiun grid grid-cols-[48px_minmax(0,1fr)] items-start gap-x-4 lg:grid-cols-[minmax(0,1fr)_160px_minmax(0,1fr)] lg:items-center"
    >
      {/* simpul di alur sungai */}
      <span
        ref={refSimpul}
        className="relative z-10 mt-8 flex size-12 items-center justify-center justify-self-center rounded-full border border-white/15 bg-[#0a1215] text-white/45 transition-[background-color,color,border-color,box-shadow,scale] duration-700 ease-out group-data-[aktif=true]/stasiun:scale-110 group-data-[aktif=true]/stasiun:border-transparent group-data-[aktif=true]/stasiun:bg-[linear-gradient(145deg,#a3d0a8,#6ccbcf_55%,#9db0f5)] group-data-[aktif=true]/stasiun:text-[#0a1215] group-data-[aktif=true]/stasiun:shadow-[0_0_0_6px_rgb(108_203_207/0.12),0_0_36px_rgb(108_203_207/0.55)] lg:col-start-2 lg:row-start-1 lg:mt-0"
      >
        <Ikon nama={s.ikon} ukuran={20} />
        <span aria-hidden className="simpul-denyut absolute inset-0 rounded-full border border-[#6ccbcf]" />
        {/* dermaga: papan kayu dari pelabuhan ke arah kartu */}
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 -z-10 h-[9px] w-4 -translate-y-1/2 rounded-[2px] bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.16)_0_5px,transparent_5px_7px)] opacity-60 transition-opacity duration-700 group-data-[aktif=true]/stasiun:bg-[repeating-linear-gradient(90deg,rgb(235_192_100/0.75)_0_5px,transparent_5px_7px)] group-data-[aktif=true]/stasiun:opacity-100 lg:w-10",
            kanan ? "left-full lg:right-auto lg:left-full" : "left-full lg:right-full lg:left-auto",
          )}
        />
      </span>

      {/* sisi seberang (desktop): nomor besar + tema */}
      <div
        aria-hidden
        className={cn(
          "hidden flex-col gap-4 opacity-40 transition-opacity duration-700 group-data-[aktif=true]/stasiun:opacity-100 lg:row-start-1 lg:flex",
          kanan ? "items-end text-right lg:col-start-1" : "items-start lg:col-start-3",
        )}
      >
        <span className="relative text-[112px] leading-[0.8] font-medium tracking-[-0.06em] tabular-nums">
          <span className="text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/0.2)]">{nomorTeks}</span>
          <span className="teks-aurora absolute inset-0 opacity-0 transition-opacity duration-1000 group-data-[aktif=true]/stasiun:opacity-100">
            {nomorTeks}
          </span>
        </span>
        <span className="flex gap-2">
          <Chip>{s.tema}</Chip>
          <Chip redup>{s.sdg}</Chip>
        </span>
      </div>

      {/* kartu */}
      <Link
        ref={kartu}
        href={s.href}
        onPointerMove={sorot}
        className={cn(
          "group/kartu relative flex rounded-[24px] bg-white/[0.07] p-px opacity-45 saturate-[0.4] transition-[opacity,translate,filter] duration-700 ease-out translate-y-6 group-data-[aktif=true]/stasiun:translate-y-0 group-data-[aktif=true]/stasiun:opacity-100 group-data-[aktif=true]/stasiun:saturate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6ccbcf] lg:row-start-1",
          kanan ? "lg:col-start-3" : "lg:col-start-1",
        )}
      >
        <span
          aria-hidden
          className="sorot-cahaya pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover/kartu:opacity-100"
          style={{
            background: "radial-gradient(280px circle at var(--sx, 50%) var(--sy, 50%), rgb(108 203 207 / 0.75), transparent 70%)",
          }}
        />
        <span className="relative flex w-full flex-col gap-5 overflow-hidden rounded-[23px] bg-[#0b1517] p-3 pb-6">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/kartu:opacity-100"
            style={{
              background: "radial-gradient(380px circle at var(--sx, 50%) var(--sy, 50%), rgb(223 243 226 / 0.07), transparent 60%)",
            }}
          />
          <span
            aria-hidden
            className="ilustrasi relative block h-[184px] overflow-hidden rounded-[16px] border border-white/[0.05] bg-[#081012] bg-[linear-gradient(rgb(255_255_255/0.025)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.025)_1px,transparent_1px)] bg-[size:22px_22px]"
          >
            <s.Visual />
          </span>
          <span className="relative flex flex-col gap-2.5 px-3">
            <span className="flex flex-wrap items-center gap-2 lg:hidden">
              <span className="tabular-nums text-[12px] tracking-[0.08em] text-white/40">{nomorTeks}</span>
              <Chip>{s.tema}</Chip>
              <Chip redup>{s.sdg}</Chip>
            </span>
            <span className="text-[21px] leading-tight font-medium tracking-[-0.015em] text-white">{s.judul}</span>
            <span className="text-[14.5px] leading-relaxed text-white/55">{s.isi}</span>
            <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-1.5 text-[13px] text-white/80 transition-[border-color,background-color,color] duration-300 group-hover/kartu:border-[#6ccbcf]/50 group-hover/kartu:bg-[#6ccbcf]/10 group-hover/kartu:text-white">
              {s.cta}
              <Ikon nama="arrow-right" ukuran={14} className="transition-transform duration-300 group-hover/kartu:translate-x-0.5" />
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}

function Chip({ children, redup = false }: { children: React.ReactNode; redup?: boolean }) {
  return (
    <span className={cn("rounded-full border px-2.5 py-1 text-[11px]", redup ? "border-white/[0.06] text-white/40" : "border-white/10 text-white/65")}>
      {children}
    </span>
  );
}

/** kapal tampak atas, haluan ke arah +x; diputar mengikuti alur oleh pemanggil */
function Kapal({ skala }: { skala: number }) {
  return (
    <g transform={`scale(${skala})`}>
      {/* buih di buritan */}
      <g stroke="#f2fbf6" strokeWidth={1.3} strokeLinecap="round" fill="none">
        <path d="M-13,-5 L-34,-13" strokeOpacity={0.45}>
          <animate attributeName="stroke-opacity" values="0.15;0.5;0.15" dur="1.4s" repeatCount="indefinite" />
        </path>
        <path d="M-13,5 L-34,13" strokeOpacity={0.45}>
          <animate attributeName="stroke-opacity" values="0.5;0.15;0.5" dur="1.4s" repeatCount="indefinite" />
        </path>
        <path d="M-15,0 L-28,0" strokeOpacity={0.25} strokeDasharray="2 4" />
      </g>
      {/* badan kapal bergoyang pelan */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-4;4;-4" dur="3.2s" repeatCount="indefinite" />
        <ellipse cx={0} cy={0} rx={22} ry={13} fill="#6ccbcf" fillOpacity={0.16} />
        <path d="M19,0 C13,-8.5 -6,-9 -14,-7 Q-17,0 -14,7 C-6,9 13,8.5 19,0Z" fill="#f2fbf6" stroke="#0a1215" strokeWidth={1.2} />
        <path d="M14,0 C10,-5.5 -4,-6 -10,-4.5 Q-12,0 -10,4.5 C-4,6 10,5.5 14,0Z" fill="#d9ece6" />
        <rect x={-8} y={-4} width={11} height={8} rx={2} fill="#14363b" />
        <rect x={-0.5} y={-2.5} width={2} height={5} rx={0.8} fill="#9ee6e8" />
        <circle cx={14.5} cy={0} r={1.7} fill="#ebc064">
          <animate attributeName="fill-opacity" values="1;0.4;1" dur="1.8s" repeatCount="indefinite" />
        </circle>
      </g>
    </g>
  );
}
