import { cn } from "@/lib/utils";

/** Kotak pengganti gambar atau animasi yang belum dibuat. Tulisannya menjelaskan apa yang nanti ada di sini. */
export function KotakGambar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("arsir flex min-h-24 items-center justify-center rounded-sm border-[1.5px] border-dashed border-line-strong p-4", className)}>
      <span className="max-w-[36ch] bg-surface px-2 py-1 text-center text-label-s text-ink-2">{children}</span>
    </div>
  );
}

/** Catatan untuk yang mengerjakan desain jadi. Hapus begitu bagiannya selesai. */
export function Catatan({ tugas, children, className }: { tugas: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("border-l-2 border-line-strong pl-3 text-label-s text-ink-3 print:hidden", className)}>
      <span className="font-semibold text-ink-2">Catatan desain {tugas}.</span> {children}
    </p>
  );
}
