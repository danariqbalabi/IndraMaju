"use client";

import { cekKepatuhan } from "@indramaju/engine";
import type { EngineData, ProjectDetail } from "@indramaju/engine/types";
import { useEffect, useMemo, useState } from "react";
import { muatDataEngine } from "@/lib/data-peta";
import { angka } from "@/lib/format";
import { ambil } from "@/lib/klien";
import { putusan, WARNA_STATUS } from "../app/hasil-cek";
import { Kerangka } from "../app/keadaan";
import { StatusBadge } from "../status";

// Data tiap bangunan disimpan, jadi ketukan berikutnya tidak menunggu server lagi. Yang gagal dicoba lagi saat ada ketukan.
const simpanan = new Map<string, Promise<ProjectDetail>>();
function muatContoh(id: string) {
  let p = simpanan.get(id);
  if (!p) {
    p = ambil<ProjectDetail>(`/api/projects/${id}`);
    p.catch(() => simpanan.delete(id));
    simpanan.set(id, p);
  }
  return p;
}

/** Hasil cek satu bangunan contoh. Mesin dan datanya sama dengan halaman Cek tanah, jadi jawabannya pasti sama. */
export default function KartuTanah({ id, semua }: { id: string; semua: string[] }) {
  const [data, setData] = useState<EngineData | null>(null);
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    muatDataEngine()
      .then(setData)
      .catch(() => setGagal(true));
  }, []);
  const [detail, setDetail] = useState<Record<string, ProjectDetail | "gagal">>({});
  useEffect(() => {
    // yang sedang dipilih dulu, lalu sisanya
    for (const i of [id, ...semua.filter((x) => x !== id)]) {
      muatContoh(i).then(
        (d) => setDetail((s) => (s[i] === d ? s : { ...s, [i]: d })),
        () => setDetail((s) => ({ ...s, [i]: "gagal" })),
      );
    }
  }, [id, semua]);
  const isi = detail[id];
  const d = isi === "gagal" ? undefined : isi;
  const hasil = useMemo(
    () => (d && data ? cekKepatuhan({ titik: d.titik, tapak: d.tapak ?? undefined, luas_lahan_m2: d.luas_lahan_m2 ?? undefined, hunian_lama: d.hunian_lama, pbg: d.pbg }, data) : null),
    [d, data],
  );

  if (isi === "gagal" || gagal) return <p className="text-body-m text-ink-2">Contohnya belum bisa dimuat. Kamu tetap bisa mengecek lewat peta.</p>;
  if (!d || !hasil) return <Kerangka baris={3} />;
  const nama = d.nama_fiktif.replace(/^Proyek \w+: /, "");
  return (
    <div key={id} className="berurut flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <StatusBadge status={hasil.status} />
        <span className="text-label-s text-ink-2">Risiko {angka(hasil.skor.total)} dari 100</span>
      </div>
      <p className="judul text-[24px] leading-[1.2] tracking-[-0.022em] text-balance md:text-[28px]" style={{ color: `var(--color-status-${WARNA_STATUS[hasil.status]}-fg)` }}>
        {putusan(hasil)}
      </p>
      <p className="text-body-s text-ink-2">
        {nama.charAt(0).toUpperCase() + nama.slice(1)}, {`Kec.\u00a0${d.kecamatan}`}
      </p>
    </div>
  );
}
