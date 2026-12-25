// Pelindung privasi file unggahan.
// Browser memburamkan wajah/pelat dan me-render ulang foto ke JPEG (canvas) sebelum unggah.
// Server hanya menerima JPEG, membuang metadata EXIF/XMP sebagai lapis kedua, dan foto
// baru tampil publik setelah disetujui Dinas (moderasi manual).

export const BATAS_UKURAN_FOTO = 3 * 1024 * 1024;
/** Vercel menolak body di atas 4,5 MB sebelum sampai ke server, jadi batas dokumen harus di bawahnya */
export const BATAS_UKURAN_DOKUMEN = 4 * 1024 * 1024;
const JENIS_FOTO = ["image/jpeg"];
const JENIS_DOKUMEN = ["application/pdf", "image/jpeg", "image/png"];

export function jenisFotoValid(tipe: string) {
  return JENIS_FOTO.includes(tipe);
}
export function jenisDokumenValid(tipe: string) {
  return JENIS_DOKUMEN.includes(tipe);
}

const AWALAN: Record<string, number[]> = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
};
/** Tipe dari browser bisa dipalsukan, jadi byte awal berkas dicocokkan juga */
export function isiSesuaiTipe(bytes: Uint8Array, tipe: string): boolean {
  return AWALAN[tipe]?.every((b, i) => bytes[i] === b) ?? false;
}

/** Buang segmen APP1 (EXIF/XMP, termasuk GPS) dan APP13 dari JPEG. File non-JPEG dikembalikan apa adanya. */
export function hapusExifJpeg(buf: Uint8Array): Uint8Array {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const keluar: Uint8Array[] = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1]!;
    if (marker === 0xda) {
      // Start of Scan: sisanya data gambar
      keluar.push(buf.subarray(i));
      i = buf.length;
      break;
    }
    const panjang = (buf[i + 2]! << 8) | buf[i + 3]!;
    const segmen = buf.subarray(i, i + 2 + panjang);
    if (marker !== 0xe1 && marker !== 0xed) keluar.push(segmen);
    i += 2 + panjang;
  }
  if (i < buf.length) keluar.push(buf.subarray(i));
  const total = keluar.reduce((a, b) => a + b.length, 0);
  const hasil = new Uint8Array(total);
  let o = 0;
  for (const b of keluar) {
    hasil.set(b, o);
    o += b.length;
  }
  return hasil;
}

/** Hash perangkat: SHA-256(salt || device_id). device_id acak dari localStorage, tidak pernah disimpan mentah. */
export async function hashPerangkat(deviceId: string, salt = ""): Promise<string> {
  const buf = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${deviceId}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
