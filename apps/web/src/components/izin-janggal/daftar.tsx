"use client";

import type { FlaggedPermit } from "@indramaju/engine/types";
import Link from "next/link";
import { useState } from "react";
import { alasanSingkat } from "@/lib/bahasa";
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
  const q = usePermintaan<FlaggedPermit[]>("/api/permits/flagged");
  // hanya kecamatan yang memang punya izin janggal, supaya tidak ada tombol yang isinya kosong
  const daftarKec = [...new Set((q.data ?? []).map((f) => f.project.kecamatan))].sort();
  const tampil = (q.data ?? []).filter((f) => !kecamatan || f.project.kecamatan === kecamatan);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Saring kecamatan">
          {["", ...daftarKec].map((k) => (
            <button
              key={k || "semua"}
              type="button"
              aria-pressed={kecamatan === k}
              onClick={() => setKecamatan(k)}
              className={cn(
                "h-10 rounded-full border px-4 text-label-m transition-colors",
                kecamatan === k ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink-2 hover:text-ink",
              )}
            >
              {k || "Semua"}
            </button>
          ))}
        </div>
        <TombolEkspor jenis="izin-janggal" />
      </div>

      {q.memuat && <Memuat />}
      {q.galat && <KotakGalat galat={q.galat} ulangi={q.ulangi} />}
      {q.data && tampil.length === 0 && (
        <Kosong judul="Belum ada izin janggal.">
          Setiap izin dicocokkan dengan lokasinya. Kalau semuanya cocok, daftar ini kosong.
        </Kosong>
      )}

      {tampil.length > 0 && (
        <ul className="flex flex-col gap-4">
          {tampil.map((f) => (
            <li
              key={f.project.id}
              className="kotak grid grid-cols-1 gap-6 rounded-md p-5 md:grid-cols-[minmax(0,1fr)_260px] md:p-7"
            >
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {f.flags.map((fl) => (
                    <StatusBadge key={fl} status={fl} />
                  ))}
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="judul text-[23px] leading-[1.22] tracking-[-0.02em] text-ink">{f.project.nama_fiktif}</h2>
                  <p className="text-label-s text-ink-3">Kec. {f.project.kecamatan}</p>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {f.alasan.map((a) => (
                    <li key={a} className="flex max-w-[56ch] gap-2.5 text-body-m text-ink">
                      <Ikon nama="not-equal" ukuran={16} className="mt-1 shrink-0 text-ink-3" />
                      {alasanSingkat(a)}
                    </li>
                  ))}
                </ul>
                <details className="group">
                  <summary className="flex min-h-10 w-fit cursor-pointer list-none items-center gap-1.5 text-label-m text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
                    Baca versi hukumnya
                    <Ikon nama="chevron-down" ukuran={14} className="transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="flex flex-col gap-2 pt-1 pb-2">
                    {f.alasan.map((a) => (
                      <li key={a} className="max-w-[68ch] text-body-s text-ink-3">
                        {a}
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
              <div className="flex flex-col justify-between gap-5 border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-body-s">
                  <dt className="text-ink-3">Nomor izin</dt>
                  <dd className="truncate tabular-nums text-ink">{f.pbg.nomor_pbg}</dd>
                  <dt className="text-ink-3">Terbit</dt>
                  <dd className="text-ink">{tanggal(f.pbg.tanggal_terbit)}</dd>
                  <dt className="text-ink-3">Luas di izin</dt>
                  <dd className="tabular-nums text-ink">{angka(f.pbg.kdb_izin)}% dari lahan</dd>
                  <dt className="text-ink-3">Risiko</dt>
                  <dd className="tabular-nums text-ink">{angka(f.project.skor)} dari 100</dd>
                </dl>
                <Link
                  href={`/peta?proyek=${f.project.id.replace(/^proyek-/, "")}`}
                  className="inline-flex h-10 w-fit items-center gap-2 kaca rounded-full px-4 text-label-m text-ink transition-[filter] hover:brightness-125"
                >
                  Lihat di peta
                  <Ikon nama="arrow-right" ukuran={16} />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-body-s text-ink-3">
        Ini dugaan yang perlu dicek dinas, bukan tuduhan. Punya penjelasan?{" "}
        <Link href="/portal" className="text-ink underline underline-offset-4">
          Kirim jawabanmu
        </Link>
        .
      </p>
    </div>
  );
}
