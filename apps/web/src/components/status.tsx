import type { PermitFlag, StatusKepatuhan } from "@indramaju/engine/types";
import { NAMA_KEPATUHAN, NAMA_TANDA, istilahResmi } from "@/lib/bahasa";
import { Ikon, type NamaIkon } from "./ikon";
import { JALUR_PIN, JALUR_PIN_DAUN } from "./peta/pin";

// Status audit. Warna nggak pernah dipakai sendirian: selalu ikon + label.
// Bahasanya selalu dugaan (lib/bahasa.ts); istilah resminya muncul di tooltip.

export type NadaStatus = StatusKepatuhan | PermitFlag | "selesai";

const nada: Record<NadaStatus, { ikon: NamaIkon; token: string; label: string }> = {
  patuh: { ikon: "check-circle", token: "patuh", label: NAMA_KEPATUHAN.patuh },
  perlu_verifikasi: { ikon: "clock", token: "verifikasi", label: NAMA_KEPATUHAN.perlu_verifikasi },
  indikasi_pelanggaran: { ikon: "alert", token: "pelanggaran", label: NAMA_KEPATUHAN.indikasi_pelanggaran },
  indikasi_maladministrasi: {
    ikon: "file-alert",
    token: "maladmin",
    label: NAMA_KEPATUHAN.indikasi_maladministrasi,
  },
  maladministrasi: { ikon: "file-alert", token: "maladmin", label: NAMA_TANDA.maladministrasi },
  ketidaksesuaian_izin: { ikon: "not-equal", token: "ketidaksesuaian", label: NAMA_TANDA.ketidaksesuaian_izin },
  selesai: { ikon: "check", token: "selesai", label: "Selesai" },
};

export function labelStatus(s: NadaStatus) {
  return nada[s].label;
}

export function StatusBadge({ status, className = "" }: { status: NadaStatus; className?: string }) {
  const n = nada[status];
  return (
    <span
      title={istilahResmi(status)}
      className={`inline-flex items-center gap-1.5 rounded-full py-[5px] pr-3 pl-2 text-label-s whitespace-nowrap ${className}`}
      style={{
        background: `var(--color-status-${n.token}-bg)`,
        color: `var(--color-status-${n.token}-fg)`,
        // garis tipis dari warna status sendiri biar badge nggak nempel datar
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, var(--color-status-${n.token}-fg) 45%, transparent)`,
      }}
    >
      <Ikon nama={n.ikon} ukuran={16} />
      {n.label}
    </span>
  );
}

/** Pin mangga; bentuknya sama dengan pin di peta (peta/pin.ts). */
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
      className={`relative inline-flex h-10 w-[30px] shrink-0 justify-center pt-[13px] text-canvas transition-[scale] duration-base ease-out ${aktif ? "scale-[1.15]" : ""} ${className}`}
      role="img"
      aria-label={n.label}
    >
      <svg aria-hidden viewBox="0 0 30 40" className="absolute inset-0">
        <path d={JALUR_PIN} fill={`var(--color-status-${n.token}-fg)`} />
        <path d={JALUR_PIN_DAUN} fill="var(--daun)" />
      </svg>
      <Ikon nama={n.ikon} ukuran={15} strokeWidth={2.2} className="relative" />
    </span>
  );
}
