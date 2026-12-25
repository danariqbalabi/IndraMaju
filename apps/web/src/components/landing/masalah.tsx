"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "../ikon";
import { JudulTerungkap } from "./judul-terungkap";
import { SaatTerlihat } from "./saat-terlihat";

// "Kenapa" sebelum "bagaimana": rob berulang di pesisir, sawah yang terancam, izin yang sulit diperiksa.
// Angka dan kejadian mengikuti docs/PRD-IndraMaju.pdf bagian 2.
// Interaksi: kartu rob berisi "air" yang naik saat sebuah kejadian disorot (tinggi relatif,
// ilustratif); dua kartu masalah miring mengikuti kursor dan punya ilustrasi kecil yang bergerak.

const ROB: { tanggal: string; isi: string; sumber: string; url?: string; label: string; level: number }[] = [
  {
    tanggal: "13 Des 2024",
    isi: "4.354 KK terdampak di Kandanghaur dan Cantigi.",
    sumber: "Metro TV",
    url: "https://www.metrotvnews.com/read/NLMC2a0L-ribuan-warga-kabupaten-indramayu-terdampak-banjir-rob",
    label: "genangan sampai 1,1 m",
    level: 0.62,
  },
  {
    tanggal: "Des 2025",
    isi: "1.512 rumah di pesisir tergenang.",
    sumber: "IDX Channel",
    url: "https://www.idxchannel.com/news/banjir-rob-terjang-indramayu-1512-rumah-terendam-air/all",
    label: "1.512 rumah tergenang",
    level: 0.44,
  },
  {
    tanggal: "25 Nov 2026",
    isi: "Eretan Kulon, Eretan Wetan, dan Kertawinangun terendam lagi.",
    sumber: "Media Kompeten, 1 Des 2026",
    label: "tiga desa terendam",
    level: 0.32,
  },
];

const MASALAH: { ikon: NamaIkon; judul: string; isi: string; sumber?: { teks: string; url: string }; Visual: () => React.ReactNode }[] = [
  {
    ikon: "layers",
    judul: "Sawah pelan-pelan jadi bangunan",
    isi: "Model peneliti memprediksi 1.602,73 ha sawah Indramayu hilang pada 2020–2030. Satu hektare setara beras setahun untuk sekitar 79 orang.",
    sumber: { teks: "BRIN, BIG, dan UI, 2025", url: "https://mdpi.com/2673-7086/5/3/31" },
    Visual: VisualSawahHilang,
  },
  {
    ikon: "file-alert",
    judul: "Izin sulit diperiksa warga",
    isi: "Warga sulit mengecek apakah sebuah izin terbit di zona dan sempadan yang benar, dan tindak lanjut laporannya jarang tercatat terbuka.",
    Visual: VisualIzinBuram,
  },
];

export function Masalah() {
  return (
    <section aria-labelledby="judul-masalah" className="px-5 pt-24">
      <SaatTerlihat className="mx-auto flex max-w-[1180px] flex-col gap-10">
        <div className="flex max-w-[720px] flex-col gap-4" style={{ animation: "naik 700ms var(--ease-out) both" }}>
          <p className="text-label-s tracking-[0.08em] text-[#6ccbcf] uppercase">Kenapa perlu</p>
          <JudulTerungkap
            id="judul-masalah"
            className="text-[34px] leading-[1.08] font-medium tracking-[-0.03em] text-balance md:text-[46px]"
            bagian={[
              { teks: "Sawahnya terancam hilang,", warna: "#ffffff" },
              { teks: "pesisirnya berulang kali terendam.", warna: "var(--color-status-pelanggaran-fg)" },
            ]}
          />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <KartuRob />
          <div className="flex flex-col gap-4">
            {MASALAH.map((m, i) => (
              <KartuMasalah key={m.judul} {...m} tunda={200 + i * 120} />
            ))}
          </div>
        </div>

        <p
          className="-mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px] text-white/45"
          style={{ animation: "naik 800ms var(--ease-out) 400ms both" }}
        >
          IndraMaju mendukung
          {["SDG 2 ketahanan pangan", "SDG 11 permukiman berkelanjutan", "SDG 16 lembaga akuntabel"].map((s) => (
            <span
              key={s}
              className="rounded-full border border-white/10 px-2.5 py-0.5 text-white/70 transition-[border-color,color,background-color] duration-300 hover:border-[#6ccbcf]/50 hover:bg-[#6ccbcf]/10 hover:text-white"
            >
              {s}
            </span>
          ))}
        </p>
      </SaatTerlihat>
    </section>
  );
}

/* ---------- kartu rob ---------- */

/** gelombang sinus periodik selebar 1200 (periode 150), jadi strip 200% bisa digeser -50% tanpa sambungan */
function jalurGelombang(amp: number, fase: number) {
  let d = `M0,${10 + amp * Math.sin(fase)}`;
  for (let x = 10; x <= 1200; x += 10) d += ` L${x},${(10 + amp * Math.sin((x / 150) * Math.PI * 2 + fase)).toFixed(2)}`;
  return `${d} L1200,40 L0,40Z`;
}
const GELOMBANG_BELAKANG = jalurGelombang(4, 1.2);
const GELOMBANG_DEPAN = jalurGelombang(5, 0);

