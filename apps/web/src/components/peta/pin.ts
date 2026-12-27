import type { StatusKepatuhan } from "@indramaju/engine/types";
import { NAMA_KEPATUHAN } from "@/lib/bahasa";

// HTML pin untuk L.divIcon. Sama dengan <StatusPin> (status.tsx) tapi berupa string,
// karena marker Leaflet butuh HTML mentah (react-dom/server tidak boleh di komponen klien).

/** Mangga yang ujungnya meruncing ke titik lokasi, kanvas 30 x 40 */
export const JALUR_PIN = "M15 7C23 7 28.500 12.600 28.500 20 28.500 28.200 20.500 34.500 15 40 9.500 34.500 1.500 28.200 1.500 20 1.500 12.600 7 7 15 7Z";
export const JALUR_PIN_DAUN = "M15 7C15.800 2.200 20.800-.200 27.500.600 26.200 5.600 21.500 8.200 15 7Z";

const IKON: Record<StatusKepatuhan | "selesai", string> = {
  patuh:
    '<path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/><path d="M8.5 12 11 14.5l4.5-5"/>',
  perlu_verifikasi: '<path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/><path d="M12 7v5l3 2"/>',
  indikasi_pelanggaran:
    '<path d="M10.3 3.9 2.4 17.5a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  indikasi_maladministrasi:
    '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/><path d="M12 11v3.5"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>',
  selesai: '<path d="M20 6 9 17l-5-5"/>',
};

const TOKEN: Record<StatusKepatuhan | "selesai", string> = {
  patuh: "patuh",
  perlu_verifikasi: "verifikasi",
  indikasi_pelanggaran: "pelanggaran",
  indikasi_maladministrasi: "maladmin",
  selesai: "selesai",
};

export function htmlPin(status: StatusKepatuhan | "selesai", label: string, aktif: boolean) {
  const nama = status === "selesai" ? "Selesai" : NAMA_KEPATUHAN[status];
  return `<span class="pin-proyek${aktif ? " pin-aktif" : ""}" style="--pin:var(--color-status-${TOKEN[status]}-fg)" role="img" aria-label="${label}: ${nama}">
  <span class="pin-badan"><svg class="pin-bentuk" viewBox="-2 -2 34 44"><path d="${JALUR_PIN}" fill="var(--pin)" stroke="var(--color-bg-canvas)" stroke-width="2"/><path d="${JALUR_PIN_DAUN}" fill="var(--daun)"/></svg><svg class="pin-tanda" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IKON[status]}</svg></span>
  <span class="pin-label">${label}</span>
</span>`;
}
