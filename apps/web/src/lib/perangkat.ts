"use client";

// device_id untuk batas 3 laporan/hari: string acak 32 karakter, dibuat sekali, disimpan di localStorage.
// Server hanya menyimpan hash bergaram (lihat docs/API.md).

const KUNCI = "device_id";

export function idPerangkat(): string {
  try {
    const ada = localStorage.getItem(KUNCI);
    if (ada && ada.length >= 16 && ada.length <= 64) return ada;
  } catch {}
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    localStorage.setItem(KUNCI, id);
  } catch {}
  return id;
}

// Kode lacak yang pernah dikirim dari perangkat ini, biar gampang dibuka lagi.
const KUNCI_KODE = "kode_lacak_saya";

export function kodeSaya(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KUNCI_KODE) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function simpanKode(kode: string) {
  try {
    localStorage.setItem(KUNCI_KODE, JSON.stringify([kode, ...kodeSaya().filter((k) => k !== kode)].slice(0, 10)));
  } catch {}
}
