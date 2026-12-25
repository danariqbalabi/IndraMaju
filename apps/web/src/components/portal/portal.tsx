"use client";

import { LABEL_STATUS_KASUS, type Project } from "@indramaju/engine/types";
import { usePermintaan } from "@/lib/klien";
import { Kerangka, KotakGalat } from "../app/keadaan";
import { kelasSekunder } from "../app/kontrol";
import { usePeran } from "../peran";
import { StatusPin } from "../status";
import { PilButton } from "../ui/liquid-glass-button";
import { PortalDinas } from "./dinas";
import { FormHakJawab } from "./hak-jawab";

// Portal demo untuk peran Dinas, Pengembang, dan warga pemilik rumah (role switcher, tanpa login; server memeriksa x-demo-role).
// Setiap aksi di sini menambah satu entri ke rantai log audit.


export function Portal() {
  const { peran, setPeran } = usePeran();

  if (peran !== "dinas" && peran !== "pengembang") {
    return (
      <div className="flex max-w-[640px] flex-col gap-6">
        <p className="text-body-l text-ink-2">
          Rumahmu masuk daftar pemeriksaan? Kamu berhak menjawab lewat formulir di bawah. Portal ini juga dipakai{" "}
          <strong className="font-medium text-ink">Dinas</strong> (memverifikasi laporan) dan <strong className="font-medium text-ink">Pengembang</strong>{" "}
          (memberi hak jawab). Tidak perlu login; pilih peran di sini atau di kepala halaman.
        </p>
        <div className="flex flex-wrap gap-2">
          <PilButton type="button" onClick={() => setPeran("dinas")} className="h-11 px-5">
            Masuk sebagai Dinas
          </PilButton>
          <button type="button" onClick={() => setPeran("pengembang")} className={kelasSekunder}>
            Masuk sebagai Pengembang
          </button>
        </div>
        <FormHakJawab peran="pemilik_rumah" />
      </div>
    );
  }

  return peran === "dinas" ? <PortalDinas /> : <PortalPengembang />;
}

/* ------------------------------------------------------------------ */

function PortalPengembang() {
  const proyek = usePermintaan<Project[]>("/api/projects");
  const disorot = proyek.data?.filter((p) => p.status_kepatuhan !== "patuh" || p.flags.length > 0) ?? [];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <FormHakJawab peran="pengembang" />
      <section aria-labelledby="judul-sorot" className="flex flex-col gap-4">
        <h2 id="judul-sorot" className="text-h3 text-ink">
          Proyek dengan indikasi
        </h2>
        <p className="text-body-s text-ink-2">Pemilik proyek bisa mengunggah bukti supaya status dikoreksi secara adil. Dinas tetap yang memutuskan.</p>
        {proyek.memuat && <Kerangka baris={3} />}
        {proyek.galat && <KotakGalat galat={proyek.galat} ulangi={proyek.ulangi} />}
        <ul className="flex flex-col">
          {disorot.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border-t border-line py-3.5 first:border-t-0">
              <StatusPin status={p.status_kepatuhan} className="shrink-0 scale-90" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-label-m text-ink">{p.nama_fiktif}</span>
                <span className="text-label-s text-ink-3">{LABEL_STATUS_KASUS[p.status_kasus]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

