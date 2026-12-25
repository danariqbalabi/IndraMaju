import { cn } from "@/lib/utils";

// Penanda sementara IndraMaju (teks saja). Logo mangga cengkir dan token warna adalah tugas K1 (frontend).

type LogoProps = {
  /** tinggi teks dalam px, default 44 */
  tinggi?: number | "auto";
  className?: string;
  prioritas?: boolean;
};

export function Logo({ tinggi = 44, className = "" }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="IndraMaju"
      className={cn("select-none font-serif leading-none tracking-[-0.02em] text-ink", className)}
      style={tinggi === "auto" ? undefined : { fontSize: Math.round(tinggi * 0.6) }}
    >
      IndraMaju
    </span>
  );
}
