"use client";

import type { ExportJenis } from "@indramaju/engine/types";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";

// Unduh CSV open data. Diambil lewat fetch dulu supaya kalau server gagal, pesan muncul di sini
// (bukan halaman galat mentah).

export function TombolEkspor({ jenis, label = "Unduh CSV", className }: { jenis: ExportJenis; label?: string; className?: string }) {
  const [status, setStatus] = useState<"diam" | "memuat" | "galat">("diam");

  async function unduh() {
    setStatus("memuat");
    try {
      const res = await fetch(`/api/export/${jenis}.csv`);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `semaruang-${jenis}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus("diam");
    } catch {
      setStatus("galat");
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={unduh}
        disabled={status === "memuat"}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-label-m text-ink transition-colors hover:border-ink-3 disabled:opacity-60",
          className,
        )}
      >
        <Ikon nama={status === "memuat" ? "refresh" : "download"} ukuran={16} className={status === "memuat" ? "animate-spin" : undefined} />
        {label}
      </button>
      {status === "galat" && (
        <span role="alert" className="text-label-s text-[var(--color-status-verifikasi-fg)]">
          Server belum bisa menyiapkan CSV. Coba lagi nanti.
        </span>
      )}
    </span>
  );
}
