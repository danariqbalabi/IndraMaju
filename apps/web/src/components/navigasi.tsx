"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LAINNYA, PANDUAN, SEMUA_HALAMAN, UTAMA, halamanDari, type ItemHalaman } from "@/lib/halaman";
import { cn } from "@/lib/utils";
import { Ikon } from "./ikon";
import { Logo } from "./logo";
import { PaletPerintah } from "./palet";
import { DAFTAR_PERAN, usePeran } from "./peran";

// Satu menu untuk seluruh situs, beranda maupun halaman kerja.
// Layar lebar: kapsul kaca di atas. HP dan tablet: bilah di bawah, dekat jempol. Semua ikon selalu ditemani namanya.

const LAIN = "lainnya";

/** Label "Dataset simulasi": wajib selalu tampil di setiap halaman. */
function TandaSimulasi() {
  return (
    <p role="note" title="Nama dan lokasi proyek adalah rekaan. Status adalah indikasi, bukan putusan hukum." className="flex h-8 items-center gap-1.5 pl-2.5 text-label-s whitespace-nowrap text-[var(--color-status-verifikasi-fg)]">
      <Ikon nama="info" ukuran={14} className="shrink-0" />
      Dataset simulasi
    </p>
  );
}

function DaftarLainnya({ aktif, onPilih }: { aktif?: string; onPilih: () => void }) {
  return (
    <ul className="flex flex-col">
      {[PANDUAN, ...LAINNYA].map((h) => (
        <li key={h.href}>
          <Link
            href={h.href}
            onClick={onPilih}
            aria-current={aktif === h.href ? "page" : undefined}
            className={cn("flex items-center gap-3.5 rounded-sm px-3 py-2.5 transition-colors hover:bg-white/8", aktif === h.href && "bg-white/8")}
          >
            <Ikon nama={h.ikon} ukuran={20} className={cn("shrink-0", aktif === h.href ? "text-accent-ink" : "text-ink-2")} />
            <span className="flex flex-col">
              <span className="text-label-m text-ink">{h.label}</span>
              <span className="text-label-s font-normal text-ink-3">{h.ket}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Demo tanpa akun: siapa pun boleh mencoba sebagai warga, dinas, atau pengembang. */
export function PilihPeran({ className }: { className?: string }) {
  const { peran, setPeran } = usePeran();
  return (
    <div role="group" aria-label="Coba sebagai" className={className}>
      <p className="mb-2 text-label-s text-ink-3">Coba sebagai (demo, tanpa akun)</p>
      <div className="flex rounded-full bg-inset/70 p-1">
        {DAFTAR_PERAN.map((p) => (
          <button
            key={p.nilai}
            type="button"
            aria-pressed={peran === p.nilai}
            onClick={() => setPeran(p.nilai)}
            className={cn("h-9 flex-1 rounded-full px-2 text-label-s transition-colors", peran === p.nilai ? "bg-inverse text-ink-inverse" : "text-ink-2 hover:text-ink")}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Lensa di bawah tulisannya meluncur ke menu yang ditunjuk, lalu pulang ke yang aktif. */
function MenuAtas({ aktif }: { aktif?: string }) {
  const daftar = useRef<HTMLUListElement>(null);
  const lainnya = useRef<HTMLDetailsElement>(null);
  const [tunjuk, setTunjuk] = useState<string | null>(null);
  const [lensa, setLensa] = useState<{ x: number; w: number } | null>(null);
  const diLainnya = [PANDUAN, ...LAINNYA].some((h) => h.href === aktif);
  const sasaran = tunjuk ?? (diLainnya ? LAIN : aktif);
  const tutup = () => lainnya.current?.removeAttribute("open");

  useEffect(() => {
    const ul = daftar.current!;
    const ukur = () => {
      const li = [...ul.querySelectorAll<HTMLElement>("li[data-href]")].find((n) => n.dataset.href === sasaran);
      if (li) setLensa({ x: li.offsetLeft, w: li.offsetWidth });
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(ul);
    return () => ro.disconnect();
  }, [sasaran]);

  useEffect(() => {
    const luar = (e: PointerEvent) => !lainnya.current?.contains(e.target as Node) && tutup();
    document.addEventListener("pointerdown", luar);
    return () => document.removeEventListener("pointerdown", luar);
  }, []);

  const kelas = (href: string) =>
    cn("flex h-9 items-center rounded-full px-3.5 text-label-m whitespace-nowrap transition-colors duration-base xl:px-4.5", sasaran === href ? "text-ink" : "text-ink-2");

  return (
    <nav aria-label="Menu utama" className="kaca hidden rounded-full p-1 lg:block">
      <ul ref={daftar} className="relative flex" onPointerLeave={() => setTunjuk(null)}>
        <li
          aria-hidden
          className={cn("tepi-kaca absolute inset-y-0 left-0 rounded-full bg-white/12 shadow-[inset_0_-6px_12px_-8px_rgb(255_255_255/.5),0_6px_14px_-8px_rgb(3_9_18/.8)] transition-[translate,width,opacity] duration-500 ease-pegas", !sasaran && "opacity-0")}
          style={lensa ? { translate: `${lensa.x}px 0`, width: lensa.w } : { opacity: 0 }}
        />
        {UTAMA.map((m) => (
          <li key={m.href} data-href={m.href} className="relative" onPointerEnter={() => setTunjuk(m.href)}>
            <Link href={m.href} aria-current={aktif === m.href ? "page" : undefined} onFocus={() => setTunjuk(m.href)} onBlur={() => setTunjuk(null)} className={kelas(m.href)}>
              {m.label}
            </Link>
          </li>
        ))}
        <li data-href={LAIN} className="relative" onPointerEnter={() => setTunjuk(LAIN)}>
          <details ref={lainnya} className="group/l" onKeyDown={(e) => e.key === "Escape" && tutup()}>
            <summary className={cn(kelas(LAIN), "list-none gap-1.5 [&::-webkit-details-marker]:hidden")}>
              Lainnya
              <Ikon nama="chevron-down" ukuran={14} className="transition-transform duration-base group-open/l:rotate-180" />
            </summary>
            <div className="kotak absolute top-[calc(100%+14px)] right-0 w-[320px] rounded-md bg-surface p-2 shadow-[var(--bayang-jendela)]">
              <DaftarLainnya aktif={aktif} onPilih={tutup} />
              <PilihPeran className="mt-2 border-t border-line px-2 pt-3 pb-2" />
            </div>
          </details>
        </li>
      </ul>
    </nav>
  );
}

/** Menu bawah untuk HP dan tablet. "Lapor" di tengah dan paling menonjol karena dipakai di lapangan. */
export function MenuBawah() {
  const aktif = halamanDari(usePathname())?.href;
  const lembar = useRef<HTMLDialogElement>(null);
  const tutup = () => lembar.current?.close();
  const [peta, bangun, hitung, lapor, lacak] = UTAMA as [ItemHalaman, ItemHalaman, ItemHalaman, ItemHalaman, ItemHalaman];
  const diLembar = [hitung, PANDUAN, ...LAINNYA].some((h) => h.href === aktif);
  const kelas = (nyala: boolean) => cn("flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none font-medium transition-colors", nyala ? "text-accent-ink" : "text-ink-2");

  const tab = (h: ItemHalaman) => (
    <Link href={h.href} aria-current={aktif === h.href ? "page" : undefined} className={kelas(aktif === h.href)}>
      <Ikon nama={h.ikon} ukuran={22} />
      {h.pendek ?? h.label}
    </Link>
  );

  return (
    <>
      <nav aria-label="Menu bawah" className="fixed inset-x-0 bottom-0 z-[650] border-t border-white/10 bg-[rgb(12_25_43/.88)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden print:hidden">
        <ul className="mx-auto grid h-16 max-w-[560px] grid-cols-5">
          <li>{tab(peta)}</li>
          <li>{tab(bangun)}</li>
          <li>
            <Link href={lapor.href} aria-current={aktif === lapor.href ? "page" : undefined} className={cn(kelas(aktif === lapor.href), "justify-end pb-[11px]")}>
              <span className="kaca-madu relative -mt-7 flex size-[52px] items-center justify-center rounded-full text-on-accent">
                <Ikon nama={lapor.ikon} ukuran={24} />
              </span>
              {lapor.label}
            </Link>
          </li>
          <li>{tab(lacak)}</li>
          <li>
            <button type="button" onClick={() => lembar.current?.showModal()} className={cn(kelas(diLembar), "w-full")}>
              <Ikon nama="menu" ukuran={22} />
              Lainnya
            </button>
          </li>
        </ul>
      </nav>
      <dialog
        ref={lembar}
        aria-label="Menu lainnya"
        onClick={(e) => e.target === e.currentTarget && tutup()}
        className="lembar-bawah kotak mx-auto mt-auto mb-0 w-full max-w-[560px] rounded-t-md border-b-0 bg-surface p-0 text-ink"
      >
        <div className="px-3 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))]">
          <div className="mb-1 flex items-center justify-between pl-3">
            <p className="text-h3">Menu lainnya</p>
            <button type="button" onClick={tutup} aria-label="Tutup menu" className="flex size-11 items-center justify-center text-ink-2">
              <Ikon nama="x" ukuran={20} />
            </button>
          </div>
          <Link href={hitung.href} onClick={tutup} className="flex items-center gap-3.5 rounded-sm px-3 py-2.5">
            <Ikon nama={hitung.ikon} ukuran={20} className="shrink-0 text-ink-2" />
            <span className="flex flex-col">
              <span className="text-label-m">{hitung.label}</span>
              <span className="text-label-s font-normal text-ink-3">{hitung.ket}</span>
            </span>
          </Link>
          <DaftarLainnya aktif={aktif} onPilih={tutup} />
          <PilihPeran className="mt-3 border-t border-line px-3 pt-4" />
        </div>
      </dialog>
    </>
  );
}

export function BilahMenu({ beranda = false }: { beranda?: boolean }) {
  const path = usePathname();
  const [cari, setCari] = useState(false);
  /** tepi menu sejajar dengan tepi isi halamannya */
  const lebar = beranda ? "max-w-[1280px]" : path === "/peta" ? "max-w-none lg:px-6" : "max-w-[1120px]";
  // di puncak beranda logonya cukup yang besar di hero
  const [diPuncak, setDiPuncak] = useState(beranda);

  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setCari((v) => !v);
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  useEffect(() => {
    if (!beranda) return;
    const gulir = () => setDiPuncak(window.scrollY < 190);
    gulir();
    window.addEventListener("scroll", gulir, { passive: true });
    return () => window.removeEventListener("scroll", gulir);
  }, [beranda]);

  return (
    <header className={cn("top-0 z-[700] print:hidden", beranda ? "fixed inset-x-0" : "sticky")}>
      {/* isi yang lewat di belakang kapsul memudar, bukan terpotong garis */}
      <div aria-hidden className={cn("pointer-events-none absolute inset-0 -bottom-4 bg-linear-to-b from-canvas to-transparent transition-opacity duration-slow", beranda || path === "/peta" ? "via-canvas/70" : "via-canvas/95 via-70%", diPuncak && "opacity-0")} />
      <div className={cn("relative mx-auto grid h-16 grid-cols-[1fr_auto] items-center gap-3 px-4 sm:px-8 lg:h-[76px] lg:grid-cols-[1fr_auto_1fr]", lebar)}>
        <Link href="/" aria-label="IndraMaju, ke beranda" tabIndex={diPuncak ? -1 : undefined} className={cn("w-fit rounded-full transition-[opacity,translate] duration-slow ease-out", diPuncak && "pointer-events-none -translate-y-2 opacity-0")}>
          <Logo className="h-9 sm:h-10" />
        </Link>
        <MenuAtas aktif={halamanDari(path)?.href} />
        <div className="kaca flex h-11 items-center gap-1 justify-self-end rounded-full px-1.5">
          <TandaSimulasi />
          <button
            type="button"
            onClick={() => setCari(true)}
            aria-label="Cari (Ctrl K)"
            title="Cari (Ctrl K)"
            className="flex size-9 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-white/12 hover:text-ink"
          >
            <Ikon nama="search" ukuran={18} />
          </button>
        </div>
      </div>
      <PaletPerintah buka={cari} onTutup={() => setCari(false)} halaman={SEMUA_HALAMAN} />
    </header>
  );
}
