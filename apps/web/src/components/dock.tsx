"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { HALAMAN, LAINNYA, PORTAL, halamanDari, type ItemDock } from "@/lib/halaman";
import { cn } from "@/lib/utils";
import { Ikon } from "./ikon";
import { usePeran } from "./peran";

// Dock sketsa: lima alur inti, panel "Lainnya", dan portal.
// Belum ada: tile yang membesar sampai 74 px mengikuti kursor, dan gambar ikonnya (K5).

const kelasTile = "group relative flex size-11 items-center justify-center rounded-sm border text-ink";
const label =
  "pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 hidden -translate-x-1/2 rounded-sm bg-inverse px-2 py-1 text-label-s whitespace-nowrap text-ink-inverse group-hover:block group-focus-visible:block";

export function Dock() {
  const path = usePathname();
  const { peran } = usePeran();
  const lainnya = useRef<HTMLDetailsElement>(null);
  const aktif = halamanDari(path)?.href;
  const tutup = () => lainnya.current?.removeAttribute("open");

  const tile = (h: ItemDock, nama = h.label) => (
    <Link
      href={h.href}
      onClick={tutup}
      aria-label={nama}
      aria-current={aktif === h.href ? "page" : undefined}
      className={cn(kelasTile, aktif === h.href ? "border-ink bg-inset" : "border-transparent hover:border-line-strong")}
    >
      <Ikon nama={h.ikon} ukuran={20} />
      <span aria-hidden className={label}>
        {nama}
      </span>
    </Link>
  );

  return (
    <nav aria-label="Dock" className="fixed bottom-3 left-1/2 z-[650] -translate-x-1/2 print:hidden">
      <ul className="kotak flex items-center gap-0.5 rounded-md p-1.5 sm:gap-1">
        {HALAMAN.map((h) => (
          <li key={h.href}>{tile(h)}</li>
        ))}
        <li>
          <details
            ref={lainnya}
            className="relative"
            onKeyDown={(e) => e.key === "Escape" && tutup()}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && tutup()}
          >
            <summary
              aria-label="Lainnya"
              className={cn(kelasTile, "list-none [&::-webkit-details-marker]:hidden", LAINNYA.some((h) => h.href === aktif) ? "border-ink bg-inset" : "border-transparent hover:border-line-strong")}
            >
              <Ikon nama="menu" ukuran={20} />
            </summary>
            <ul className="kotak absolute right-0 bottom-[calc(100%+14px)] w-52 rounded-md p-1.5">
              {LAINNYA.map((h) => (
                <li key={h.href}>
                  <Link href={h.href} onClick={tutup} className="flex items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-label-m text-ink hover:bg-inset">
                    <Ikon nama={h.ikon} ukuran={16} />
                    {h.label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </li>
        <li aria-hidden className="mx-0.5 h-7 w-px bg-line-strong" />
        <li>{tile(PORTAL, peran === "dinas" ? "Portal Dinas" : PORTAL.label)}</li>
      </ul>
    </nav>
  );
}
