import Image from "next/image";
import { cn } from "@/lib/utils";
import wordmark from "../../public/logo/semaruang.png";

// Logo SEMARuANG: wordmark dengan siluet gedung tua, atap rumah di "A", "u" toska, dan gelombang
// sungai di bawahnya. Latar gambar sudah transparan, jadi aman di atas kaca gelap.

type LogoProps = {
  /** tinggi gambar dalam px (termasuk menara dan gelombang), default 44; "auto" = ikut lebar dari className */
  tinggi?: number | "auto";
  className?: string;
  prioritas?: boolean;
};

export function Logo({ tinggi = 44, className = "", prioritas = false }: LogoProps) {
  return (
    <Image
      src={wordmark}
      alt="SEMARuANG"
      priority={prioritas}
      className={cn("w-auto select-none", tinggi === "auto" && "h-auto", className)}
      style={tinggi === "auto" ? undefined : { height: tinggi }}
      draggable={false}
    />
  );
}
