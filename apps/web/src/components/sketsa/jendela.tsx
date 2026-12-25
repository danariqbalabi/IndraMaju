"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

// Jendela sketsa: bilah judul + tiga tombol (tutup, kecilkan, perbesar).
// Belum ada: tombol berbentuk mangga, geser jendela, dan gerak buka-tutup (K1).
// Isi disembunyikan, bukan dilepas, supaya form yang sedang diisi tidak hilang.

type Keadaan = "biasa" | "kecil" | "besar" | "tutup";

export function Jendela({
  judul,
  tanda,
  children,
  className,
  isi,
}: {
  judul: string;
  /** keterangan kecil di kanan bilah judul, mis. "Dataset simulasi" */
  tanda?: string;
  children: React.ReactNode;
  className?: string;
  /** kelas untuk area isi */
  isi?: string;
}) {
  const id = useId();
  const [k, setK] = useState<Keadaan>("biasa");
  const ganti = (baru: Keadaan) => setK((lama) => (lama === baru ? "biasa" : baru));
  const tersembunyi = k === "kecil" || k === "tutup";
  const tombol: { ke: Keadaan; label: string; tanda: string }[] = [
    { ke: "tutup", label: "Tutup", tanda: "×" },
    { ke: "kecil", label: k === "kecil" ? "Kembalikan" : "Kecilkan", tanda: "–" },
    { ke: "besar", label: k === "besar" ? "Kembalikan ukuran" : "Perbesar", tanda: "+" },
  ];

  return (
    <div className={cn("kotak mx-auto w-full rounded-md print:border-0", className, k === "besar" && "max-w-none")}>
      <div className={cn("flex min-h-10 items-center gap-3 px-3 print:hidden", !tersembunyi && "border-b-[1.5px] border-line-strong")}>
        {k === "tutup" ? (
          <p className="flex flex-1 items-center justify-between gap-3 text-label-m text-ink-2">
            {judul} ditutup.
            <button type="button" onClick={() => setK("biasa")} className="underline underline-offset-4">
              Buka lagi
            </button>
          </p>
        ) : (
          <>
            <div className="flex gap-1.5">
              {tombol.map((t) => (
                <button
                  key={t.ke}
                  type="button"
                  aria-label={`${t.label} jendela ${judul}`}
                  aria-controls={id}
                  onClick={() => ganti(t.ke)}
                  className="flex size-6 items-center justify-center rounded-full border border-line-strong text-label-m leading-none text-ink-2 hover:bg-inset"
                >
                  {t.tanda}
                </button>
              ))}
            </div>
            <p className="min-w-0 flex-1 truncate text-center text-label-m text-ink">{judul}</p>
            <span className="hidden min-w-[84px] text-right text-label-s text-ink-3 sm:block">{tanda}</span>
          </>
        )}
      </div>
      <div id={id} hidden={tersembunyi} className={cn("p-4 sm:p-7", isi)}>
        {children}
      </div>
    </div>
  );
}
