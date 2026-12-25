"use client";

import { SLA_HARI_KERJA } from "@indramaju/engine";
import { LABEL_STATUS_KASUS, LABEL_STATUS_KEPATUHAN, type StatusKasus } from "@indramaju/engine/types";
import { useEffect, useState } from "react";
import { durasi, pendekHash, waktu } from "@/lib/format";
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
      className={cn("inline-flex items-center gap-1.5 rounded-full py-[5px] pr-3 pl-2 text-label-s whitespace-nowrap", className)}
      style={{
        background: `var(--color-status-${g.token}-bg)`,
        color: `var(--color-status-${g.token}-fg)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, var(--color-status-${g.token}-fg) 22%, transparent)`,
      }}
    >
      <Ikon nama={g.ikon} ukuran={15} />
      {LABEL_STATUS_KASUS[status]}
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
      title={lewat ? `Tenggat ${SLA_HARI_KERJA} hari kerja terlewati. Keterlambatan ini tercatat di kinerja instansi.` : `Sisa waktu verifikasi Dinas (${SLA_HARI_KERJA} hari kerja).`}
      className={cn(
        "inline-flex items-center gap-1.5 tabular-nums text-data-s",
        lewat ? "text-[var(--color-status-pelanggaran-fg)]" : "text-[var(--color-status-ketidaksesuaian-fg)]",
        className,
      )}
    >
      <Ikon nama="clock" ukuran={14} />
      {lewat ? `Lewat tenggat ${durasi(-sisa)} · tercatat terlambat` : `SLA sisa ${durasi(sisa)}`}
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
                kini && "animate-[tumbuh-x_600ms_var(--ease-out)_both] origin-left",
              )}
            />
            <span className={cn("text-[11px] leading-[14px]", kini ? "text-ink" : lewat ? "text-ink-2" : "text-ink-3")}>
              {LABEL_STATUS_KASUS[s]}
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

function labelStatusApa(s: string) {
  return (
    (LABEL_STATUS_KASUS as Record<string, string>)[s] ?? (LABEL_STATUS_KEPATUHAN as Record<string, string>)[s] ?? s
  );
}

const AKSI: Record<string, string> = {
  laporan_masuk: "Laporan masuk",
  mulai_verifikasi: "Dinas mulai memverifikasi",
  verifikasi_dinas: "Keputusan dinas",
  hak_jawab: "Hak jawab diunggah",
};

export function RiwayatStatus({ entri, className }: { entri: EntriRiwayat[]; className?: string }) {
  const urut = [...entri].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0) || a.ts.localeCompare(b.ts));
  return (
    <ol className={cn("relative flex flex-col", className)}>
      {urut.map((e, i) => {
        const aksi = typeof e.payload?.aksi === "string" ? AKSI[e.payload.aksi] : undefined;
        const catatan = typeof e.payload?.catatan === "string" ? e.payload.catatan : undefined;
        const terakhir = i === urut.length - 1;
        return (
          <li key={`${e.seq}-${e.ts}`} className="muncul-gulir-kecil relative flex gap-3 pb-5 last:pb-0">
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
                {e.from_status ? (
                  <>
                    <span className="text-ink-3">{labelStatusApa(e.from_status)} →</span> {labelStatusApa(e.to_status)}
                  </>
                ) : (
                  labelStatusApa(e.to_status)
                )}
              </p>
              {aksi && <p className="text-body-s text-ink-2">{aksi}</p>}
              {catatan && <p className="text-body-s text-ink-2">“{catatan}”</p>}
              <p className="flex flex-wrap gap-x-3 tabular-nums text-data-s text-ink-3">
                <span>{waktu(e.ts)}</span>
                {e.seq !== undefined && <span>#{e.seq}</span>}
                {e.hash && <span title={e.hash}>{pendekHash(e.hash)}</span>}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
