"use client";

import { hitungSawahHilang, orangPerHa } from "@indramaju/engine";
import { useId, useState } from "react";
import { angka } from "@/lib/format";
import { Hamparan } from "../sawah/hamparan";
import { Tombol } from "../tombol";

const MAKS = 12;

/** Adegan 2: tarik penggeser (nanti: gulir), sawah berubah jadi atap dan jumlah orangnya naik. */
export function SawahJadiAtap() {
  const id = useId();
  const [ha, setHa] = useState(5);
  const orang = ha === 0 ? 0 : hitungSawahHilang(ha).orang;
  return (
    <div className="flex flex-col gap-4">
      <Hamparan bagianAtap={ha / MAKS} />
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <label htmlFor={id} className="text-label-m text-ink">
            Sawah yang dibangun: <span className="tabular-nums">{angka(ha)} ha</span>
          </label>
          <input id={id} type="range" min={0} max={MAKS} step={0.5} value={ha} onChange={(e) => setHa(Number(e.target.value))} className="mt-1 h-6 w-full" />
        </div>
        <p aria-live="polite" className="text-body-m text-ink-2 md:w-64 md:text-right">
          <span className="block text-[44px] leading-none font-semibold tabular-nums text-ink">{angka(orang, 0)}</span> orang kehilangan beras setahun
        </p>
      </div>
      <p className="max-w-[620px] text-body-m text-ink">
        {ha >= MAKS ? "Kalau sudah begini, sulit kembali." : `Satu hektare sawah di sini memberi beras setahun untuk sekitar ${angka(orangPerHa(), 0)} orang.`}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Tombol varian="secondary" ikon={null} onClick={() => setHa(0)}>
          Kembalikan sawah
        </Tombol>
        <p className="text-label-s text-ink-3">Ilustrasi. Angka dari rata-rata kabupaten 2025.</p>
      </div>
    </div>
  );
}
