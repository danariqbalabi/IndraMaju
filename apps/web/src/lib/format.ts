// Format angka & tanggal gaya Indonesia (koma desimal, titik ribuan).

const angkaCache = new Map<number, Intl.NumberFormat>();

export function angka(n: number | null | undefined, desimal = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "–";
  let f = angkaCache.get(desimal);
  if (!f) {
    f = new Intl.NumberFormat("id-ID", { maximumFractionDigits: desimal, minimumFractionDigits: 0 });
    angkaCache.set(desimal, f);
  }
  return f.format(n);
}

export function rupiah(n: number): string {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

const fTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const fWaktu = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export const tanggal = (iso: string) => fTanggal.format(new Date(iso));
export const waktu = (iso: string) => `${fWaktu.format(new Date(iso))} WIB`;

/** "3 hari 4 jam" dari selisih milidetik; negatif = lewat */
export function durasi(ms: number): string {
  const lewat = ms < 0;
  const m = Math.abs(ms);
  const hari = Math.floor(m / 86_400_000);
  const jam = Math.floor((m % 86_400_000) / 3_600_000);
  const menit = Math.floor((m % 3_600_000) / 60_000);
  const teks = hari > 0 ? `${hari} hari ${jam} jam` : jam > 0 ? `${jam} jam ${menit} menit` : `${menit} menit`;
  return lewat ? `lewat ${teks}` : teks;
}

export const pendekHash = (h: string, n = 8) => `${h.slice(0, n)}…${h.slice(-4)}`;

export const koordinat = ([lng, lat]: [number, number]) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
