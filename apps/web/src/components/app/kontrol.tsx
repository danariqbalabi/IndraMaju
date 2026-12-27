"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";

// Kontrol form kecil yang dipakai bareng: pilihan bersegmen, stepper angka, dan langkah wizard.

export function Segmen<T extends string>({
  label,
  nilai,
  pilihan,
  onGanti,
  className,
}: {
  label: string;
  nilai: T;
  pilihan: { nilai: T; label: string; ket?: string }[];
  onGanti: (v: T) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <fieldset className={cn("flex flex-col gap-1.5", className)}>
      <legend className="mb-1.5 text-label-s text-ink-2">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {pilihan.map((p) => {
          const aktif = p.nilai === nilai;
          return (
            <label
              key={p.nilai}
              className={cn(
                "flex cursor-pointer flex-col rounded-sm border px-4 py-2.5 transition-colors duration-fast has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                p.ket && "max-sm:w-full",
                aktif ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink hover:border-ink-3",
              )}
            >
              <input type="radio" className="sr-only" checked={aktif} onChange={() => onGanti(p.nilai)} name={id} />
              <span className="text-label-m">{p.label}</span>
              {p.ket && <span className={cn("text-label-s", aktif ? "opacity-70" : "text-ink-3")}>{p.ket}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Stepper({
  label,
  nilai,
  min = 1,
  maks = 60,
  onGanti,
  satuan,
}: {
  label: string;
  nilai: number;
  min?: number;
  maks?: number;
  onGanti: (n: number) => void;
  satuan?: string;
}) {
  const id = useId();
  const tombol =
    "flex size-11 items-center justify-center rounded-sm border border-line-strong text-ink transition-colors hover:border-ink-3 disabled:opacity-40";
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label-s text-ink-2">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Kurangi ${label.toLowerCase()}`} className={tombol} disabled={nilai <= min} onClick={() => onGanti(Math.max(min, nilai - 1))}>
          <Ikon nama="minus" ukuran={16} />
        </button>
        <input
          id={id}
          inputMode="numeric"
          value={nilai}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, ""));
            if (Number.isFinite(n)) onGanti(Math.min(maks, Math.max(min, n || min)));
          }}
          className="h-11 w-16 rounded-md border border-line-strong bg-surface text-center tabular-nums text-data-m text-ink outline-none focus:border-focus"
        />
        <button type="button" aria-label={`Tambah ${label.toLowerCase()}`} className={tombol} disabled={nilai >= maks} onClick={() => onGanti(Math.min(maks, nilai + 1))}>
          <Ikon nama="plus" ukuran={16} />
        </button>
        {satuan && <span className="text-body-s text-ink-3">{satuan}</span>}
      </div>
    </div>
  );
}

/** Bilah di bawah tiap langkah: keterangan di kiri, tombol lanjut di kanan. Di HP tombolnya selebar layar. */
export function BilahAksi({ children, ket }: { children: React.ReactNode; ket?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 text-body-s text-ink-2">{ket}</div>
      <div className="flex shrink-0 gap-2 max-sm:[&>:last-child]:flex-1">{children}</div>
    </div>
  );
}

/** Penanda langkah wizard (isi memang berurutan, jadi pakai nomor) */
export function LangkahWizard({ langkah, aktif, onPilih }: { langkah: string[]; aktif: number; onPilih?: (i: number) => void }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Langkah">
      {langkah.map((l, i) => {
        const lewat = i < aktif;
        const kini = i === aktif;
        const bisa = onPilih && lewat;
        return (
          <li key={l} className="flex items-center gap-2" aria-current={kini ? "step" : undefined}>
            {i > 0 && <span aria-hidden className={cn("h-px w-6 sm:w-10", lewat || kini ? "bg-accent" : "bg-line-strong")} />}
            <button
              type="button"
              disabled={!bisa}
              onClick={() => bisa && onPilih(i)}
              className={cn("flex items-center gap-2 rounded-sm py-1 pr-3 pl-1 text-label-m", bisa && "hover:bg-[color-mix(in_oklab,var(--color-text-primary)_6%,transparent)]")}
            >
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full tabular-nums text-data-s",
                  kini ? "bg-inverse text-ink-inverse" : lewat ? "bg-accent-subtle text-accent-ink" : "border border-line-strong text-ink-3",
                )}
              >
                {lewat ? <Ikon nama="check" ukuran={14} /> : i + 1}
              </span>
              <span className={cn(kini ? "text-ink" : "hidden text-ink-3 sm:inline")}>{l}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const kelasSekunder =
  "inline-flex h-11 items-center justify-center gap-2 kaca rounded-full px-5 text-label-m text-ink transition-[filter] hover:brightness-125 disabled:pointer-events-none disabled:opacity-40";

export { kelasSekunder };
