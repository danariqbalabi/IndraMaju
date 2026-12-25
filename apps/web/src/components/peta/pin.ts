import type { StatusKepatuhan } from "@semaruang/engine/types";
import { LABEL_STATUS_KEPATUHAN } from "@semaruang/engine/types";

// HTML pin untuk L.divIcon. Sama dengan <StatusPin> (status.tsx) tapi berupa string,
// karena marker Leaflet butuh HTML mentah (react-dom/server tidak boleh di komponen klien).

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
  const nama = status === "selesai" ? "Selesai" : LABEL_STATUS_KEPATUHAN[status];
  return `<span class="pin-proyek${aktif ? " pin-aktif" : ""}" style="--pin:var(--color-status-${TOKEN[status]}-fg)" role="img" aria-label="${label}: ${nama}">
  <span class="pin-cincin"></span>
  <span class="pin-badan"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IKON[status]}</svg></span>
  <span class="pin-label">${label}</span>
</span>`;
}
