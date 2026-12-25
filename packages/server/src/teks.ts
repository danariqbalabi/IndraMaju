// Saringan teks bebas. Catatan Dinas masuk ke log audit yang tidak bisa disunting tanpa merusak rantai hash,
// jadi data pribadi, tautan, dan kata kasar harus dicegah sebelum tersimpan.
import { pastikan } from "./core";

const DATA_PRIBADI = [
  /https?:\/\/|www\./i, // tautan
  /[\w.+-]+@[\w-]+\.\w{2,}/, // email
  /(?<!\d)(?:\+?62|0)[\s.-]?8\d(?:[\s.-]?\d){7,}/, // nomor HP
  /(?<!\d)\d{16}(?!\d)/, // NIK atau nomor KK
];
const KATA_KASAR = /\b(?:kontol|memek|ngentot|ngentod|bangsat|bajingan|goblok|tolol|jancok|jancuk|anjing)\b/i;

/** Lempar 400 bila teks memuat karakter rusak, data pribadi, atau kata kasar */
export function pastikanTeksAman(teks: string, nama: string): void {
  pastikan(!teks.includes("\u0000"), `${nama} memuat karakter yang tidak didukung.`);
  pastikan(!DATA_PRIBADI.some((r) => r.test(teks)), `${nama} tampil publik: hapus tautan, email, nomor telepon, atau NIK.`);
  pastikan(!KATA_KASAR.test(teks), `${nama} tampil publik: gunakan bahasa yang sopan.`);
}
