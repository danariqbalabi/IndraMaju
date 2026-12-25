"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { cn } from "@/lib/utils";
import { HALAMAN, LAINNYA } from "../dock";
import { Ikon, type NamaIkon } from "../ikon";
import { Logo } from "../logo";
import { PilihPeran } from "../navigasi";
import { PilButton } from "../ui/liquid-glass-button";

const KETERANGAN: Record<string, string> = {
  "/peta": "Zona, sempadan, lereng, KDB per titik",
  "/pra-cek": "Syarat, tahapan, retribusi resmi",
  "/simulator": "Debit hujan vs kapasitas saluran",
  "/izin-janggal": "PBG yang bertentangan dengan aturan",
  "/lacak": "Pantau laporan dengan kode",
  "/integritas": "Verifikasi rantai hash di browser",
  "/lapor": "Tanpa login, dapat kode lacak",
};

/** Menu beranda: dua jangkar ke bagian beranda + satu panel berisi semua halaman */
const TAUTAN = [
  { href: "#alur", label: "Cara kerja" },
  { href: "#coba", label: "Coba demo" },
];

/** Isi panel "Fitur" = alur inti di dock + halaman di panel "Lainnya" (urutan dan warna sama dengan dock) */
const FITUR: { href: string; label: string; ikon: NamaIkon; warna: string; ket: string }[] = [
  ...HALAMAN.map((h) => ({ ...h, ket: KETERANGAN[h.href] ?? "" })),
  ...LAINNYA,
];

const PEGAS = { type: "spring", stiffness: 420, damping: 30, mass: 0.6 } as const;

// Header kaca. Latar kontur hero menembus di belakangnya (hero ditarik ke bawah header).
// Di puncak halaman pilnya melebar dan bening; begitu di-scroll menyusut ke tengah dan lebih pekat.
// Banner simulasi di atas ikut tergulung, jadi pil membawa penanda "Simulasi" sendiri.
// Menu: tautan yang disorot "ngepop" (membesar) dan kapsul kaca meluncur mengikutinya.
export function HeaderLanding() {
  const { scrollY } = useScroll();
  const [menyusut, setMenyusut] = useState(false);
  const [sorot, setSorot] = useState<string | null>(null);
  const diam = useReducedMotion();
  useMotionValueEvent(scrollY, "change", (y) => setMenyusut(y > 48));

  return (
    <header className="sticky top-0 z-40 px-3 pt-3">
      <div
        className={cn(
          "mx-auto flex h-14 items-center justify-between gap-6 rounded-full border px-3 pl-5 backdrop-blur-xl backdrop-saturate-150 transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-out",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_20px_50px_-24px_rgb(0_0_0/0.8)]",
          menyusut ? "max-w-[1120px] border-white/[0.1] bg-[#0d181b]/65" : "max-w-[1280px] border-white/[0.07] bg-[#0d181b]/25",
        )}
      >
        <Link href="/" aria-label="SEMARuANG, ke beranda" className="flex items-center gap-2 rounded sm:gap-3">
          <Logo tinggi={42} prioritas />
          <span
            className={cn(
              "rounded-full bg-[var(--color-status-verifikasi-bg)] px-2 py-0.5 text-[11px] text-[var(--color-status-verifikasi-fg)] transition-opacity duration-300",
              menyusut ? "opacity-100" : "opacity-0",
            )}
          >
            Simulasi
          </span>
        </Link>
        <nav aria-label="Utama" className="hidden lg:block" onPointerLeave={() => setSorot(null)}>
          <ul className="flex items-center gap-1 text-label-m">
            <ItemMenu t={TAUTAN[0]!} sorot={sorot} setSorot={setSorot} diam={!!diam} />
            <li className="relative">
              <MenuFitur sorot={sorot} setSorot={setSorot} diam={!!diam} />
            </li>
            <ItemMenu t={TAUTAN[1]!} sorot={sorot} setSorot={setSorot} diam={!!diam} />
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          {/* peran demo sama dengan kepala aplikasi: pilihan di sini ikut terbawa ke semua halaman */}
          <div className="hidden xl:block">
            <PilihPeran />
          </div>
          {/* HP: header terlalu sempit untuk logo + badge Simulasi + peran; peran tetap ada di bagian
              "Coba dari sisi mana saja" dan di kepala aplikasi */}
          <div className="hidden sm:block xl:hidden">
            <PilihPeran ringkas />
          </div>
          {/* layar sempit: cukup ikon, sama seperti tombol Lapor di header aplikasi */}
          <PilButton asChild className="h-10 w-10 shrink-0 px-0 sm:w-auto sm:px-5">
            <Link href="/peta" aria-label="Buka peta">
              <Ikon nama="map-pin" ukuran={18} className="sm:hidden" />
              <span className="hidden sm:inline">Buka peta</span>
            </Link>
          </PilButton>
        </div>
      </div>
    </header>
  );
}

