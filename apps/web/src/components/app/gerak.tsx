import { Fragment } from "react";
import { angka } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Angka hasil seperti papan skor: tiap digit bergulir saat nilainya berubah. Pembaca layar hanya membaca nilainya. */
export function AngkaNaik({ nilai, desimal = 0, className }: { nilai: number; desimal?: number; className?: string }) {
  const teks = angka(nilai, desimal);
  const huruf = [...teks];
  return (
    <span className={cn("tabular-nums whitespace-nowrap", className)}>
      <span className="sr-only">{teks}</span>
      <span aria-hidden>
        {huruf.map((h, i) => {
          // kunci dihitung dari kanan supaya satuan tetap jadi satuan ketika digitnya bertambah
          const kunci = huruf.length - i;
          if (!/\d/.test(h)) return <Fragment key={`t${kunci}`}>{h}</Fragment>;
          return (
            <span key={kunci} className="digit">
              <span>{h}</span>
              <span style={{ translate: `0 -${Number(h) * 10}%` }}>
                {Array.from({ length: 10 }, (_, d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
