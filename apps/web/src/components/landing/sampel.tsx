import Link from "next/link";
import { StatusBadge, StatusPin, labelStatus, type NadaStatus } from "../status";

// Lima kasus sampel fiktif (PRD, tabel seed). Detail lengkap muncul saat hover/fokus.
export const SAMPEL: { kode: string; nama: string; pendek: string; kecamatan: string; status: NadaStatus }[] = [
  { kode: "A", pendek: "Klaster di sawah", nama: "Klaster rumah di atas sawah lindung", kecamatan: "Juntinyuat", status: "indikasi_pelanggaran" },
  { kode: "B", pendek: "Gudang berizin", nama: "Gudang berizin di sawah lindung", kecamatan: "Juntinyuat", status: "indikasi_maladministrasi" },
  { kode: "C", pendek: "Ruko perkotaan", nama: "Ruko di perkotaan", kecamatan: "Indramayu", status: "perlu_verifikasi" },
  { kode: "D", pendek: "Rumah tinggal", nama: "Rumah tinggal berizin", kecamatan: "Sindang", status: "patuh" },
  { kode: "E", pendek: "Rumah pesisir", nama: "Rumah di bantaran dan pesisir", kecamatan: "Kandanghaur", status: "selesai" },
];

/** Kasus contoh selain A (A sudah jadi tombol utama di hero), lengkap dengan nama pendeknya */
export function KasusSampel() {
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-label-s text-white/40">atau buka kasus contoh lain</span>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {SAMPEL.slice(1).map((s) => (
          <li key={s.kode} className="group relative">
            <Link
              href={`/peta?proyek=${s.kode.toLowerCase()}`}
              aria-label={`Proyek ${s.kode}, ${s.nama}, ${s.kecamatan}: ${labelStatus(s.status)}`}
              className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] py-1 pr-3 pl-1 text-label-s text-white/60 transition-[border-color,color,background-color,translate] duration-fast ease-out hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
            >
              <StatusPin status={s.status} className="scale-[0.8]" />
              <span className="text-white/90">{s.kode}</span>
              {s.pendek}
            </Link>
            <div
              role="tooltip"
              className="kaca-pekat pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-20 flex w-64 -translate-x-1/2 translate-y-1 flex-col gap-2 rounded-[14px] p-4 text-left opacity-0 transition-[opacity,translate] duration-fast ease-out group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
            >
              <span className="text-label-m text-ink">{s.nama}</span>
              <span className="text-body-s text-ink-3">{s.kecamatan}</span>
              <StatusBadge status={s.status} className="self-start" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
