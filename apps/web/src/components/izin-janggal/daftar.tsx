"use client";

import type { FlaggedPermit } from "@indramaju/engine/types";
import Link from "next/link";
import { useEffect, useState } from "react";
import { muatKecamatan } from "@/lib/data-peta";
import { angka, tanggal } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { TombolEkspor } from "../app/ekspor";
import { Kosong, KotakGalat, Memuat } from "../app/keadaan";
import { Ikon } from "../ikon";
import { StatusBadge } from "../status";

// Daftar izin janggal (M4): PBG aktif yang lokasinya bertentangan dengan aturan keras,
// atau KDB di izin beda jauh dengan KDB terukur. Kalimat alasan dari server (engine).

export function DaftarIzinJanggal() {
  const [kecamatan, setKecamatan] = useState("");
  const [daftarKec, setDaftarKec] = useState<string[]>([]);
  const q = usePermintaan<FlaggedPermit[]>(`/api/permits/flagged${kecamatan ? `?kecamatan=${encodeURIComponent(kecamatan)}` : ""}`);

  useEffect(() => {
    muatKecamatan()
      .then((k) => setDaftarKec(k.features.map((f) => f.properties.nama).sort()))
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Saring kecamatan">
          {["", ...daftarKec].map((k) => (
            <button
              key={k || "semua"}
              type="button"
              aria-pressed={kecamatan === k}
              onClick={() => setKecamatan(k)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-label-m transition-colors",
                kecamatan === k ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink-2 hover:text-ink",
              )}
            >
              {k || "Semua kecamatan"}
            </button>
          ))}
        </div>
        <TombolEkspor jenis="izin-janggal" />
      </div>

      {q.memuat && <Memuat />}
      {q.galat && <KotakGalat galat={q.galat} ulangi={q.ulangi} />}
      {q.data && q.data.length === 0 && (
        <Kosong judul={kecamatan ? `Tidak ada izin janggal di ${kecamatan}.` : "Belum ada izin janggal."}>
          Mesin memeriksa setiap PBG di registri sandbox. Kalau semuanya cocok dengan aturan, daftar ini kosong.
        </Kosong>
      )}

      {q.data && q.data.length > 0 && (
        <ul className="flex flex-col gap-4">
          {q.data.map((f, i) => (
            <li
              key={f.project.id}
              className="kaca muncul-gulir grid gap-6 rounded-[22px] p-6 md:grid-cols-[minmax(0,1fr)_260px] md:p-7"
            >
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {f.flags.map((fl) => (
                    <StatusBadge key={fl} status={fl} />
                  ))}
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="text-[22px] leading-[1.25] font-medium tracking-[-0.02em] text-ink">{f.project.nama_fiktif}</h2>
                  <p className="text-label-s text-ink-3">Kec. {f.project.kecamatan}</p>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {f.alasan.map((a) => (
                    <li key={a} className="flex gap-2.5 text-body-m text-ink-2">
                      <Ikon nama="not-equal" ukuran={16} className="mt-1 shrink-0 text-ink-3" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col justify-between gap-5 border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-body-s">
                  <dt className="text-ink-3">PBG</dt>
                  <dd className="truncate tabular-nums text-data-s text-ink">{f.pbg.nomor_pbg}</dd>
                  <dt className="text-ink-3">Terbit</dt>
                  <dd className="text-ink">{tanggal(f.pbg.tanggal_terbit)}</dd>
                  <dt className="text-ink-3">KDB izin</dt>
                  <dd className="tabular-nums text-data-s text-ink">{angka(f.pbg.kdb_izin)}%</dd>
                  <dt className="text-ink-3">Skor</dt>
                  <dd className="tabular-nums text-data-s text-ink">{angka(f.project.skor)}</dd>
                </dl>
                <Link
                  href={`/peta?proyek=${f.project.id.replace(/^proyek-/, "")}`}
                  className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-line-strong px-4 text-label-m text-ink transition-colors hover:border-ink-3"
                >
                  Lihat di peta
                  <Ikon nama="arrow-right" ukuran={16} />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-label-s text-ink-3">
        Label di atas adalah indikasi yang perlu diverifikasi instansi, bukan tuduhan. Pemilik dan dinas bisa memberi hak jawab lewat portal.
      </p>
    </div>
  );
}
