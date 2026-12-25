import { cn } from "@/lib/utils";

// Tempat logo. Gambar jadinya (mangga cengkir + garis sungai) adalah tugas K1.

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold text-ink", className)}>
      <span aria-hidden className="h-5 w-3.5 rotate-12 rounded-full border-[1.5px] border-ink" />
      IndraMaju
    </span>
  );
}
