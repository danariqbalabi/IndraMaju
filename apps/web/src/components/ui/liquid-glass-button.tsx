import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Tombol kaca diadaptasi dari "liquid glass button" di 21st.dev (komponen komunitas).
// Perubahan: warna ikut token IndraMaju, cuma varian yang dipakai yang disimpan,
// asChild beneran jalan (pakai Slottable, jadi bisa membungkus <Link>),
// dan filter SVG dipasang sekali di layout (bukan per tombol).
// Tombol pil utama dibuat sendiri.

/* ---------- liquid glass ---------- */

const ukuranCair = cva("", {
  variants: {
    ukuran: {
      sm: "h-9 px-4 text-label-s",
      md: "h-11 px-6 text-label-m",
      lg: "h-12 px-7 text-label-m",
    },
  },
  defaultVariants: { ukuran: "md" },
});

/** Pasang SEKALI per halaman; dirujuk lewat backdrop-filter: url(#kaca-cair). */
export function FilterKacaCair() {
  return (
    <svg aria-hidden className="pointer-events-none absolute size-0">
      <defs>
        <filter id="kaca-cair" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          {/* derau → dihaluskan → dipakai buat membelokkan latar di belakang tombol */}
          <feTurbulence type="fractalNoise" baseFrequency="0.05 0.05" numOctaves="1" seed="1" result="derau" />
          <feGaussianBlur in="derau" stdDeviation="2" result="derauHalus" />
          <feDisplacementMap in="SourceGraphic" in2="derauHalus" scale="70" xChannelSelector="R" yChannelSelector="B" result="belok" />
          <feGaussianBlur in="belok" stdDeviation="4" />
        </filter>
      </defs>
    </svg>
  );
}

export function LiquidButton({
  className,
  ukuran,
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof ukuranCair> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(
        "relative isolate inline-flex cursor-pointer items-center justify-center gap-2 rounded-full whitespace-nowrap text-ink",
        "transition-[scale] duration-300 ease-out hover:scale-[1.04] active:scale-[0.98] active:duration-100",
        "disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
        ukuranCair({ ukuran }),
        className,
      )}
      {...props}
    >
      {/* bingkai kaca: kilau tepi + bayangan dalam */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10 rounded-full bg-white/[0.03] shadow-[0_0_8px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.09),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.85),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.6),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.6),inset_0_0_6px_6px_rgba(255,255,255,0.12),inset_0_0_2px_2px_rgba(255,255,255,0.06),0_0_12px_rgba(0,0,0,0.15)]"
      />
      {/* latar yang dibelokkan (Chromium); browser lain jatuh ke blur biasa */}
      <span
        aria-hidden
        className="absolute inset-0 -z-20 overflow-hidden rounded-full backdrop-blur-md"
        style={{ backdropFilter: 'url("#kaca-cair")' }}
      />
      <Slottable>{children}</Slottable>
    </Comp>
  );
}

/* ---------- pil utama ---------- */

/**
 * Kelas tombol utama: pil terang di tema gelap, pil gelap di tema terang
 * (bg-inverse ikut token). Kilau tipis di tepi atas, cahaya aurora lembut saat hover.
 * Dipakai juga oleh components/tombol.tsx biar landing dan aplikasi seragam.
 */
export const kelasPil = cn(
  "relative isolate inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full whitespace-nowrap select-none",
  "bg-inverse text-ink-inverse font-semibold",
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.6),inset_0_-1px_0_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.25)]",
  "light:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.2)]",
  "transition-[scale,box-shadow,background-color] duration-300 ease-out",
  "hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_0_0_1px_rgb(163_208_168/0.35),0_8px_28px_-6px_rgb(108_203_207/0.45)]",
  "light:hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_0_0_1px_rgb(44_94_55/0.3),0_8px_24px_-8px_rgb(44_94_55/0.45)]",
  "active:scale-[0.97] active:duration-100",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
  "disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  // kilau: garis cahaya tipis yang menyapu sekali saat hover
  "before:pointer-events-none before:absolute before:inset-y-0 before:-left-1/2 before:w-1/3 before:-skew-x-12",
  "before:bg-gradient-to-r before:from-transparent before:via-white/50 before:to-transparent before:opacity-0",
  "light:before:via-white/15",
  "hover:before:animate-[kilau-lewat_0.9s_ease-out_both] hover:before:opacity-100",
);

export function PilButton({
  className,
  ukuran,
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof ukuranCair> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp className={cn(kelasPil, ukuranCair({ ukuran }), className)} {...props}>
      <Slottable>{children}</Slottable>
    </Comp>
  );
}
