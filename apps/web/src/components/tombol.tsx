import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "./ikon";

// Tombol sketsa. Bentuk dan warna jadinya menyusul; yang tetap: tiga tingkat penekanan
// (utama, kedua, teks) dan tinggi 44 px supaya gampang disentuh.

type Varian = "primary" | "secondary" | "ghost";

const dasar =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-sm px-5 text-label-m whitespace-nowrap disabled:pointer-events-none disabled:opacity-40";

const gaya: Record<Varian, string> = {
  primary: "bg-inverse text-ink-inverse hover:bg-accent-hover",
  secondary: "border-[1.5px] border-line-strong bg-surface text-ink hover:border-ink",
  ghost: "px-2 text-ink underline underline-offset-4",
};

type Umum = {
  varian?: Varian;
  /** ikon di kanan label; null = tanpa ikon */
  ikon?: NamaIkon | null;
};

export function kelasTombol(varian: Varian = "primary", extra?: string) {
  return cn(dasar, gaya[varian], extra);
}

export function Tombol({ varian = "primary", ikon = "arrow-right", className, children, type = "button", ...rest }: Umum & ComponentProps<"button">) {
  return (
    <button type={type} className={kelasTombol(varian, className)} {...rest}>
      {children}
      {ikon && <Ikon nama={ikon} ukuran={18} />}
    </button>
  );
}

export function TautanTombol({ varian = "primary", ikon = "arrow-right", className, children, ...rest }: Umum & ComponentProps<typeof Link>) {
  return (
    <Link className={kelasTombol(varian, className)} {...rest}>
      {children}
      {ikon && <Ikon nama={ikon} ukuran={18} />}
    </Link>
  );
}
