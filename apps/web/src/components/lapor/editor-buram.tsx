"use client";

import { useEffect, useRef, useState } from "react";
import { type AreaBuram, gambarDenganBuram } from "@/lib/foto";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";

// Pratinjau foto bukti + penanda area yang diburamkan. Seret di foto untuk menambah area
// (wajah, pelat nomor, nomor rumah); ketuk × untuk membuang. Yang tampil di sini = yang diunggah.

const LEBAR_PRATINJAU = 1200;
const MIN_SISI = 0.03;

export function EditorBuram({
  foto,
  area,
  onUbah,
}: {
  foto: File;
  area: AreaBuram[];
  onUbah: (a: AreaBuram[]) => void;
}) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const bidang = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<{ el: HTMLImageElement; foto: File } | null>(null);
  const [seret, setSeret] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // muat foto ke <img> (dipakai kanvas)
  useEffect(() => {
    const url = URL.createObjectURL(foto);
    const el = new Image();
    el.onload = () => setImg({ el, foto });
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [foto]);
  const siap = img && img.foto === foto ? img.el : null;

  // gambar ulang tiap area berubah
  useEffect(() => {
    const c = kanvas.current;
    if (!c || !siap) return;
    const skala = Math.min(1, LEBAR_PRATINJAU / siap.naturalWidth);
    c.width = Math.round(siap.naturalWidth * skala);
    c.height = Math.round(siap.naturalHeight * skala);
    const ctx = c.getContext("2d");
    if (ctx) gambarDenganBuram(ctx, siap, c.width, c.height, area);
  }, [siap, area]);

  function posisi(e: React.PointerEvent) {
    const r = bidang.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  }

  function selesai() {
    if (!seret) return;
    const x = Math.min(seret.x0, seret.x1);
    const y = Math.min(seret.y0, seret.y1);
    const w = Math.abs(seret.x1 - seret.x0);
    const h = Math.abs(seret.y1 - seret.y0);
    setSeret(null);
    if (w >= MIN_SISI && h >= MIN_SISI) onUbah([...area, { x, y, w, h }]);
  }

  const kotakSeret = seret && {
    left: `${Math.min(seret.x0, seret.x1) * 100}%`,
    top: `${Math.min(seret.y0, seret.y1) * 100}%`,
    width: `${Math.abs(seret.x1 - seret.x0) * 100}%`,
    height: `${Math.abs(seret.y1 - seret.y0) * 100}%`,
  };

  return (
    <div
      ref={bidang}
      className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-[20px] border border-line-strong select-none"
      style={siap ? { aspectRatio: `${siap.naturalWidth} / ${siap.naturalHeight}` } : { aspectRatio: "4 / 3" }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const p = posisi(e);
        setSeret({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
      }}
      onPointerMove={(e) => {
        if (!seret) return;
        const p = posisi(e);
        setSeret({ ...seret, x1: p.x, y1: p.y });
      }}
      onPointerUp={selesai}
      onPointerCancel={() => setSeret(null)}
    >
      <canvas ref={kanvas} role="img" aria-label={`Pratinjau foto bukti, ${area.length} area diburamkan`} className="block h-full w-full" />
      {!siap && <span className="absolute inset-0 flex items-center justify-center text-label-m text-ink-3">Menyiapkan foto…</span>}

      {area.map((a, i) => (
        <span
          key={i}
          className={cn(
            "absolute rounded-[6px] border-2 border-dashed",
            a.otomatis ? "border-[var(--color-status-verifikasi-fg)]" : "border-white/85",
          )}
          style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.w * 100}%`, height: `${a.h * 100}%` }}
        >
          <button
            type="button"
            onClick={() => onUbah(area.filter((_, j) => j !== i))}
            aria-label={`Batalkan buram area ${i + 1}`}
            className="absolute -top-3 -right-3 flex size-7 items-center justify-center rounded-full bg-inverse text-ink-inverse shadow-[0_4px_12px_-4px_rgb(0_0_0/0.6)] transition-[scale] hover:scale-110"
          >
            <Ikon nama="x" ukuran={14} />
          </button>
        </span>
      ))}

      {kotakSeret && <span className="absolute rounded-[6px] border-2 border-white bg-white/15" style={kotakSeret} />}
    </div>
  );
}
