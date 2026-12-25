"use client";

import type { GalatApi } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { KotakGambar } from "../sketsa/kotak-gambar";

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
          className="ml-8 inline-flex items-center gap-1.5 rounded-sm border border-line-strong px-3.5 py-1.5 text-label-s text-ink transition-colors hover:border-ink-3"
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
    <div className={cn("flex flex-col items-start gap-2 rounded-sm border border-dashed border-line-strong p-6", className)}>
      <KotakGambar className="min-h-16 w-40 p-2">Perahu (K8)</KotakGambar>
      <p className="text-label-m text-ink">{judul}</p>
      {children && <div className="text-body-s text-ink-2">{children}</div>}
    </div>
  );
}

/** Chip penanda nilai yang belum diverifikasi ke dokumen resmi */
export function ChipCek({ className }: { className?: string }) {
  return (
    <span
      title="Belum diverifikasi ke dokumen resmi"
      className={cn(
        "inline-flex items-center rounded-sm bg-[var(--color-status-verifikasi-bg)] px-1.5 py-px tabular-nums text-[10.5px] leading-4 text-[var(--color-status-verifikasi-fg)]",
        className,
      )}
    >
      cek
    </span>
  );
}
