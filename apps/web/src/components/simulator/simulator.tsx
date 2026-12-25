"use client";

import { SAWAH, hitungSawahHilang, ikonOrang, langkahHitungSawah } from "@indramaju/engine";
import { useId, useState } from "react";
import { angka } from "@/lib/format";
import { AngkaNaik } from "../app/gerak";
import { Hamparan } from "../sawah/hamparan";
import { Catatan } from "../sketsa/kotak-gambar";
import { Tombol } from "../tombol";

// Simulator sawah hilang (F3). Semua angka dari engine (sawah.ts); di sini hanya susunannya.

const langkah = langkahHitungSawah();

export function Simulator() {
  const idLuas = useId();
  const [luas, setLuas] = useState(2);
  const hasil = hitungSawahHilang(luas);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Hamparan bagianAtap={luas / SAWAH.maks_ha} />
          <label htmlFor={idLuas} className="mt-2 flex items-baseline justify-between text-label-m text-ink">
            Luas yang dibangun <span className="tabular-nums text-data-l">{angka(luas, 1)} ha</span>
          </label>
          <input id={idLuas} type="range" min={SAWAH.min_ha} max={SAWAH.maks_ha} step={0.1} value={luas} onChange={(e) => setLuas(Number(e.target.value))} className="h-6 w-full" />
          <Tombol varian="secondary" ikon={null} className="w-fit" onClick={() => setLuas(SAWAH.min_ha)}>
            Kembalikan sawah
          </Tombol>
          <Catatan tugas="K3 dan K7">Hamparan = petak sawah yang berubah jadi atap saat penggeser ditarik; angka di kanan ikut bergerak per digit.</Catatan>
        </div>

        <div className="flex flex-col gap-4">
          <p>
            <AngkaNaik nilai={hasil.orang} className="text-[56px] leading-none font-semibold" /> <span className="text-body-l">orang kehilangan beras setahun</span>
          </p>
          <p aria-hidden className="max-w-[340px] text-[18px] leading-6 tracking-[4px] text-ink-2">
            {"○".repeat(ikonOrang(hasil.orang))}
          </p>
          <p className="text-label-s text-ink-3">Tiap tanda mewakili sekitar 10 orang, paling banyak 40 tanda.</p>
          <dl className="grid grid-cols-2 border-t border-line pt-4">
            <div className="flex flex-col-reverse">
              <dt className="text-label-s text-ink-2">gabah per tahun</dt>
              <dd className="text-data-l">
                <AngkaNaik nilai={hasil.gabah_ton} desimal={1} /> ton
              </dd>
            </div>
            <div className="flex flex-col-reverse">
              <dt className="text-label-s text-ink-2">beras per tahun</dt>
              <dd className="text-data-l">
                <AngkaNaik nilai={hasil.beras_ton} desimal={1} /> ton
              </dd>
            </div>
          </dl>
          <p className="text-label-s text-ink-3">{hasil.label}</p>
        </div>
      </div>

      <details className="border-t-[1.5px] border-line-strong pt-4">
        <summary className="text-label-m text-ink">Dari mana angkanya?</summary>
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
