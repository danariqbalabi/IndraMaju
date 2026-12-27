import type { PosisiTitik } from "@indramaju/engine";
import { Ikon } from "../ikon";

export const PESAN_LUAR: Record<Exclude<PosisiTitik, "dalam">, { judul: string; isi: string }> = {
  laut: { judul: "Titik ini di laut.", isi: "Geser ke daratan. Ketuk lokasi lain di peta." },
  luar: { judul: "Titik ini di luar Indramayu.", isi: "Aplikasi ini cuma punya data Kabupaten Indramayu. Pilih lokasi lain di dalam kabupaten." },
};

/** Titik yang tidak bisa dicek: jelaskan kenapa, jangan diberi angka risiko. */
export function DiLuar({ posisi }: { posisi: Exclude<PosisiTitik, "dalam"> }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-sm border border-line-strong p-4">
      <Ikon nama="info" ukuran={18} className="mt-0.5 shrink-0 text-ink-3" />
      <p className="flex flex-col gap-0.5">
        <span className="text-label-m text-ink">{PESAN_LUAR[posisi].judul}</span>
        <span className="text-body-s text-ink-2">{PESAN_LUAR[posisi].isi}</span>
      </p>
    </div>
  );
}
