import {
  LABEL_FLAG,
  LABEL_STATUS_KEPATUHAN,
  type PermitFlag,
  type StatusKepatuhan,
} from "@indramaju/engine/types";
import { Ikon, type NamaIkon } from "./ikon";

// Status audit. Warna nggak pernah dipakai sendirian: selalu ikon + label.
// Bahasanya selalu "indikasi" (label diambil dari kontrak engine).

export type NadaStatus = StatusKepatuhan | PermitFlag | "selesai";

const nada: Record<NadaStatus, { ikon: NamaIkon; token: string; label: string }> = {
  patuh: { ikon: "check-circle", token: "patuh", label: LABEL_STATUS_KEPATUHAN.patuh },
  perlu_verifikasi: { ikon: "clock", token: "verifikasi", label: LABEL_STATUS_KEPATUHAN.perlu_verifikasi },
  indikasi_pelanggaran: { ikon: "alert", token: "pelanggaran", label: LABEL_STATUS_KEPATUHAN.indikasi_pelanggaran },
  indikasi_maladministrasi: {
    ikon: "file-alert",
    token: "maladmin",
    label: LABEL_STATUS_KEPATUHAN.indikasi_maladministrasi,
  },
  maladministrasi: { ikon: "file-alert", token: "maladmin", label: LABEL_FLAG.maladministrasi },
  ketidaksesuaian_izin: { ikon: "not-equal", token: "ketidaksesuaian", label: LABEL_FLAG.ketidaksesuaian_izin },
  selesai: { ikon: "check", token: "selesai", label: "Selesai" },
};

export function labelStatus(s: NadaStatus) {
  return nada[s].label;
}

export function StatusBadge({ status, className = "" }: { status: NadaStatus; className?: string }) {
  const n = nada[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full py-[5px] pr-3 pl-2 text-label-s whitespace-nowrap ${className}`}
      style={{
        background: `var(--color-status-${n.token}-bg)`,
        color: `var(--color-status-${n.token}-fg)`,
        // garis tipis dari warna status sendiri biar badge nggak nempel datar
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, var(--color-status-${n.token}-fg) 22%, transparent)`,
      }}
    >
      <Ikon nama={n.ikon} ukuran={16} />
      {n.label}
    </span>
  );
}

/** Pin peta 30 px. Dipakai juga sebagai isi divIcon Leaflet. */
export function StatusPin({
  status,
  aktif = false,
  className = "",
}: {
  status: NadaStatus;
  aktif?: boolean;
  className?: string;
}) {
  const n = nada[status];
  return (
    <span
      className={`inline-flex size-[30px] items-center justify-center rounded-full border-[2.5px] border-canvas text-canvas drop-shadow-[0_2px_3px_#00000059] transition-[scale] duration-base ease-out ${aktif ? "scale-[1.15]" : ""} ${className}`}
      style={{ background: `var(--color-status-${n.token}-fg)` }}
      role="img"
      aria-label={n.label}
    >
      <Ikon nama={n.ikon} ukuran={16} />
    </span>
  );
}
