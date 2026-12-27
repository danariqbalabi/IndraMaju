import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "./ikon";

// Tombol: tiga tingkat penekanan (utama kuning mangga, kedua, teks), tinggi 44 px supaya gampang disentuh.

type Varian = "primary" | "secondary" | "ghost";

const dasar =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-label-m whitespace-nowrap transition-[filter,scale] duration-fast ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40";

const gaya: Record<Varian, string> = {
  primary: "kaca-madu font-semibold text-on-accent hover:brightness-110",
  secondary: "kaca text-ink hover:brightness-125",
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
