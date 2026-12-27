"use client";

import type { GalatApi } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";

// Keadaan memuat, galat, dan kosong. Galat selalu bilang apa yang terjadi + cara lanjut.

export function KotakGalat({
  galat,
  ulangi,
  className,
}: {
  galat: GalatApi | Error | string;
  ulangi?: () => void;
  className?: string;
}) {
  const pesan = typeof galat === "string" ? galat : galat.message;
  const server = typeof galat !== "string" && "status" in galat && (galat.status >= 500 || galat.status === 0);
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-sm border border-[color-mix(in_oklab,var(--color-status-verifikasi-fg)_28%,transparent)] bg-[color-mix(in_oklab,var(--color-status-verifikasi-bg)_70%,transparent)] p-5",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Ikon nama="alert" ukuran={20} className="mt-0.5 shrink-0 text-[var(--color-status-verifikasi-fg)]" />
        <div className="flex flex-col gap-1">
          <p className="text-label-m text-ink">{server ? "Data belum bisa dimuat" : pesan}</p>
          {server && <p className="text-body-s text-ink-2">{pesan}</p>}
        </div>
      </div>
      {ulangi && (
        <button
          type="button"
          onClick={ulangi}
          className="ml-8 inline-flex items-center gap-1.5 kaca rounded-full px-3.5 py-1.5 text-label-s text-ink transition-[filter] hover:brightness-125"
        >
          <Ikon nama="refresh" ukuran={14} />
          Coba lagi
        </button>
      )}
    </div>
  );
}

/** Garis-garis abu yang berdenyut, bentuknya mengikuti isi yang ditunggu */
export function Kerangka({ baris = 3, className }: { baris?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: baris }, (_, i) => (
        <div
          key={i}
          className="h-4 animate-pulse rounded-sm bg-[color-mix(in_oklab,var(--color-text-primary)_8%,transparent)]"
          style={{ width: `${92 - ((i * 17) % 40)}%` }}
        />
      ))}
    </div>
  );
}

export function Memuat({ label = "Memuat data" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{label}</span>
      <Kerangka baris={4} />
    </div>
  );
}

export function Kosong({ judul, children, className }: { judul: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start gap-2 py-6", className)}>
      {/* perahu bersandar */}
      <svg aria-hidden viewBox="-34 -52 92 66" width="92" height="66" className="mb-2">
        <path d="M-1 -8V-46L19 -11Z" fill="var(--color-text-primary)" />
        <path d="M-4 -8V-38L-18 -10Z" fill="var(--color-accent-default)" />
        <path d="M-25 -9C-16 -3 14 -3 26 -11 22 0 14 4 0 4-14 4-21 0-25 -9Z" fill="var(--genteng)" />
        <path d="M-32 9c7-4 11-4 18 0s11 4 18 0 11-4 18 0 11 4 18 0" fill="none" stroke="var(--sungai)" strokeWidth="2.400" strokeLinecap="round" />
      </svg>
      <p className="text-label-m text-ink">{judul}</p>
      {children && <div className="text-body-s text-ink-2">{children}</div>}
    </div>
  );
}

/** Chip penanda nilai yang belum diverifikasi ke dokumen resmi */
export function ChipCek({ className }: { className?: string }) {
  return (
    <span
      title="Belum kami cocokkan ke dokumen resminya"
      className={cn(
        "inline-flex items-center rounded-sm bg-[var(--color-status-verifikasi-bg)] px-1.5 py-px tabular-nums text-[10.5px] leading-4 text-[var(--color-status-verifikasi-fg)]",
        className,
      )}
    >
      belum dicocokkan
    </span>
  );
}
