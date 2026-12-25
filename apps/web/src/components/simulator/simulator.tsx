"use client";

import {
  HIDRO,
  HUJAN_RENCANA,
  luasM2,
  simulasi,
  type Channel,
  type HydroInput,
  type ProjectDetail,
} from "@semaruang/engine";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AngkaNaik, SaatTampak } from "../app/gerak";
import { angka } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { ChipCek } from "../app/keadaan";
import { Segmen } from "../app/kontrol";
import { Ikon } from "../ikon";

// Simulator dampak hidrologi (M7). Simulasi edukatif: rumus di engine (hydro.ts), angka input
// di sini hanya nilai awal contoh yang bisa diubah pengguna.

type Proyek = { id: number; label: string; luas_ha: number; kdb: number; L: number; S_persen: number };

const SERI = ["var(--seri-1)", "var(--seri-2)", "var(--seri-3)", "var(--seri-4)"];
const PERIODE = Object.keys(HUJAN_RENCANA.r24_mm).map(Number) as (keyof typeof HUJAN_RENCANA.r24_mm)[];

// nilai awal contoh (bisa diubah): tangkapan kecil 6 ha di hulu, saluran beton 1,2 × 1 m
const AWAL: Proyek = { id: 1, label: "Proyek A", luas_ha: 6, kdb: 25, L: 600, S_persen: 3 };
const PROYEK_LAIN: Omit<Proyek, "id" | "label"> = { luas_ha: 4, kdb: 60, L: 450, S_persen: 4 };

const keInput = (p: Proyek, r24: number): HydroInput & { label: string } => ({
  label: p.label,
  luas_km2: p.luas_ha / 100,
  kdb: p.kdb / 100,
  panjang_lintasan_m: p.L,
  kemiringan_lahan: p.S_persen / 100,
  r24_mm: r24,
});