/** Kapsul kaca yang meluncur mengikuti tautan yang disorot */
function KapsulSorot({ diam }: { diam: boolean }) {
  return (
    <motion.span
      layoutId="sorot-menu"
      aria-hidden
      transition={diam ? { duration: 0 } : PEGAS}
      className="absolute inset-0 rounded-full border border-white/[0.12] bg-white/[0.08] shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_8px_24px_-10px_rgb(108_203_207/0.45)]"
    />
  );
}

type PropSorot = { sorot: string | null; setSorot: (s: string | null) => void; diam: boolean };

function ItemMenu({ t, sorot, setSorot, diam }: PropSorot & { t: { href: string; label: string } }) {
  const aktif = sorot === t.href;
  return (
    <li className="relative">
      {aktif && <KapsulSorot diam={diam} />}
      <a
        href={t.href}
        onPointerEnter={() => setSorot(t.href)}
        onFocus={() => setSorot(t.href)}
        onBlur={() => setSorot(null)}
        className="relative block rounded-full px-4 py-2 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#6ccbcf]"
      >
        <motion.span
          className={cn("block transition-colors duration-200", aktif ? "text-white" : "text-white/65")}
          animate={{ scale: aktif && !diam ? 1.08 : 1, y: aktif && !diam ? -1 : 0 }}
          whileTap={diam ? undefined : { scale: 0.96 }}
          transition={PEGAS}
        >
          {t.label}
        </motion.span>
      </a>
    </li>
  );
}

/** Tombol "Fitur" + panel berisi semua halaman aplikasi (sama dengan dock) */
function MenuFitur({ sorot, setSorot, diam }: PropSorot) {
  const [buka, setBuka] = useState(false);
  const idPanel = useId();
  const akar = useRef<HTMLDivElement>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const aktif = sorot === "fitur" || buka;

  useEffect(() => {
    if (!buka) return;
    const luar = (e: PointerEvent) => {
      if (!akar.current?.contains(e.target as Node)) setBuka(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBuka(false);
        tombol.current?.focus();
      }
    };
    document.addEventListener("pointerdown", luar);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", luar);
      document.removeEventListener("keydown", esc);
    };
  }, [buka]);

  return (
    <div ref={akar} className="relative">
      {sorot === "fitur" && <KapsulSorot diam={diam} />}
      <button
        ref={tombol}
        type="button"
        aria-expanded={buka}
        aria-controls={idPanel}
        onClick={() => setBuka((b) => !b)}
        onPointerEnter={() => setSorot("fitur")}
        onFocus={() => setSorot("fitur")}
        onBlur={() => setSorot(null)}
        className="relative flex items-center gap-1 rounded-full px-4 py-2 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#6ccbcf]"
      >
        <motion.span
          className={cn("flex items-center gap-1 transition-colors duration-200", aktif ? "text-white" : "text-white/65")}
          animate={{ scale: sorot === "fitur" && !diam ? 1.08 : 1, y: sorot === "fitur" && !diam ? -1 : 0 }}
          transition={PEGAS}
        >
          Fitur
          <Ikon nama="chevron-down" ukuran={14} className={cn("transition-transform duration-300", buka && "rotate-180")} />
        </motion.span>
      </button>
      <AnimatePresence>
        {buka && (
          <motion.div
            id={idPanel}
            initial={diam ? false : { opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={diam ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-[calc(100%+14px)] left-1/2 w-[620px] origin-top -translate-x-1/2 rounded-[24px] border border-white/[0.1] bg-[#0f1b1e] p-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_30px_70px_-20px_rgb(0_0_0/0.85)]"
          >
            <ul className="grid grid-cols-2 gap-1">
              {FITUR.map((f, i) => (
                <motion.li
                  key={f.href}
                  initial={diam ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: diam ? 0 : 0.03 * i }}
                >
                  <Link
                    href={f.href}
                    onClick={() => setBuka(false)}
                    className="group flex items-center gap-3 rounded-[16px] p-2.5 transition-colors duration-200 hover:bg-white/[0.06] focus-visible:bg-white/[0.06] focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white/[0.06] text-white/75 transition-[scale,color] duration-300 group-hover:scale-110 group-hover:bg-gradient-to-b group-hover:text-white",
                        f.warna,
                      )}
                    >
                      <Ikon nama={f.ikon} ukuran={18} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[14px] text-white">{f.label}</span>
                      <span className="truncate text-[12px] text-white/45">{f.ket}</span>
                    </span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
