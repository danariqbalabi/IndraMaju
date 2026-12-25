"use client";

import { SAWAH, hitungSawahHilang, ikonOrang, langkahHitungSawah } from "@indramaju/engine";
import { useId, useMemo, useState } from "react";
import { AngkaNaik } from "../app/gerak";
import { angka } from "@/lib/format";

// Simulator sawah hilang (F3), versi fungsional. Semua angka dari engine (sawah.ts).
// Tampilan, adegan sawah jadi atap, dan animasi digit adalah tugas K3 dan K7 (frontend).

export function Simulator() {
  const idLuas = useId();
  const [luas, setLuas] = useState(2);
  const hasil = useMemo(() => hitungSawahHilang(luas), [luas]);
  const langkah = useMemo(() => langkahHitungSawah(), []);

  return (
    <div className="flex flex-col gap-8">
      <div className="kaca flex flex-col gap-5 rounded-[20px] p-6">
        <label htmlFor={idLuas} className="text-label-m text-ink-2">
          Luas yang dibangun: <span className="tabular-nums text-ink">{angka(luas, 1)} ha</span>
        </label>
        <input
          id={idLuas}
          type="range"
          min={SAWAH.min_ha}
          max={SAWAH.maks_ha}
          step={0.1}
          value={luas}
          onChange={(e) => setLuas(Number(e.target.value))}
          className="w-full"
        />
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-label-s text-ink-3">gabah per tahun</dt>
            <dd className="tabular-nums text-data-l text-ink"><AngkaNaik nilai={hasil.gabah_ton} desimal={1} /> ton</dd>
          </div>
          <div>
            <dt className="text-label-s text-ink-3">beras per tahun</dt>
            <dd className="tabular-nums text-data-l text-ink"><AngkaNaik nilai={hasil.beras_ton} desimal={1} /> ton</dd>
          </div>
          <div>
            <dt className="text-label-s text-ink-3">kehilangan beras setahun</dt>
            <dd className="tabular-nums text-data-l text-ink"><AngkaNaik nilai={hasil.orang} desimal={0} /> orang</dd>
          </div>
        </dl>
        <p aria-hidden className="text-body-s text-ink-3">
          {"●".repeat(ikonOrang(hasil.orang))}
        </p>
        <p className="text-label-s text-ink-3">{hasil.label}</p>
      </div>

      <details className="kaca rounded-[20px] p-6">
        <summary className="cursor-pointer text-label-m text-ink">Dari mana angkanya?</summary>
        <ol className="mt-4 flex flex-col gap-4">
          {langkah.map((l) => (
            <li key={l.nama} className="flex flex-col gap-1">
              <span className="text-body-m text-ink">{l.nama}</span>
              <span className="tabular-nums text-data-s text-ink-2">
                {l.rumus} = {l.hitung} = {angka(l.nilai, 3)} {l.satuan}
              </span>
              <span className="text-label-s text-ink-3">{l.sumber.rujukan}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
