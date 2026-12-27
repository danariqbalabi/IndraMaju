"use client";

import { SAWAH, batasiLuas, hitungSawahHilang, ikonOrang, langkahHitungSawah } from "@indramaju/engine";
import { useCallback, useId, useState } from "react";
import { angka } from "@/lib/format";
import { AngkaNaik } from "../app/gerak";
import { Ikon } from "../ikon";
import { KisiSawah } from "../sawah/kisi-sawah";
import { Tombol } from "../tombol";
import { Geser } from "../ui/geser";

// Simulator sawah hilang (F3). Semua angka dari engine (sawah.ts); di sini hanya susunannya.

const langkah = langkahHitungSawah();
/** lapangan bola ukuran FIFA, 105 x 68 m; hanya sebagai pembanding luas */
const LAPANGAN_HA = (105 * 68) / 10_000;
// 500 petak x 0,1 ha = 50 ha, sama dengan batas penggeser: satu langkah penggeser = satu petak
const PETAK: [[number, number], [number, number]] = [
  [50, 10],
  [25, 20],
];

/** Satu tanda = sekitar 10 orang, paling banyak 40 tanda (dibatasi engine). */
function Kerumunan({ orang }: { orang: number }) {
  const n = ikonOrang(orang);
  return (
    <svg aria-hidden viewBox="0 0 400 44" className="w-full max-w-[460px]">
      {Array.from({ length: 40 }, (_, i) => (
        <g key={i} transform={`translate(${(i % 20) * 20 + 10} ${i < 20 ? 0 : 23})`} className="transition-[opacity] duration-fast" fill={i < n ? "var(--color-accent-default)" : "var(--color-border-strong)"} opacity={i < n ? 1 : 0.4}>
          <circle cy="4.500" r="3.700" />
          <path d="M-6 19v-3.500a6 6 0 0 1 12 0V19Z" />
        </g>
      ))}
    </svg>
  );
}

export function Simulator() {
  const idLuas = useId();
  const [luas, setLuas] = useState(2);
  const hasil = hitungSawahHilang(luas);
  const lukis = useCallback((petak: number) => setLuas(batasiLuas(petak / 10)), []);

  return (
    <div className="flex flex-col gap-8">
      <div className="order-first grid items-end gap-x-10 gap-y-5 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-3">
          <h1 className="judul text-[32px] leading-[1.12] tracking-[-0.03em] text-ink md:text-[48px]">Hitung sawah</h1>
          <p className="max-w-[46ch] text-body-m text-ink-2 md:text-body-l">Hitung berapa orang kehilangan beras kalau sawah dijadikan bangunan. Geser mangganya atau usap sawahnya.</p>
        </div>
        <p className="flex flex-col md:items-end">
          <AngkaNaik nilai={hasil.orang} className="judul text-[84px] leading-[0.95] tracking-[-0.045em] text-accent-ink md:text-[108px]" />
          <span className="text-h3 text-ink">orang kehilangan beras setahun</span>
          <span className="mt-1 text-body-s text-ink-2">
            kalau {angka(luas, 1)} hektare sawah dibangun, {luas < LAPANGAN_HA ? "kurang dari satu" : `seluas ${angka(luas / LAPANGAN_HA, 0)}`} lapangan bola
          </span>
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="overflow-hidden rounded-md bg-canvas">
          <KisiSawah
            pola="penuh"
            benih={11}
            jumlah={PETAK}
            bagianAtap={luas / SAWAH.maks_ha}
            denyut={1}
            onLukis={lukis}
            label={`Kisi 500 petak, ${Math.round(luas * 10)} petak sudah jadi atap`}
          />
        </div>
        <p className="text-label-s text-ink-3">Usap petaknya untuk membangun. Satu petak 0,1 hektare.</p>
      </div>

      {/* di HP penggeser naik ke atas sawah, supaya angka, mangga, dan sawahnya kelihatan bareng */}
      <div className="max-lg:contents lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-14">
        <div className="flex flex-col max-lg:order-first">
          <label htmlFor={idLuas} className="flex items-baseline justify-between text-label-m text-ink-2">
            Luas yang dibangun <span className="tabular-nums text-data-l font-semibold text-ink">{angka(luas, 1)} ha</span>
          </label>
          <Geser
            id={idLuas}
            min={SAWAH.min_ha}
            max={SAWAH.maks_ha}
            step={0.1}
            value={luas}
            onUbah={setLuas}
            aria-valuetext={`${angka(luas, 1)} hektare, ${angka(hasil.orang, 0)} orang kehilangan beras setahun`}
            className="mt-2"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {[1, 2, 10, 50].map((n) => (
              <button key={n} type="button" aria-pressed={luas === n} onClick={() => setLuas(n)} className="kaca h-10 rounded-full px-4 text-label-m text-ink-2 transition-colors hover:text-ink aria-pressed:kaca-gading aria-pressed:text-ink-inverse">
                {n} ha
              </button>
            ))}
            <Tombol ikon={null} className="h-10 px-5 sm:ml-auto" disabled={luas <= SAWAH.min_ha} onClick={() => setLuas(SAWAH.min_ha)}>
              Kembalikan sawah
            </Tombol>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-6">
            {(
              [
                ["gabah setahun", hasil.gabah_ton],
                ["beras setahun", hasil.beras_ton],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse">
                <dt className="text-label-m text-ink-3">{k}</dt>
                <dd className="text-data-l font-semibold text-ink">
                  <AngkaNaik nilai={v} desimal={1} /> ton
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2.5">
            <Kerumunan orang={hasil.orang} />
            <p className="text-label-s font-normal text-ink-3">Satu gambar mewakili 10 orang, paling banyak 40 gambar.</p>
          </div>
        </div>
      </div>

      <details className="group border-t border-line pt-5">
        <summary className="flex w-fit list-none items-center gap-2 text-label-m text-ink [&::-webkit-details-marker]:hidden">
          Dari mana angkanya?
          <Ikon nama="chevron-down" ukuran={16} className="text-ink-3 transition-transform duration-fast group-open:rotate-180" />
        </summary>
        <p className="mt-4 text-body-s text-ink-2">{hasil.label}.</p>
        <ol className="mt-5 grid gap-6 md:grid-cols-3">
          {langkah.map((l) => (
            <li key={l.nama} className="flex flex-col gap-1.5">
              <span className="text-label-m text-ink-2">{l.nama}</span>
              <span className="text-data-l font-semibold tabular-nums text-ink">
                {angka(l.nilai, 3)} {l.satuan}
              </span>
              <span className="text-body-s tabular-nums text-ink-2">
                {l.rumus} = {l.hitung}
              </span>
              <span className="text-label-s font-normal text-ink-3">{l.sumber.rujukan}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
