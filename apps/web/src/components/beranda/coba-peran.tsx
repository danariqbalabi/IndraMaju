"use client";

import type { Peran } from "@indramaju/engine/types";
import { useState } from "react";
import { Segmen } from "../app/kontrol";
import { DAFTAR_PERAN, labelPeran, usePeran } from "../peran";
import { Jendela } from "../sketsa/jendela";
import { TautanTombol } from "../tombol";

type Isi = { href: string; ajakan: string; baris: string[] };
const WARGA: Isi = {
  href: "/lapor",
  ajakan: "Lapor sebagai Warga",
  baris: ["Tandai titik di peta", "Tambah foto, wajah otomatis diburamkan", "Simpan kode lacak untuk memantau"],
};
const ISI: Partial<Record<Peran, Isi>> = {
  dinas: {
    href: "/portal",
    ajakan: "Masuk sebagai Dinas",
    baris: ["Ambil laporan dari antrean", "Periksa foto dan hasil cek otomatis", "Tulis keputusan, tercatat di log publik"],
  },
  pengembang: {
    href: "/portal",
    ajakan: "Masuk sebagai Pengembang",
    baris: ["Lihat proyek yang ditandai", "Unggah bukti atau revisi sebagai hak jawab", "Tunggu keputusan Dinas"],
  },
};

/** Adegan 5: satu jendela, isinya berganti sesuai peran. */
export function CobaPeran() {
  const { setPeran } = usePeran();
  const [pilih, setPilih] = useState<Peran>("warga");
  const isi = ISI[pilih] ?? WARGA;
  return (
    <div className="flex flex-col gap-5">
      <Segmen label="Lihat sebagai" nilai={pilih} pilihan={DAFTAR_PERAN} onGanti={setPilih} />
      <Jendela judul={`Layar ${labelPeran(pilih)}`} className="max-w-[720px] mx-0">
        <ol className="flex list-decimal flex-col gap-3 pl-5 text-body-m">
          {isi.baris.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ol>
        <TautanTombol href={isi.href} onClick={() => setPeran(pilih)} className="mt-6">
          {isi.ajakan}
        </TautanTombol>
      </Jendela>
    </div>
  );
}
