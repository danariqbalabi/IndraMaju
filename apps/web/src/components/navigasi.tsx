"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SEMUA_HALAMAN } from "@/lib/halaman";
import { cn } from "@/lib/utils";
import { Ikon } from "./ikon";
import { Logo } from "./logo";
import { PaletPerintah } from "./palet";
import { DAFTAR_PERAN, usePeran } from "./peran";

// Bilah menu di atas layar: logo, menu halaman, peran demo, dan pencarian (Ctrl K).
// Beranda dan layar kerja memakai bilah yang sama; beranda hanya beda isi menunya.

const MENU_KERJA = [
  { href: "/peta", label: "Peta" },
  { href: "/simulator", label: "Simulator" },
  { href: "/lapor", label: "Lapor" },
  { href: "/data", label: "Data" },
];
const MENU_BERANDA = [
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#fitur", label: "Fitur" },
  { href: "/peta", label: "Buka peta" },
];

function PilihPeran() {
  const { peran, setPeran } = usePeran();
  return (
    <label className="flex items-center gap-1.5 text-label-m text-ink-2">
      <span className="hidden sm:inline">Peran:</span>
      <select
        aria-label="Ganti peran"
        value={peran}
        onChange={(e) => setPeran(e.target.value as typeof peran)}
        className="h-8 rounded-sm border border-line-strong bg-surface px-1.5 text-ink"
      >
        {DAFTAR_PERAN.map((p) => (
          <option key={p.nilai} value={p.nilai}>
            {p.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function BilahMenu({ beranda = false }: { beranda?: boolean }) {
  const path = usePathname();
  const [cari, setCari] = useState(false);

  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setCari((v) => !v);
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  return (
    <header className="sticky top-0 z-[700] border-b-[1.5px] border-line-strong bg-surface print:hidden">
      <SimBanner />
      <div className="flex h-12 items-center gap-5 px-3 sm:px-5">
        <Link href="/" aria-label="IndraMaju, ke beranda">
          <Logo />
        </Link>
        <nav aria-label="Menu utama" className="hidden md:block">
          <ul className="flex gap-1">
            {(beranda ? MENU_BERANDA : MENU_KERJA).map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  aria-current={path === m.href ? "page" : undefined}
                  className={cn("rounded-sm px-2.5 py-1.5 text-label-m text-ink-2 hover:bg-inset", path === m.href && "bg-inset text-ink underline underline-offset-4")}
                >
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          <PilihPeran />
          <button
            type="button"
            onClick={() => setCari(true)}
            aria-label="Cari (Ctrl K)"
            className="flex h-8 items-center gap-2 rounded-sm border border-line-strong px-2 text-label-m text-ink-2"
          >
            <Ikon nama="search" ukuran={16} />
            <span className="hidden sm:inline">Ctrl K</span>
          </button>
        </div>
      </div>
      <PaletPerintah buka={cari} onTutup={() => setCari(false)} halaman={SEMUA_HALAMAN} />
    </header>
  );
}

/** Label "Dataset simulasi": wajib selalu tampil */
function SimBanner() {
  return (
    <p role="note" className="flex min-h-7 items-center justify-center gap-1.5 border-b border-line bg-inset px-4 text-label-s text-ink-2">
      <Ikon nama="info" ukuran={13} className="shrink-0" />
      <span>
        <strong className="text-ink">Dataset simulasi.</strong>
        <span className="hidden md:inline"> Nama dan lokasi proyek adalah rekaan.</span> Status adalah indikasi<span className="hidden md:inline">, bukan putusan hukum</span>.
      </span>
    </p>
  );
}