function KartuRob() {
  const ref = useRef<HTMLElement>(null);
  const angka = useRef<HTMLSpanElement>(null);
  const terlihat = useInView(ref, { once: true, amount: 0.35 });
  const kurangiGerak = useReducedMotion() ?? false;
  const [aktif, setAktif] = useState<number | null>(null);
  const [hover, setHover] = useState(false);

  // angka 3 dihitung naik saat kartu masuk layar
  useEffect(() => {
    if (!terlihat || !angka.current) return;
    if (kurangiGerak) {
      angka.current.textContent = "3";
      return;
    }
    const a = animate(0, 3, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (angka.current) angka.current.textContent = String(Math.round(v));
      },
    });
    return () => a.stop();
  }, [terlihat, kurangiGerak]);

  const level = !terlihat ? 0 : aktif !== null ? ROB[aktif]!.level : hover ? 0.2 : 0.14;
  const label = aktif !== null ? ROB[aktif]!.label : null;

  return (
    <article
      ref={ref}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => {
        setHover(false);
        setAktif(null);
      }}
      className="relative flex flex-col justify-center gap-7 overflow-hidden rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6 sm:p-8"
      style={{ animation: "naik 800ms var(--ease-out) 100ms both" }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-24 -bottom-32 size-[380px] rounded-full bg-[radial-gradient(closest-side,rgb(240_140_115/0.14),transparent)]"
      />

      {/* air: tingginya ilustratif, naik ke kejadian yang disorot */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 transition-[height] duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ height: `${level * 100}%` }}
      >
        <span className="absolute inset-x-0 -top-[14px] h-[30px] overflow-hidden">
          <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="air-gelombang absolute top-0 left-0 h-full w-[200%]" style={{ animationDuration: "9s" }}>
            <path d={GELOMBANG_BELAKANG} fill="rgb(108 203 207 / 0.07)" />
          </svg>
          <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="air-gelombang absolute top-[3px] left-0 h-full w-[200%]" style={{ animationDuration: "6s" }}>
            <path d={GELOMBANG_DEPAN} fill="rgb(108 203 207 / 0.09)" stroke="rgb(158 230 232 / 0.35)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
        <span className="absolute inset-x-0 top-[14px] bottom-0 bg-[linear-gradient(rgb(108_203_207/0.1),rgb(60_120_130/0.16))]" />
        {/* penanda muka air */}
        <span
          className={cn(
            "absolute -top-7 right-5 flex items-center gap-2 text-[12px] text-[#9ee6e8] transition-opacity duration-300",
            label ? "opacity-100" : "opacity-0",
          )}
        >
          <span className="h-px w-6 bg-[#9ee6e8]/60" />
          {label}
        </span>
      </span>

      <div className="relative flex items-end gap-4">
        <span className="text-[88px] leading-[0.8] font-medium tracking-[-0.06em] text-[var(--color-status-pelanggaran-fg)] tabular-nums">
          <span ref={angka}>0</span>
        </span>
        <span className="pb-1 text-[17px] leading-snug text-white/75">
          tahun berturut-turut diterjang rob
          <span className="block text-white/45">Pesisir Kandanghaur dan sekitarnya</span>
        </span>
      </div>

      <div className="relative flex flex-col gap-3 border-t border-white/[0.07] pt-7">
        <ol className="relative flex flex-col">
          {ROB.map((b, i) => {
            const nyala = aktif === i;
            return (
              <li
                key={b.tanggal}
                onPointerEnter={() => setAktif(i)}
                onFocus={() => setAktif(i)}
                onBlur={() => setAktif(null)}
                className="group/kejadian grid cursor-default grid-cols-[16px_minmax(0,1fr)] gap-x-4"
                style={{ animation: `naik 700ms var(--ease-out) ${350 + i * 140}ms both` }}
              >
                <span className="flex flex-col items-center">
                  <span className="relative mt-1.5 size-2.5">
                    <span
                      className={cn(
                        "absolute inset-0 rounded-full bg-[var(--color-status-pelanggaran-fg)] shadow-[0_0_0_4px_rgb(240_140_115/0.15)] transition-transform duration-300",
                        nyala && "scale-125",
                      )}
                    />
                    {nyala && (
                      <span
                        className="absolute inset-0 rounded-full bg-[var(--color-status-pelanggaran-fg)]"
                        style={{ animation: "denyut 1.4s var(--ease-out) infinite" }}
                      />
                    )}
                  </span>
                  {i < ROB.length - 1 && (
                    <span
                      className="w-px flex-1 origin-top bg-white/10"
                      style={{ animation: `tumbuh-y 700ms var(--ease-out) ${500 + i * 140}ms both` }}
                    />
                  )}
                </span>
                <p
                  className={cn(
                    "-mx-2 mb-2 rounded-[10px] px-2 pt-0.5 pb-2 text-[15px] leading-relaxed transition-[background-color,color] duration-300",
                    nyala ? "bg-white/[0.04] text-white/85" : "text-white/65",
                  )}
                >
                  <span className="mr-2 tabular-nums text-white">{b.tanggal}</span>
                  {b.isi}{" "}
                  {b.url ? (
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noreferrer"
                      className="whitespace-nowrap text-white/40 underline-offset-2 hover:text-white/80 hover:underline"
                    >
                      {b.sumber}
                    </a>
                  ) : (
                    <span className="whitespace-nowrap text-white/40">{b.sumber}</span>
                  )}
                </p>
              </li>
            );
          })}
        </ol>
        <p className="relative text-[14px] text-white/45">
          Karena itu rumah lama di bantaran dan pesisir ditulis perlu pendampingan, bukan dituduh melanggar.
        </p>
      </div>
    </article>
  );
}

