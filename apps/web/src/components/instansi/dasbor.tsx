"use client";

import type { AgencyStats } from "@indramaju/engine/types";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AngkaNaik } from "../app/gerak";
import { angka, tanggal } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { Kosong, KotakGalat, Memuat } from "../app/keadaan";

// Dasbor kinerja instansi (M8, P1). Angka dari /api/stats/agencies; grafik tren mingguan
// laporan masuk vs selesai (dua seri: legenda + tabel ringkas sebagai pengganti warna).

const SERI = { laporan: "var(--seri-1)", selesai: "var(--seri-2)" };

export function DasborInstansi() {
  const q = usePermintaan<AgencyStats[]>("/api/stats/agencies");
  return (
    <div className="flex flex-col gap-10">
      {q.memuat && <Memuat />}
      {q.galat && <KotakGalat galat={q.galat} ulangi={q.ulangi} />}
      {q.data && q.data.length === 0 && <Kosong judul="Belum ada laporan yang ditangani instansi." />}
      {q.data?.map((s) => <KartuInstansi key={s.instansi} s={s} />)}
      {q.data && q.data.length > 0 && <TabelRingkas data={q.data} />}
    </div>
  );
}

function Angka({ nilai, satuan, label }: { nilai: number | null; satuan?: string; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="flex items-baseline gap-1">
        {nilai === null ? <span className="text-body-m text-ink-3">Belum ada</span> : <AngkaNaik nilai={nilai} className="tabular-nums text-data-xl text-ink" />}
        {satuan && nilai !== null && <span className="tabular-nums text-data-s text-ink-3">{satuan}</span>}
      </p>
      <p className="text-label-s text-ink-3">{label}</p>
    </div>
  );
}

function KartuInstansi({ s }: { s: AgencyStats }) {
  const data = s.tren_mingguan.map((t) => ({ ...t, label: tanggal(t.minggu).replace(/ \d{4}$/, "") }));
  return (
    <section aria-labelledby={`ins-${s.instansi}`} className="kotak grid gap-8 rounded-sm p-6 sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col gap-7">
        <h2 id={`ins-${s.instansi}`} className="text-[24px] leading-[1.2] font-medium text-ink">
          {s.instansi}
        </h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
          <Angka nilai={s.persen_tepat_sla} satuan="%" label="diverifikasi tepat SLA" />
          <Angka nilai={s.rata_waktu_tanggap_jam === null ? null : Math.round(s.rata_waktu_tanggap_jam)} satuan="jam" label="rata-rata waktu tanggap" />
          <Angka nilai={s.jumlah_laporan} label="laporan ditangani" />
          <Angka nilai={s.jumlah_hak_jawab} label="hak jawab diunggah" />
        </div>
      </div>
      <figure className="flex min-w-0 flex-col gap-3">
        <figcaption className="flex flex-wrap items-center justify-between gap-3 text-label-s text-ink-3">
          Tren mingguan
          <span className="flex gap-4">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: SERI.laporan }} />
              Laporan masuk
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: SERI.selesai }} />
              Selesai
            </span>
          </span>
        </figcaption>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="var(--grafik-grid)" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--grafik-grid)" }} stroke="var(--color-text-muted)" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} stroke="var(--color-text-muted)" tick={{ fontSize: 11 }} />
              <Tooltip
                cursor={{ fill: "var(--grafik-grid)" }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="kotak flex flex-col gap-1 rounded-sm px-3 py-2 text-label-s text-ink">
                      <span className="text-ink-3">Minggu {label}</span>
                      <span>
                        Masuk <span className="tabular-nums">{payload[0]?.payload.laporan}</span> · Selesai{" "}
                        <span className="tabular-nums">{payload[0]?.payload.selesai}</span>
                      </span>
                    </div>
                  ) : null
                }
              />
              <Bar dataKey="laporan" name="Laporan masuk" fill={SERI.laporan} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="selesai" name="Selesai" fill={SERI.selesai} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>
    </section>
  );
}

function TabelRingkas({ data }: { data: AgencyStats[] }) {
  return (
    <details className="group rounded-sm border border-line">
      <summary className="cursor-pointer list-none px-5 py-4 text-label-m text-ink [&::-webkit-details-marker]:hidden">Lihat sebagai tabel</summary>
      <div className="overflow-x-auto px-5 pb-5">
        <table className="w-full min-w-[560px] text-left text-body-s">
          <thead className="text-label-s text-ink-3">
            <tr>
              <th className="py-2 pr-4 font-medium">Instansi</th>
              <th className="py-2 pr-4 font-medium">Laporan</th>
              <th className="py-2 pr-4 font-medium">Tepat SLA</th>
              <th className="py-2 pr-4 font-medium">Tanggap (jam)</th>
              <th className="py-2 font-medium">Hak jawab</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-data-s text-ink">
            {data.map((s) => (
              <tr key={s.instansi} className="border-t border-line">
                <td className="py-2 pr-4 font-sans">{s.instansi}</td>
                <td className="py-2 pr-4">{s.jumlah_laporan}</td>
                <td className="py-2 pr-4">{s.persen_tepat_sla === null ? "Belum ada" : `${angka(s.persen_tepat_sla)}%`}</td>
                <td className="py-2 pr-4">{s.rata_waktu_tanggap_jam === null ? "Belum ada" : angka(s.rata_waktu_tanggap_jam)}</td>
                <td className="py-2">{s.jumlah_hak_jawab}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
