"use client";

import { SLA_HARI_KERJA } from "@indramaju/engine";
import type { AgencyStats } from "@indramaju/engine/types";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AngkaNaik } from "../app/gerak";
import { angka, tanggal } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { Ikon } from "../ikon";
import { Kosong, KotakGalat, Memuat } from "../app/keadaan";

// Dasbor kinerja instansi (M8, P1). Angka dari /api/stats/agencies; grafik tren mingguan
// laporan masuk dan selesai. Nilainya ditulis dengan kata, jadi tidak bergantung pada warna.

const SERI = { laporan: "var(--seri-1)", selesai: "var(--seri-2)" };

export function DasborInstansi() {
  const q = usePermintaan<AgencyStats[]>("/api/stats/agencies");
  return (
    <div className="flex flex-col gap-5">
      <p role="note" className="flex items-start gap-2.5 text-body-s text-ink-2">
        <Ikon nama="info" ukuran={16} className="mt-0.5 shrink-0 text-ink-3" />
        Angkanya dari laporan contoh dan laporan yang dikirim di demo ini. Bukan penilaian atas kerja dinas yang sebenarnya.
      </p>
      {q.memuat && <Memuat />}
      {q.galat && <KotakGalat galat={q.galat} ulangi={q.ulangi} />}
      {q.data && q.data.length === 0 && <Kosong judul="Belum ada laporan yang ditangani dinas." />}
      {q.data?.map((s) => <KartuInstansi key={s.instansi} s={s} />)}
    </div>
  );
}

/** Nilai rapor dalam kata, supaya angkanya tidak perlu ditafsirkan sendiri */
/** Di bawah ini, "sering" terlalu jauh disimpulkan */
const MIN_LAPORAN = 5;

function nilai(persen: number | null, jumlah: number): { kata: string; token: "patuh" | "verifikasi" | "pelanggaran" | "selesai" } {
  if (persen === null) return { kata: "Belum bisa dinilai", token: "selesai" };
  if (persen >= 80) return { kata: "Tepat waktu", token: "patuh" };
  if (jumlah < MIN_LAPORAN) return { kata: "Ada yang telat", token: "verifikasi" };
  if (persen >= 50) return { kata: "Kadang telat", token: "verifikasi" };
  return { kata: "Sering telat", token: "pelanggaran" };
}

const lamaJam = (jam: number) => (jam < 48 ? `${Math.round(jam)} jam` : `${angka(jam / 24, 0)} hari`);

function KartuInstansi({ s }: { s: AgencyStats }) {
  const data = s.tren_mingguan.map((t) => ({ ...t, label: tanggal(t.minggu).replace(/ \d{4}$/, "") }));
  const n = nilai(s.persen_tepat_sla, s.jumlah_laporan);
  const warna = `var(--color-status-${n.token}-fg)`;
  return (
    <section aria-labelledby={`ins-${s.instansi}`} className="kotak grid grid-cols-1 gap-8 rounded-md p-5 sm:p-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id={`ins-${s.instansi}`} className="text-label-m text-ink-2">
            {s.instansi}
          </h2>
          <p className="judul text-[34px] leading-[1.15] tracking-[-0.03em]" style={{ color: warna }}>
            {n.kata}
          </p>
        </div>
        {s.persen_tepat_sla !== null && (
          <div className="flex flex-col gap-2">
            <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-inset">
              <div className="h-full rounded-full" style={{ width: `${Math.max(2, s.persen_tepat_sla)}%`, background: warna }} />
            </div>
            <p className="text-body-s text-ink-2">
              <AngkaNaik nilai={s.persen_tepat_sla} className="font-semibold text-ink" />% diperiksa sebelum {SLA_HARI_KERJA} hari kerja
            </p>
          </div>
        )}
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {[
            ["Laporan masuk", String(s.jumlah_laporan)],
            ["Rata-rata menanggapi", s.rata_waktu_tanggap_jam === null ? "belum ada" : lamaJam(s.rata_waktu_tanggap_jam)],
            ["Jawaban yang masuk", String(s.jumlah_hak_jawab)],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col">
              <dt className="text-label-s text-ink-3">{k}</dt>
              <dd className="text-[19px] leading-[1.5] font-semibold tabular-nums text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      {/* satu minggu saja belum jadi grafik */}
      {data.length > 1 && (
        <figure className="flex min-w-0 flex-col gap-3">
          <figcaption className="flex flex-wrap items-center justify-between gap-3 text-label-s text-ink-3">
            Per minggu
            <span className="flex gap-4">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px]" style={{ background: SERI.laporan }} />
                Masuk
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px]" style={{ background: SERI.selesai }} />
                Selesai
              </span>
            </span>
          </figcaption>
          <div className="h-[170px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barGap={2} barCategoryGap="34%" maxBarSize={34} margin={{ top: 8, right: 4, bottom: 0, left: -28 }}>
                <CartesianGrid stroke="var(--grafik-grid)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--grafik-grid)" }} stroke="var(--color-text-muted)" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} domain={[0, "dataMax"]} tickCount={3} tickLine={false} axisLine={false} stroke="var(--color-text-muted)" tick={{ fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: "rgb(255 255 255 / 0.05)" }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="kotak rounded-sm bg-surface px-3 py-2 text-label-s text-ink">
                        Minggu {label}: {payload[0]?.payload.laporan} masuk, {payload[0]?.payload.selesai} selesai
                      </div>
                    ) : null
                  }
                />
                <Bar dataKey="laporan" name="Masuk" fill={SERI.laporan} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="selesai" name="Selesai" fill={SERI.selesai} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
    </section>
  );
}