/* ---------- kartu masalah ---------- */

function KartuMasalah({ ikon, judul, isi, sumber, Visual, tunda }: (typeof MASALAH)[number] & { tunda: number }) {
  const ref = useRef<HTMLElement>(null);

  function gerak(e: React.PointerEvent) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--sx", `${x * 100}%`);
    el.style.setProperty("--sy", `${y * 100}%`);
    el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 5}deg) rotateY(${(x - 0.5) * 6}deg)`;
  }
  function keluar() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <div className="flex flex-1" style={{ animation: `naik 800ms var(--ease-out) ${tunda}ms both` }}>
      <article
        ref={ref}
        onPointerMove={gerak}
        onPointerLeave={keluar}
        className="group/masalah relative flex flex-1 flex-col gap-3 overflow-hidden rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6 transition-[transform,border-color] duration-300 ease-out hover:border-white/[0.16] sm:p-7"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/masalah:opacity-100"
          style={{ background: "radial-gradient(340px circle at var(--sx, 50%) var(--sy, 50%), rgb(223 243 226 / 0.07), transparent 65%)" }}
        />
        <div className="relative flex items-start justify-between gap-4">
          <span className="flex size-10 items-center justify-center rounded-[12px] bg-white/[0.06] text-white/75 transition-[scale,color] duration-300 group-hover/masalah:scale-110 group-hover/masalah:text-white">
            <Ikon nama={ikon} ukuran={19} />
          </span>
          <span aria-hidden className="relative -mt-1 -mr-1 block h-[76px] w-[150px] shrink-0">
            <Visual />
          </span>
        </div>
        <h3 className="relative text-[20px] leading-tight font-medium text-white">{judul}</h3>
        <p className="relative text-[15px] leading-relaxed text-white/55">
          {isi}
          {sumber && (
            <>
              {" "}
              <a
                href={sumber.url}
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap text-white/40 underline-offset-2 hover:text-white/80 hover:underline"
              >
                {sumber.teks}
              </a>
            </>
          )}
        </p>
      </article>
    </div>
  );
}

/** izin buram: dokumen PBG yang isinya kabur, kaca pembesar menyisir tetapi tidak bisa memastikan */
function VisualIzinBuram() {
  return (
    <span className="absolute inset-0">
      <span className="absolute top-1 right-3 flex h-[56px] w-[104px] flex-col gap-1.5 rounded-[8px] border border-white/10 bg-[#0d181b] p-2">
        <span className="flex items-center gap-1.5">
          <span className="rounded-[3px] bg-[#9db0f5]/20 px-1 text-[8px] leading-[12px] font-medium tracking-[0.06em] text-[#9db0f5]">PBG</span>
          <span className="h-1 flex-1 rounded-full bg-white/15" />
        </span>
        {[0.9, 0.7, 0.8].map((w, i) => (
          <span key={i} className="h-1 rounded-full bg-white/20 blur-[1.5px]" style={{ width: `${w * 100}%` }} />
        ))}
      </span>
      {/* kaca pembesar */}
      <span className="kaca-sapu absolute top-3 right-[78px] size-7">
        <span className="absolute inset-0 rounded-full border-2 border-white/60 bg-white/[0.06] backdrop-blur-[0.5px]" />
        <span className="absolute -right-1.5 -bottom-1.5 h-[2px] w-2.5 rotate-45 rounded-full bg-white/60" />
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-medium text-[var(--color-status-pelanggaran-fg)]">?</span>
      </span>
    </span>
  );
}

/** petak sawah yang satu per satu berubah jadi bangunan */
function VisualSawahHilang() {
  const berubah = [2, 6, 9, 13];
  return (
    <span className="absolute top-1 right-3 grid grid-cols-5 gap-1.5">
      {Array.from({ length: 15 }, (_, i) => {
        const urut = berubah.indexOf(i);
        return (
          <span key={i} className="relative size-5 rounded-[4px] border border-[#7fb685]/40 bg-[#7fb685]/20">
            {urut >= 0 && (
              <span
                className="jejak-hilang absolute inset-0 rounded-[3px] bg-[var(--color-status-pelanggaran-fg)]"
                style={{ animationDelay: `${urut * 420}ms` }}
              />
            )}
          </span>
        );
      })}
    </span>
  );
}
