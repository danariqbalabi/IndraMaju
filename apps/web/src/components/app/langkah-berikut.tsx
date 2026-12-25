"use client";

import Link from "next/link";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { HALAMAN, LAINNYA } from "../dock";
import { Ikon, type NamaIkon } from "../ikon";

// "Langkah berikutnya" di ujung halaman: supaya tidak ada halaman buntu, setiap alur menunjuk
// 2–3 tujuan yang masuk akal setelahnya. Ikon dan warnanya diambil dari dock, jadi pengguna
// mengenali tujuannya dari bentuk yang sama.

type Tujuan = {
  href: string;
  /** kalimat singkat: kenapa ke sana sekarang */
  ket: string;
  /** opsional, default label halaman di dock */
  label?: string;
};

const SEMUA: { href: string; label: string; ikon: NamaIkon; warna: string }[] = [
  ...HALAMAN,
  ...LAINNYA,
  { href: "/portal", label: "Portal instansi", ikon: "pena", warna: "from-[#ea8fc2] to-[#a83f78]" },
];

function cariHalaman(href: string) {
  const path = href.split("?")[0]!;
  return SEMUA.filter((h) => path === h.href || path.startsWith(`${h.href}/`)).sort((a, b) => b.href.length - a.href.length)[0];
}

export function LangkahBerikut({ tujuan, judul = "Langkah berikutnya", className }: { tujuan: Tujuan[]; judul?: string; className?: string }) {
  return (
    <nav aria-label={judul} className={cn("mt-14 flex flex-col gap-4 print:hidden", className)}>
      <p className="geser-gulir text-label-s tracking-[0.06em] text-ink-3 uppercase">{judul}</p>
      <ul className={cn("grid gap-3", tujuan.length >= 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2")}>
        {tujuan.map((t) => (
          <KartuTujuan key={t.href} t={t} />
        ))}
      </ul>
    </nav>
  );
}

function KartuTujuan({ t }: { t: Tujuan }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const h = cariHalaman(t.href);
  const label = t.label ?? h?.label ?? t.href;

  function sorot(e: React.PointerEvent) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  }

  return (
    <li className="muncul-gulir">
      <Link
        ref={ref}
        href={t.href}
        onPointerMove={sorot}
        className="group kaca relative flex h-full items-center gap-4 overflow-hidden rounded-[20px] p-4 pr-5 transition-[translate,border-color,box-shadow] duration-base ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_40px_-22px_rgb(0_0_0/0.7)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: "radial-gradient(260px circle at var(--sx, 50%) var(--sy, 50%), color-mix(in oklab, var(--color-text-primary) 7%, transparent), transparent 70%)" }}
        />
        <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-white/20 text-white transition-[scale,rotate] duration-base ease-out group-hover:scale-110 group-hover:-rotate-3">
          <span aria-hidden className={cn("absolute inset-0 bg-gradient-to-b", h?.warna ?? "from-[#9aa6a1] to-[#55615c]")} />
          <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
          <Ikon nama={h?.ikon ?? "arrow-right"} ukuran={20} className="relative" />
        </span>
        <span className="relative flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[16px] leading-snug font-medium text-ink">{label}</span>
          <span className="text-body-s text-pretty text-ink-3">{t.ket}</span>
        </span>
        <Ikon
          nama="arrow-right"
          ukuran={18}
          className="relative shrink-0 text-ink-3 transition-[translate,color] duration-base ease-out group-hover:translate-x-1 group-hover:text-ink"
        />
      </Link>
    </li>
  );
}
