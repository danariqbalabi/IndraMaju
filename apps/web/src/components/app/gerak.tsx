import { angka } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Angka hasil. Sementara diam; digit yang bergerak saat nilainya berubah adalah tugas K7. */
export function AngkaNaik({ nilai, desimal = 0, className }: { nilai: number; desimal?: number; className?: string }) {
  return <span className={cn("tabular-nums", className)}>{angka(nilai, desimal)}</span>;
}
