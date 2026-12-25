"use client";

import type { PeranHakJawab, Project, RightOfReply } from "@indramaju/engine/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { GalatApi, kirim, usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { KotakGalat } from "../app/keadaan";
import { kelasSekunder } from "../app/kontrol";
import { Ikon } from "../ikon";
import { PilButton } from "../ui/liquid-glass-button";

// Form hak jawab (Dinas, Pengembang, dan pemilik rumah): ringkasan + dokumen pendukung, tercatat di log audit.

export const kotak = "kaca flex flex-col gap-5 rounded-[22px] p-6";

const TEKS: Record<PeranHakJawab, { judul: string; contoh: string }> = {
  dinas: { judul: "Unggah tanggapan dinas", contoh: "mis. Teguran tertulis pertama dikirim 10 Des." },
  pengembang: { judul: "Ajukan hak jawab", contoh: "mis. PBG terbit 2025; KDB terukur termasuk kanopi non-permanen." },
  pemilik_rumah: { judul: "Jawab sebagai pemilik rumah", contoh: "mis. Rumah ini sudah kami tempati sejak 1995. Kami minta penjelasan soal relokasi dan ganti rugi." },
};

const DOKUMEN: Record<PeranHakJawab, { nilai: RightOfReply["jenis_dokumen"]; label: string }[]> = {
  pemilik_rumah: [
    { nilai: "bukti_hunian", label: "Bukti hunian lama" },
    { nilai: "pbg_sah", label: "PBG/IMB sah" },
    { nilai: "lainnya", label: "Lainnya" },
  ],
  pengembang: [
    { nilai: "pbg_sah", label: "PBG sah" },
    { nilai: "kajian_drainase", label: "Kajian drainase" },
    { nilai: "revisi", label: "Revisi rencana" },
    { nilai: "lainnya", label: "Lainnya" },
  ],
  dinas: [
    { nilai: "surat_teguran", label: "Surat teguran" },
    { nilai: "pbg_sah", label: "Konfirmasi PBG" },
    { nilai: "lainnya", label: "Lainnya" },
  ],
};

export function FormHakJawab({ peran }: { peran: PeranHakJawab }) {
  const sp = useSearchParams();
  const id = useId();
  const proyek = usePermintaan<Project[]>("/api/projects");
  const [projectId, setProjectId] = useState(sp.get("proyek") ?? "");
  const [jenis, setJenis] = useState<RightOfReply["jenis_dokumen"]>(DOKUMEN[peran][0]!.nilai);
  const [ringkasan, setRingkasan] = useState("");
  const [dokumen, setDokumen] = useState<File | null>(null);
  const [galatDok, setGalatDok] = useState<string | null>(null);
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState<GalatApi | null>(null);
  const [terkirim, setTerkirim] = useState<RightOfReply | null>(null);
  const inputDok = useRef<HTMLInputElement>(null);

  const valid = projectId && ringkasan.trim() && !galatDok;

  async function kirimHak(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setProses(true);
    setGalat(null);
    const f = new FormData();
    f.set("project_id", projectId);
    f.set("peran", peran);
    f.set("jenis_dokumen", jenis);
    f.set("ringkasan", ringkasan.trim());
    if (dokumen) f.set("dokumen", dokumen);
    try {
      setTerkirim(await kirim<RightOfReply>("/api/replies", f, peran === "pemilik_rumah" ? "warga" : peran));
      setRingkasan("");
      setDokumen(null);
    } catch (err) {
      setGalat(err instanceof GalatApi ? err : new GalatApi(0, "galat", "Hak jawab gagal dikirim."));
    } finally {
      setProses(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-judul`} className={kotak}>
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-judul`} className="text-h3 text-ink">
          {TEKS[peran].judul}
        </h2>
        <p className="text-body-s text-ink-2">Masuk ke log audit publik dan status kasus proyek berubah jadi Klarifikasi.</p>
      </div>
      <form onSubmit={kirimHak} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-proyek`} className="text-label-s text-ink-2">
            Proyek
          </label>
          <div className="relative">
            <select
              id={`${id}-proyek`}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={!proyek.data}
              className="h-12 w-full appearance-none rounded-md border border-line-strong bg-surface pr-10 pl-3.5 text-body-m text-ink outline-none focus:border-focus disabled:opacity-60"
            >
              <option value="">{proyek.galat ? "Daftar proyek gagal dimuat" : proyek.memuat ? "Memuat…" : "Pilih proyek"}</option>
              {proyek.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama_fiktif}
                </option>
              ))}
            </select>
            <Ikon nama="chevron-down" ukuran={16} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-3" />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-label-s text-ink-2">Jenis dokumen</legend>
          <div className="flex flex-wrap gap-2">
            {DOKUMEN[peran].map((d) => (
              <label
                key={d.nilai}
                className={cn(
                  "cursor-pointer rounded-full border px-4 py-2 text-label-m transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                  jenis === d.nilai ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink hover:border-ink-3",
                )}
              >
                <input type="radio" name={`${id}-jenis`} className="sr-only" checked={jenis === d.nilai} onChange={() => setJenis(d.nilai)} />
                {d.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-ringkasan`} className="text-label-s text-ink-2">
            Ringkasan (tampil publik)
          </label>
          <textarea
            id={`${id}-ringkasan`}
            rows={4}
            maxLength={2000}
            value={ringkasan}
            onChange={(e) => setRingkasan(e.target.value)}
            placeholder={TEKS[peran].contoh}
            className="resize-none rounded-md border border-line-strong bg-surface px-3.5 py-3 text-body-m text-ink outline-none placeholder:text-ink-3 focus:border-focus"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-label-s text-ink-2">Dokumen (PDF/JPEG/PNG, maks 5 MB, opsional)</span>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => inputDok.current?.click()} className={kelasSekunder}>
              <Ikon nama="upload" ukuran={16} />
              {dokumen ? "Ganti dokumen" : "Pilih dokumen"}
            </button>
            {dokumen && <span className="truncate text-body-s text-ink-2">{dokumen.name}</span>}
          </div>
          <input
            ref={inputDok}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              setGalatDok(null);
              if (!f) return;
              if (!["application/pdf", "image/jpeg", "image/png"].includes(f.type)) return setGalatDok("Dokumen harus PDF, JPEG, atau PNG.");
              if (f.size > 5 * 1024 * 1024) return setGalatDok("Ukuran dokumen maksimal 5 MB.");
              setDokumen(f);
            }}
          />
          {peran === "pemilik_rumah" && (
            <p className="text-label-s text-ink-3">Dokumenmu tidak ditampilkan ke publik. Jangan tulis nama lengkap, NIK, atau nomor telepon di ringkasan.</p>
          )}
          {galatDok && <p className="text-label-s text-[var(--color-status-pelanggaran-fg)]">{galatDok}</p>}
        </div>

        {galat && <KotakGalat galat={galat} />}
        {terkirim && (
          <p role="status" className="flex items-center gap-2 text-body-s text-[var(--color-status-patuh-fg)]">
            <Ikon nama="check-circle" ukuran={16} />
            Terkirim dan tercatat di log.{" "}
            <Link href={`/peta?proyek=${terkirim.project_id.replace(/^proyek-/, "")}`} className="underline underline-offset-2">
              Lihat di proyek
            </Link>
            <span aria-hidden>·</span>
            <Link href="/integritas" className="underline underline-offset-2">
              Cek di log integritas
            </Link>
          </p>
        )}
        <PilButton type="submit" disabled={!valid || proses} className="h-11 w-fit px-5">
          {proses ? "Mengirim…" : "Kirim"}
        </PilButton>
      </form>
    </section>
  );
}
