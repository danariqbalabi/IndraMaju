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
import { Tombol } from "../tombol";

// Form hak jawab (Dinas, Pengembang, dan pemilik rumah): ringkasan + dokumen pendukung, tercatat di log audit.

export const kotak = "kotak flex flex-col gap-5 rounded-md p-5 sm:p-7";

const TEKS: Record<PeranHakJawab, { judul: string; contoh: string }> = {
  dinas: { judul: "Kirim tanggapan dinas", contoh: "Contoh: teguran tertulis pertama dikirim 10 Des." },
  pengembang: { judul: "Kirim jawabanmu", contoh: "Contoh: izin terbit 2025. Yang terukur di peta termasuk kanopi sementara." },
  pemilik_rumah: { judul: "Kirim jawabanmu", contoh: "Contoh: rumah ini kami tempati sejak 1995. Kami minta penjelasan soal relokasi dan ganti rugi." },
};

const DOKUMEN: Record<PeranHakJawab, { nilai: RightOfReply["jenis_dokumen"]; label: string }[]> = {
  pemilik_rumah: [
    { nilai: "bukti_hunian", label: "Bukti sudah lama tinggal" },
    { nilai: "pbg_sah", label: "Izin bangunan (PBG/IMB)" },
    { nilai: "lainnya", label: "Lainnya" },
  ],
  pengembang: [
    { nilai: "pbg_sah", label: "Izin bangunan (PBG)" },
    { nilai: "kajian_drainase", label: "Kajian saluran air" },
    { nilai: "revisi", label: "Revisi rencana" },
    { nilai: "lainnya", label: "Lainnya" },
  ],
  dinas: [
    { nilai: "surat_teguran", label: "Surat teguran" },
    { nilai: "pbg_sah", label: "Konfirmasi izin (PBG)" },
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
      setGalat(err instanceof GalatApi ? err : new GalatApi(0, "galat", "Jawabanmu gagal terkirim."));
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
      </div>
      <form onSubmit={kirimHak} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-proyek`} className="text-label-s text-ink-2">
            Soal bangunan yang mana
          </label>
          <div className="relative">
            <select
              id={`${id}-proyek`}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={!proyek.data}
              className="h-12 w-full appearance-none rounded-md border border-line-strong bg-surface pr-10 pl-3.5 text-body-m text-ink outline-none focus:border-focus disabled:opacity-60"
            >
              <option value="">{proyek.galat ? "Daftar proyek gagal dimuat" : proyek.memuat ? "Memuat…" : "Pilih dari daftar"}</option>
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
          <legend className="mb-2 text-label-s text-ink-2">Buktimu apa</legend>
          <div className="flex flex-wrap gap-2">
            {DOKUMEN[peran].map((d) => (
              <label
                key={d.nilai}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center rounded-sm border px-4 py-2 text-label-m transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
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
            Penjelasanmu (dibaca umum)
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
          <span className="text-label-s text-ink-2">Dokumen, boleh kosong (PDF atau foto, paling besar 4 MB)</span>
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
              if (f.size > 4 * 1024 * 1024) return setGalatDok("Ukuran dokumen maksimal 4 MB.");
              setDokumen(f);
            }}
          />
          {peran === "pemilik_rumah" && (
            <p className="text-label-s text-ink-3">Dokumenmu tidak ditampilkan ke umum. Di penjelasan, jangan tulis nama lengkap, NIK, atau nomor HP.</p>
          )}
          {galatDok && <p className="text-label-s text-[var(--color-status-pelanggaran-fg)]">{galatDok}</p>}
        </div>

        {galat && <KotakGalat galat={galat} />}
        {terkirim && (
          <p role="status" className="flex items-center gap-2 text-body-s text-[var(--color-status-patuh-fg)]">
            <Ikon nama="check-circle" ukuran={16} />
            Terkirim dan sudah dicatat.{" "}
            <Link href={`/peta?proyek=${terkirim.project_id.replace(/^proyek-/, "")}`} className="underline underline-offset-2">
              Lihat di peta
            </Link>
            <Link href="/integritas" className="underline underline-offset-2">
              Catatan keputusan
            </Link>
          </p>
        )}
        <Tombol ikon={null} type="submit" disabled={!valid || proses} className="h-12 w-full px-7 sm:w-fit">
          {proses ? "Mengirim…" : "Kirim jawaban"}
        </Tombol>
      </form>
    </section>
  );
}
