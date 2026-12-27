"use client";

import { SLA_HARI_KERJA } from "@indramaju/engine";
import type { Peran, Project } from "@indramaju/engine/types";
import { NAMA_KASUS } from "@/lib/bahasa";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { KepalaHalaman } from "../app/halaman";
import { Kerangka, KotakGalat } from "../app/keadaan";
import { usePeran } from "../peran";
import { StatusPin } from "../status";
import { PortalDinas } from "./dinas";
import { FormHakJawab } from "./hak-jawab";

// Portal demo untuk peran Dinas, Pengembang, dan warga pemilik rumah (role switcher, tanpa login; server memeriksa x-demo-role).
// Setiap aksi di sini menambah satu entri ke rantai log audit.

const KEPALA: Record<Exclude<Peran, "pemohon">, { judul: string; ket: string }> = {
  warga: { judul: "Tanggapi laporan", ket: "Kalau rumahmu dilaporkan, kirim penjelasan dan buktimu di sini sebelum dinas memutuskan." },
  pengembang: { judul: "Tanggapi laporan", ket: "Kalau proyekmu dilaporkan, kirim penjelasan dan buktimu di sini. Dinas yang memutuskan." },
  dinas: { judul: "Tanggapi laporan", ket: `Periksa laporan warga dan beri keputusan. Batasnya ${SLA_HARI_KERJA} hari kerja per laporan.` },
};
const SEBAGAI: { nilai: Peran; label: string }[] = [
  { nilai: "warga", label: "Pemilik rumah" },
  { nilai: "pengembang", label: "Pengembang" },
  { nilai: "dinas", label: "Dinas" },
];

export function Portal() {
  const { peran, setPeran } = usePeran();
  const k = KEPALA[peran === "pemohon" ? "warga" : peran];
  return (
    <>
      <div className="mb-8 flex flex-col items-start gap-3">
        <div role="group" aria-label="Kamu siapa" className="flex max-w-full rounded-full bg-inset/70 p-1">
          {SEBAGAI.map((s) => (
            <button
              key={s.nilai}
              type="button"
              aria-pressed={peran === s.nilai}
              onClick={() => setPeran(s.nilai)}
              className={cn("h-10 rounded-full px-3.5 text-label-m whitespace-nowrap transition-colors sm:px-5", peran === s.nilai ? "bg-inverse text-ink-inverse" : "text-ink-2 hover:text-ink")}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-label-s font-normal text-ink-3">Pilih kamu siapa. Ini demo tanpa akun, jadi boleh dicoba semuanya.</p>
      </div>
      <KepalaHalaman judul={k.judul} deskripsi={k.ket} />
      {peran === "dinas" ? <PortalDinas /> : peran === "pengembang" ? <PortalPengembang /> : <PortalWarga />}
    </>
  );
}

function PortalWarga() {
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
      <FormHakJawab peran="pemilik_rumah" />
      <section aria-labelledby="judul-sesudah" className="flex flex-col gap-4">
        <h2 id="judul-sesudah" className="text-h3 text-ink">
          Sesudah kamu kirim
        </h2>
        <ul className="flex flex-col gap-3 text-body-m text-ink-2">
          <li>Jawabanmu dibaca dinas sebelum memutuskan.</li>
          <li>Ringkasannya tampil untuk umum. Dokumennya tidak.</li>
          <li>Semuanya masuk catatan keputusan, jadi tidak bisa hilang diam-diam.</li>
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PortalPengembang() {
  const proyek = usePermintaan<Project[]>("/api/projects");
  const disorot = proyek.data?.filter((p) => p.status_kepatuhan !== "patuh" || p.flags.length > 0) ?? [];
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <FormHakJawab peran="pengembang" />
      <section aria-labelledby="judul-sorot" className="flex flex-col gap-4">
        <h2 id="judul-sorot" className="text-h3 text-ink">
          Proyek yang ada temuannya
        </h2>
        <p className="text-body-s text-ink-2">Punya bukti yang meluruskan? Kirim lewat formulir ini.</p>
        {proyek.memuat && <Kerangka baris={3} />}
        {proyek.galat && <KotakGalat galat={proyek.galat} ulangi={proyek.ulangi} />}
        <ul className="flex flex-col">
          {disorot.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border-t border-line py-3.5 first:border-t-0">
              <StatusPin status={p.status_kepatuhan} className="shrink-0 scale-90" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-label-m text-ink">{p.nama_fiktif}</span>
                <span className="text-label-s text-ink-3">{NAMA_KASUS[p.status_kasus]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