export function Simulator() {
  const sp = useSearchParams();
  const idProyek = sp.get("proyek");
  const detail = usePermintaan<ProjectDetail>(idProyek ? `/api/projects/${idProyek}` : null);

  const [proyek, setProyek] = useState<Proyek[]>([AWAL]);
  const [aktif, setAktif] = useState(1);
  const [kumulatif, setKumulatif] = useState(false);
  const [periode, setPeriode] = useState<keyof typeof HUJAN_RENCANA.r24_mm>(HUJAN_RENCANA.default_periode_ulang);
  const [saluran, setSaluran] = useState({ lebar_m: 1.2, tinggi_m: 1, kemiringan_permil: 2 });

  // isi awal dari proyek di peta (?proyek=): nama + KDB terukur dari tapak
  const [terisi, setTerisi] = useState(false);
  if (!terisi && detail.data) {
    setTerisi(true);
    const d = detail.data;
    const kdb = d.tapak && d.luas_lahan_m2 ? Math.round((luasM2(d.tapak) / d.luas_lahan_m2) * 100) : null;
    setProyek((ps) =>
      ps.map((p, i) => (i === 0 ? { ...p, label: d.nama_fiktif.split(" — ")[0] ?? p.label, ...(kdb !== null ? { kdb: Math.min(100, kdb) } : {}) } : p)),
    );
  }

  const r24 = HUJAN_RENCANA.r24_mm[periode];
  const ch: Channel = useMemo(
    () => ({
      lebar_m: saluran.lebar_m,
      tinggi_m: saluran.tinggi_m,
      kemiringan: saluran.kemiringan_permil / 1000,
      manning_n: HIDRO.manning_beton,
    }),
    [saluran],
  );
  const dipakai = useMemo(() => (kumulatif ? proyek : proyek.slice(0, 1)), [kumulatif, proyek]);
  const salurannya = ch.lebar_m > 0 && ch.tinggi_m > 0 && ch.kemiringan > 0;

  const hasil = useMemo(() => {
    if (!salurannya || dipakai.some((p) => p.luas_ha <= 0 || p.L <= 0 || p.S_persen <= 0)) return null;
    return simulasi(
      dipakai.map((p) => keInput(p, r24)),
      ch,
    );
  }, [dipakai, r24, ch, salurannya]);

  // kurva rasio vs KDB proyek yang sedang diatur (proyek lain tetap)
  const idxAktif = Math.max(0, dipakai.findIndex((p) => p.id === aktif));
  const kurva = useMemo(() => {
    if (!hasil) return [];
    const titik = [];
    for (let k = 0; k <= 100; k += 2) {
      const set = dipakai.map((p, i) => keInput(i === idxAktif ? { ...p, kdb: k } : p, r24));
      titik.push({ kdb: k, rasio: Math.round(simulasi(set, ch).rasio * 1000) / 10 });
    }
    return titik;
  }, [hasil, dipakai, idxAktif, r24, ch]);

  const ubah = (id: number, patch: Partial<Proyek>) => setProyek((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const tambah = () => {
    const id = Math.max(...proyek.map((p) => p.id)) + 1;
    setProyek((ps) => [...ps, { id, label: `Proyek ${String.fromCharCode(64 + ps.length + 1)}`, ...PROYEK_LAIN }]);
    setAktif(id);
  };

  const persen = hasil ? hasil.rasio * 100 : null;
  const lewat = persen !== null && persen > 100;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
      {/* ---------- input ---------- */}
      <div className="flex flex-col gap-7">
        <Segmen
          label="Mode"
          nilai={kumulatif ? "kumulatif" : "tunggal"}
          onGanti={(v) => {
            setKumulatif(v === "kumulatif");
            if (v === "kumulatif" && proyek.length === 1) tambah();
            if (v === "tunggal") setAktif(proyek[0]!.id);
          }}
          pilihan={[
            { nilai: "tunggal", label: "Satu proyek" },
            { nilai: "kumulatif", label: "Kumulatif", ket: "satu tangkapan" },
          ]}
        />

        <div className="flex flex-col gap-3">
          {dipakai.map((p, i) => (
            <KartuProyek
              key={p.id}
              p={p}
              warna={SERI[i]!}
              aktif={p.id === aktif || dipakai.length === 1}
              onAktif={() => setAktif(p.id)}
              onUbah={(patch) => ubah(p.id, patch)}
              onHapus={kumulatif && dipakai.length > 2 ? () => setProyek((ps) => ps.filter((x) => x.id !== p.id)) : undefined}
            />
          ))}
          {kumulatif && proyek.length < 4 && (
            <button
              type="button"
              onClick={tambah}
              className="flex h-12 items-center justify-center gap-2 rounded-[18px] border border-dashed border-line-strong text-label-m text-ink-2 hover:border-ink-3 hover:text-ink"
            >
              <Ikon nama="plus" ukuran={16} />
              Tambah proyek di tangkapan ini
            </button>
          )}
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-label-m text-ink">Hujan rencana</legend>
          <div className="flex flex-wrap gap-1.5">
            {PERIODE.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={periode === t}
                onClick={() => setPeriode(t)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-label-m transition-colors",
                  periode === t ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink-2 hover:text-ink",
                )}
              >
                {t} tahun
              </button>
            ))}
          </div>
          <p className="flex flex-wrap items-center gap-2 text-body-s text-ink-2">
            R24 = <span className="tabular-nums text-ink">{r24} mm</span>
            <span className="text-ink-3">· {HUJAN_RENCANA.label}</span>
            <ChipCek />
          </p>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-label-m text-ink">Saluran hilir (beton, n = {HIDRO.manning_beton})</legend>
          <div className="grid grid-cols-3 gap-3">
            <AngkaKecil label="Lebar" satuan="m" nilai={saluran.lebar_m} langkah={0.1} onGanti={(v) => setSaluran((s) => ({ ...s, lebar_m: v }))} />
            <AngkaKecil label="Tinggi" satuan="m" nilai={saluran.tinggi_m} langkah={0.1} onGanti={(v) => setSaluran((s) => ({ ...s, tinggi_m: v }))} />
            <AngkaKecil label="Kemiringan" satuan="‰" nilai={saluran.kemiringan_permil} langkah={0.5} onGanti={(v) => setSaluran((s) => ({ ...s, kemiringan_permil: v }))} />
          </div>
        </fieldset>
      </div>

      {/* ---------- hasil ---------- */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-32 lg:h-fit">
        <section aria-labelledby="judul-rasio" className="kaca flex flex-col gap-6 rounded-[24px] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2 id="judul-rasio" className="text-label-s text-ink-3">
                Debit puncak terhadap kapasitas saluran
              </h2>
              <p className="flex items-baseline gap-2">
                <span className="sr-only" aria-live="polite">
                  {persen === null ? "" : `${angka(persen, 0)} persen`}
                </span>
                <span aria-hidden className="tabular-nums text-[56px] leading-none font-medium tracking-[-0.04em] text-ink md:text-[64px]">
                  {persen === null ? "–" : <AngkaNaik nilai={Math.round(persen)} durasi={0.9} />}
                </span>
                <span className="tabular-nums text-data-l text-ink-3">%</span>
              </p>
              {hasil && (
                <p
                  className="flex items-center gap-1.5 text-label-m"
                  style={{ color: lewat ? "var(--color-status-pelanggaran-fg)" : "var(--color-status-patuh-fg)" }}
                >
                  <Ikon nama={lewat ? "alert" : "check-circle"} ukuran={16} />
                  {lewat ? "Melampaui kapasitas saluran" : "Masih di bawah kapasitas"}
                </p>
              )}
            </div>
            <span className="rounded-full bg-[var(--color-status-verifikasi-bg)] px-3 py-1 text-label-s text-[var(--color-status-verifikasi-fg)]">
              Simulasi edukatif
            </span>
          </div>

          {hasil && (
            <p className="tabular-nums text-data-s text-ink-2">
              ΣQ {angka(hasil.total_debit_m3_s, 2)} m³/s ÷ Q<sub>kap</sub> {angka(hasil.kapasitas_m3_s, 2)} m³/s
            </p>
          )}

          {kurva.length > 0 && (
            <GrafikRasio data={kurva} kdbKini={dipakai[idxAktif]!.kdb} rasioKini={persen!} label={dipakai[idxAktif]!.label} warna={SERI[idxAktif]!} />
          )}

          {kumulatif && hasil && <BatangKumulatif hasil={hasil} />}

          {hasil?.peringatan && (
            <p className="flex items-start gap-2 text-body-s text-[var(--color-status-verifikasi-fg)]">
              <Ikon nama="alert" ukuran={16} className="mt-0.5 shrink-0" />
              {hasil.peringatan}
            </p>
          )}
          {!hasil && <p className="text-body-s text-ink-2">Isi semua angka dengan nilai lebih dari 0.</p>}
        </section>

        {hasil && (
          <details className="group rounded-[20px] border border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-label-m text-ink [&::-webkit-details-marker]:hidden">
              Cara menghitung
              <Ikon nama="chevron-down" ukuran={16} className="text-ink-3 transition-transform group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-4 px-5 pb-5">
              <ul className="flex flex-col gap-1.5 tabular-nums text-data-s text-ink-2">
                <li>t_c = 0,0195 · L^0,77 · S^−0,385 (Kirpich, menit)</li>
                <li>I = R24/24 · (24/t_c)^(2/3) (Mononobe, mm/jam)</li>
                <li>
                  C = KDB · {HIDRO.c_kedap} + (1 − KDB) · {HIDRO.c_lolos} <ChipCek />
                </li>
                <li>Q = 0,278 · C · I · A (rasional, m³/s)</li>
                <li>Q_kap = (1/n) · A_s · R^(2/3) · S_s^(1/2) (Manning)</li>
              </ul>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-body-s">
                  <caption className="sr-only">Hasil per proyek</caption>
                  <thead className="text-label-s text-ink-3">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Proyek</th>
                      <th className="py-2 pr-4 font-medium">t_c (menit)</th>
                      <th className="py-2 pr-4 font-medium">I (mm/jam)</th>
                      <th className="py-2 pr-4 font-medium">C</th>
                      <th className="py-2 font-medium">Q (m³/s)</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums text-data-s text-ink">
                    {hasil.proyek.map((p, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="py-2 pr-4 font-sans">
                          <span className="mr-2 inline-block size-2.5 rounded-full align-middle" style={{ background: SERI[i] }} />
                          {p.label}
                        </td>
                        <td className="py-2 pr-4">{angka(p.tc_menit)}</td>
                        <td className="py-2 pr-4">{angka(p.intensitas_mm_jam)}</td>
                        <td className="py-2 pr-4">{angka(p.koef_limpasan, 3)}</td>
                        <td className="py-2">{angka(p.debit_m3_s, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-label-s text-ink-3">
                Metode rasional hanya untuk tangkapan kecil (≤ {HIDRO.batas_luas_rasional_km2} km²) <ChipCek />. Angka awal di form adalah contoh; ubah
                sesuai kondisi lapangan.
              </p>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function KartuProyek({
  p,
  warna,
  aktif,
  onAktif,
  onUbah,
  onHapus,
}: {
  p: Proyek;
  warna: string;
  aktif: boolean;
  onAktif: () => void;
  onUbah: (patch: Partial<Proyek>) => void;
  onHapus?: () => void;
}) {
  const id = useId();
  return (
    <div
      onFocusCapture={onAktif}
      onPointerDown={onAktif}
      className={cn("flex flex-col gap-5 rounded-[20px] border p-5 transition-colors", aktif ? "kaca border-line-strong" : "border-line")}
    >
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2.5">
          <span aria-hidden className="size-3 rounded-full" style={{ background: warna }} />
          <span className="sr-only">Nama proyek</span>
          <input
            value={p.label}
            onChange={(e) => onUbah({ label: e.target.value.slice(0, 32) })}
            className="w-40 bg-transparent text-label-m text-ink outline-none focus:underline"
          />
        </label>
        {onHapus && (
          <button type="button" onClick={onHapus} aria-label={`Hapus ${p.label}`} className="rounded-full p-1.5 text-ink-3 hover:text-ink">
            <Ikon nama="x" ukuran={16} />
          </button>
        )}
      </div>

      {/* KDB = penggerak utama */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor={`${id}-kdb`} className="text-label-s text-ink-2">
            Tutupan lahan kedap (KDB)
          </label>
          <span className="tabular-nums text-data-l text-ink">{p.kdb}%</span>
        </div>
        <input
          id={`${id}-kdb`}
          type="range"
          min={0}
          max={100}
          value={p.kdb}
          onChange={(e) => onUbah({ kdb: Number(e.target.value) })}
          className="slider w-full"
          style={{ "--isi": `${p.kdb}%`, "--warna": warna } as React.CSSProperties}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <AngkaKecil label="Luas tangkapan" satuan="ha" nilai={p.luas_ha} langkah={0.5} onGanti={(v) => onUbah({ luas_ha: v })} />
        <AngkaKecil label="Lintasan aliran" satuan="m" nilai={p.L} langkah={50} onGanti={(v) => onUbah({ L: v })} />
        <AngkaKecil label="Kemiringan lahan" satuan="%" nilai={p.S_persen} langkah={0.5} onGanti={(v) => onUbah({ S_persen: v })} />
      </div>
    </div>
  );
}

function AngkaKecil({
  label,
  satuan,
  nilai,
  langkah,
  onGanti,
}: {
  label: string;
  satuan: string;
  nilai: number;
  langkah: number;
  onGanti: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="truncate text-label-s text-ink-3">
        {label}
      </label>
      <div className="flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-2 focus-within:border-focus">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step={langkah}
          value={Number.isFinite(nilai) ? nilai : ""}
          onChange={(e) => onGanti(e.target.value === "" ? 0 : Number(e.target.value))}
          className="w-full min-w-0 bg-transparent tabular-nums text-data-m text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="tabular-nums text-data-s text-ink-3">{satuan}</span>
      </div>
    </div>
  );
}

function GrafikRasio({
  data,
  kdbKini,
  rasioKini,
  label,
  warna,
}: {
  data: { kdb: number; rasio: number }[];
  kdbKini: number;
  rasioKini: number;
  label: string;
  warna: string;
}) {
  const maks = Math.max(120, Math.ceil(Math.max(...data.map((d) => d.rasio)) / 20) * 20);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-label-s text-ink-3">Rasio debit/kapasitas bila KDB {label} diubah (proyek lain tetap)</figcaption>
      <SaatTampak className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: -8 }}>
            <CartesianGrid stroke="var(--grafik-grid)" vertical={false} />
            <XAxis
              dataKey="kdb"
              type="number"
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              stroke="var(--color-text-muted)"
              tick={{ fontSize: 11, fontFamily: "var(--tabular-nums)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--grafik-grid)" }}
            />
            <YAxis
              domain={[0, maks]}
              tickFormatter={(v) => `${v}%`}
              stroke="var(--color-text-muted)"
              tick={{ fontSize: 11, fontFamily: "var(--tabular-nums)" }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <ReferenceLine
              y={100}
              stroke="var(--color-text-secondary)"
              strokeDasharray="4 4"
              label={{ value: "Kapasitas 100%", position: "insideTopLeft", fill: "var(--color-text-secondary)", fontSize: 11 }}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-text-muted)", strokeDasharray: "3 3" }}
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <div className="kaca-pekat rounded-[12px] px-3 py-2 text-label-s text-ink">
                    KDB <span className="tabular-nums">{payload[0].payload.kdb}%</span> → rasio{" "}
                    <span className="tabular-nums">{angka(payload[0].payload.rasio, 0)}%</span>
                  </div>
                ) : null
              }
            />
            <Line type="monotone" dataKey="rasio" stroke={warna} strokeWidth={2} dot={false} isAnimationActive={false} />
            <ReferenceDot x={kdbKini} y={Math.round(rasioKini * 10) / 10} r={6} fill={warna} stroke="var(--color-bg-surface)" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </SaatTampak>
    </figure>
  );
}

function BatangKumulatif({ hasil }: { hasil: NonNullable<ReturnType<typeof simulasi>> }) {
  const skala = Math.max(1.2, hasil.rasio * 1.05);
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-label-s text-ink-3">Sumbangan debit tiap proyek terhadap kapasitas saluran</figcaption>
      <div className="relative pt-5">
        <div className="flex h-8 gap-[2px] overflow-hidden rounded-[6px]">
          {hasil.proyek.map((p, i) => (
            <div
              key={i}
              title={`${p.label}: ${angka(p.debit_m3_s, 2)} m³/s`}
              className="h-full first:rounded-l-[4px] last:rounded-r-[4px]"
              style={{ width: `${(p.debit_m3_s / hasil.kapasitas_m3_s / skala) * 100}%`, background: SERI[i] }}
            />
          ))}
        </div>
        <div className="absolute top-0 bottom-0 border-l-2 border-dashed border-ink-2" style={{ left: `${(1 / skala) * 100}%` }}>
          <span className="absolute -top-0.5 left-1.5 text-[11px] leading-4 whitespace-nowrap text-ink-2">Kapasitas</span>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
        {hasil.proyek.map((p, i) => (
          <li key={i} className="flex items-center gap-2 text-label-s text-ink-2">
            <span className="size-2.5 rounded-full" style={{ background: SERI[i] }} />
            {p.label} <span className="tabular-nums text-ink">{angka((p.debit_m3_s / hasil.kapasitas_m3_s) * 100, 0)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
