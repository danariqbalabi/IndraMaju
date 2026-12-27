"use client";

import { SLA_HARI_KERJA } from "@indramaju/engine";
import type { StatusKasus } from "@indramaju/engine/types";
import { useEffect, useState } from "react";
import { NAMA_KASUS, istilahResmi, namaStatus } from "@/lib/bahasa";
import { durasi, waktu } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "../ikon";

// Status kasus (alur M5) + hitung mundur SLA + riwayat status dari rantai log.

export const ALUR_KASUS: StatusKasus[] = ["terpantau", "sinyal_anomali", "verifikasi_dinas", "klarifikasi", "selesai"];

const GAYA_KASUS: Record<StatusKasus, { ikon: NamaIkon; token: string }> = {
  terpantau: { ikon: "map-pin", token: "selesai" },
  sinyal_anomali: { ikon: "pulse", token: "verifikasi" },
  verifikasi_dinas: { ikon: "clock", token: "ketidaksesuaian" },
  klarifikasi: { ikon: "file-alert", token: "maladmin" },
  selesai: { ikon: "check-circle", token: "patuh" },
  ditindaklanjuti: { ikon: "shield-check", token: "pelanggaran" },
};

export function ChipKasus({ status, className }: { status: StatusKasus; className?: string }) {
  const g = GAYA_KASUS[status];
  return (
    <span
      title={istilahResmi(status)}
      className={cn("inline-flex items-center gap-1.5 rounded-full py-[5px] pr-3 pl-2 text-label-s whitespace-nowrap", className)}
      style={{
        background: `var(--color-status-${g.token}-bg)`,
        color: `var(--color-status-${g.token}-fg)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, var(--color-status-${g.token}-fg) 22%, transparent)`,
      }}
    >
      <Ikon nama={g.ikon} ukuran={15} />
      {NAMA_KASUS[status]}
    </span>
  );
}

/** Sisa waktu SLA, diperbarui tiap menit */
export function HitungMundurSLA({ tenggat, className }: { tenggat: string; className?: string }) {
  const [kini, setKini] = useState<number | null>(null);
  useEffect(() => {
    const atur = () => setKini(Date.now());
    atur();
    const t = setInterval(atur, 60_000);
    return () => clearInterval(t);
  }, []);
  if (kini === null) return null;
  const sisa = new Date(tenggat).getTime() - kini;
  const lewat = sisa < 0;
  return (
    <span
      title={lewat ? `Batasnya ${SLA_HARI_KERJA} hari kerja. Keterlambatan ini masuk ke rapor dinas.` : `Dinas punya ${SLA_HARI_KERJA} hari kerja untuk memeriksa.`}
      className={cn(
        "inline-flex items-center gap-1.5 tabular-nums text-data-s",
        lewat ? "text-[var(--color-status-pelanggaran-fg)]" : "text-[var(--color-status-ketidaksesuaian-fg)]",
        className,
      )}
    >
      <Ikon nama="clock" ukuran={14} />
      {lewat ? `Dinas telat ${durasi(-sisa).replace(/^(\d+ hari) .*/, "$1")}` : `Sisa waktu dinas ${durasi(sisa)}`}
    </span>
  );
}

/** Progres alur kasus sebagai lima titik bersambung */
export function AlurKasus({ status }: { status: StatusKasus }) {
  const akhir = status === "ditindaklanjuti" ? "ditindaklanjuti" : "selesai";
  const alur = [...ALUR_KASUS.slice(0, 4), akhir] as StatusKasus[];
  const idx = alur.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Alur status kasus">
      {alur.map((s, i) => {
        const lewat = i < idx;
        const kini = i === idx;
        return (
          <li key={s} className="flex flex-col gap-2" aria-current={kini ? "step" : undefined}>
            <span
              className={cn(
                "h-1 rounded-full",
                lewat || kini ? "bg-accent" : "bg-[color-mix(in_oklab,var(--color-text-primary)_10%,transparent)]",
                kini && " origin-left",
              )}
            />
            <span className={cn("text-[12px] leading-[16px]", kini ? "text-ink" : lewat ? "text-ink-2" : "text-ink-3")}>
              {/* kata terpanjangnya boleh dipotong di HP yang sempit */}
              {NAMA_KASUS[s].replace("Ditindaklanjuti", "Ditindak\u00adlanjuti")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

type EntriRiwayat = {
  seq?: number;
  from_status: string | null;
  to_status: string;
  payload?: Record<string, unknown>;
  ts: string;
  hash?: string;
};

const AKSI: Record<string, string> = {
  laporan_masuk: "Laporan masuk",
  mulai_verifikasi: "Dinas mulai memeriksa",
  verifikasi_dinas: "Dinas memutuskan",
  hak_jawab: "Ada jawaban masuk",
  keputusan_dinas: "Dinas memutuskan",
};

/** Catatan yang tidak mengubah status (pemeriksaan foto dan cerita) diberi judul sendiri, supaya statusnya tidak terbaca dua kali */
function judulEntri(e: EntriRiwayat) {
  const apa = e.payload?.aksi === "moderasi_foto" ? "Foto" : e.payload?.aksi === "moderasi_deskripsi" ? "Cerita" : null;
  if (!apa) return namaStatus(e.to_status);
  return e.payload?.disetujui ? `${apa} disetujui untuk tampil` : `${apa} ditolak dan dihapus`;
}

export function RiwayatStatus({ entri, className }: { entri: EntriRiwayat[]; className?: string }) {
  const urut = [...entri].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0) || a.ts.localeCompare(b.ts));
  return (
    <ol className={cn("relative flex flex-col", className)}>
      {urut.map((e, i) => {
        const aksi = typeof e.payload?.aksi === "string" ? AKSI[e.payload.aksi] : undefined;
        const catatan = typeof e.payload?.catatan === "string" ? e.payload.catatan : undefined;
        const terakhir = i === urut.length - 1;
        return (
          <li key={`${e.seq}-${e.ts}`} className="relative flex gap-3 pb-5 last:pb-0">
            {!terakhir && <span aria-hidden className="absolute top-4 bottom-0 left-[5px] w-px bg-line-strong" />}
            <span
              aria-hidden
              className={cn(
                "relative mt-1.5 size-[11px] shrink-0 rounded-full border-2",
                terakhir ? "border-accent bg-accent" : "border-line-strong bg-canvas",
              )}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-label-m text-ink">
                {judulEntri(e)}
              </p>
              {aksi && <p className="text-body-s text-ink-2">{aksi}</p>}
              {catatan && <p className="text-body-s text-ink-2">“{catatan}”</p>}
              <p className="tabular-nums text-data-s text-ink-3">
                {waktu(e.ts)}
                {e.seq !== undefined && `, catatan #${e.seq}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
