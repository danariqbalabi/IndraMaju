"use client";

import type { Peran } from "@indramaju/engine/types";
import { SLA_HARI_KERJA } from "@indramaju/engine";
import { Ikon, type NamaIkon } from "../ikon";
import { usePeran } from "../peran";
import { TautanTombol } from "../tombol";

// Langkah tiap peran. Kata tebalnya sama persis dengan tulisan di tombol, supaya gampang dicari di layar.

type Langkah = [aksi: string, hasil: string];
const PERAN: { peran: Peran; nama: string; untuk: string; ikon: NamaIkon; href: string; ajakan: string; langkah: Langkah[] }[] = [
  {
    peran: "warga",
    nama: "Warga",
    untuk: "Mau membeli tanah, membangun, atau melaporkan bangunan.",
    ikon: "user",
    href: "/peta",
    ajakan: "Mulai cek tanah",
    langkah: [
      ["Cek tanah", "Ketik nama desa atau ketuk titiknya di peta, lalu baca hasil dan sarannya."],
      ["Syarat izin", "Mau membangun? Isi rencananya untuk melihat dokumen yang harus disiapkan."],
      ["Lapor", "Lihat bangunan yang mencurigakan? Tandai lokasinya, pilih jenisnya, lalu kirim."],
      ["Cek laporan", "Masukkan kode laporanmu untuk melihat prosesnya sampai diputuskan."],
    ],
  },
  {
    peran: "pengembang",
    nama: "Pengembang",
    untuk: "Punya proyek yang dilaporkan atau ada temuannya.",
    ikon: "upload",
    href: "/portal",
    ajakan: "Coba sebagai pengembang",
    langkah: [
      ["Tanggapi laporan", "Buka dari menu Lainnya, lalu pilih Pengembang."],
      ["Soal bangunan yang mana", "Pilih proyekmu dari daftar."],
      ["Buktimu apa", "Pilih jenis buktinya, tulis penjelasan, dan lampirkan dokumen kalau ada."],
      ["Kirim jawaban", "Jawabanmu dibaca dinas sebelum memutuskan dan masuk catatan keputusan."],
    ],
  },
  {
    peran: "dinas",
    nama: "Dinas",
    untuk: "Memeriksa laporan warga dan memberi keputusan.",
    ikon: "shield-check",
    href: "/portal",
    ajakan: "Coba sebagai dinas",
    langkah: [
      ["Tanggapi laporan", "Buka dari menu Lainnya, lalu pilih Dinas."],
      ["Pilih laporannya", `Buka satu laporan dari daftar. Batasnya ${SLA_HARI_KERJA} hari kerja.`],
      ["Mulai periksa", "Statusnya berubah, dan pelapor bisa melihatnya."],
      ["Simpan keputusan", "Pilih keputusannya dan tulis alasannya. Alasan ini dibaca umum."],
    ],
  },
];

export function LangkahPeran() {
  const { setPeran } = usePeran();
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {PERAN.map((p) => (
        <section key={p.peran} aria-labelledby={`panduan-${p.peran}`} className="kotak flex flex-col gap-5 rounded-md p-5 sm:p-7">
          <div className="flex flex-col gap-1.5">
            <h2 id={`panduan-${p.peran}`} className="flex items-center gap-2.5 text-h3 text-ink">
              <Ikon nama={p.ikon} ukuran={20} className="text-accent-ink" />
              {p.nama}
            </h2>
            <p className="text-body-s text-ink-2">{p.untuk}</p>
          </div>
          <ol className="flex flex-1 flex-col gap-4">
            {p.langkah.map(([aksi, hasil], i) => (
              <li key={aksi} className="flex gap-3">
                <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line-strong text-label-s tabular-nums text-ink-2">
                  {i + 1}
                </span>
                <span className="flex flex-col gap-0.5 pt-0.5">
                  <span className="text-label-m text-ink">{aksi}</span>
                  <span className="text-body-s text-ink-2">{hasil}</span>
                </span>
              </li>
            ))}
          </ol>
          <TautanTombol href={p.href} varian={p.peran === "warga" ? "primary" : "secondary"} onClick={() => setPeran(p.peran)} className="w-fit">
            {p.ajakan}
          </TautanTombol>
        </section>
      ))}
    </div>
  );
}
