import Link from "next/link";
import type { ComponentProps } from "react";
import { Ikon, type NamaIkon } from "./ikon";
import { kelasPil } from "./ui/liquid-glass-button";

// Tombol (Figma: Button, tinggi 44 px). Tekan = scale 0.97 tanpa bounce.
// Primary = pil yang sama dengan landing (terang di tema gelap, gelap di tema terang);
// secondary = pil kaca; ghost = teks saja.

type Varian = "primary" | "secondary" | "ghost";

const dasar =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full text-label-m whitespace-nowrap select-none " +
  "transition-[background-color,border-color,color,scale,box-shadow] duration-fast ease-out " +
  "active:scale-[0.97] active:duration-instant disabled:pointer-events-none disabled:opacity-50";

const gaya: Record<Varian, string> = {
  primary: `${kelasPil} px-5`,
  secondary: "kaca px-5 text-ink hover:border-ink-3",
  ghost: "px-3 text-accent-ink hover:text-ink",
};

type Umum = {
  varian?: Varian;
  /** ikon di kanan label; null = tanpa ikon */
  ikon?: NamaIkon | null;
};

export function kelasTombol(varian: Varian = "primary", extra = "") {
  return `${dasar} ${gaya[varian]} ${extra}`;
}

export function Tombol({
  varian = "primary",
  ikon = "arrow-right",
  className = "",
  children,
  type = "button",
  ...rest
}: Umum & ComponentProps<"button">) {
  return (
    <button type={type} className={kelasTombol(varian, className)} {...rest}>
      {children}
      {ikon && <Ikon nama={ikon} ukuran={18} />}
    </button>
  );
}

export function TautanTombol({
  varian = "primary",
  ikon = "arrow-right",
  className = "",
  children,
  ...rest
}: Umum & ComponentProps<typeof Link>) {
  return (
    <Link className={kelasTombol(varian, className)} {...rest}>
      {children}
      {ikon && <Ikon nama={ikon} ukuran={18} />}
    </Link>
  );
}
