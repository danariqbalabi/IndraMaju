// Simulator sawah hilang (F3). Murni hitung, tanpa AI.
// Rumus dan angka: PRD IndraMaju bagian 6.4. Semua angka per hektare baku sudah memuat
// panen lebih dari sekali setahun, jadi tidak dikali indeks panen lagi.
import type { DasarHukum, LangkahSawah, SawahHilang } from "../types";
import { bulat } from "./geo";

export const SAWAH = {
  /** Produksi padi Kabupaten Indramayu 2025 (ton GKG), BPS lewat Jabar Ekspres 27 Okt 2026 */
  produksi_gkg_ton: 1_583_262,
  /** Luas baku sawah Indramayu (ha), Bisnis.com 6 Mei 2026 */
  luas_baku_ha: 124_517,
  /** Produksi beras nasional 2025 (juta ton), ringkasan data BPS */
  beras_nasional_juta_ton: 34.69,
  /** Produksi padi nasional 2025 (juta ton GKG), BPS 2 Feb 2026 */
  padi_nasional_juta_ton: 60.21,
  /** Konsumsi beras per orang per tahun (kg), Kementan, Buletin Konsumsi Pangan 2025 (data 2024) */
  konsumsi_kg_per_orang: 92.4,
  /** Penetapan LP2B Pemkab (ha), Media Indonesia 19 Agu 2026 */
  lp2b_ha: 92_888,
  /** Prediksi sawah hilang 2020-2030 (ha), model BRIN, BIG, dan UI. Prediksi, bukan kejadian tercatat. */
  prediksi_hilang_ha: 1_602.73,
  /** Rentang yang boleh dipilih pengguna (ha) */
  min_ha: 0.1,
  maks_ha: 50,
  label: "Perkiraan dari rata-rata kabupaten 2025",
} as const;

// "cek": sebagian berita dibaca lewat ringkasan pencarian, tautannya belum dibuka ulang (docs/SUMBER-ATURAN.md).
const SUMBER_PRODUKSI: DasarHukum = {
  rujukan: "BPS lewat Jabar Ekspres, 27 Okt 2026: produksi padi Indramayu 2025 sebesar 1.583.262 ton GKG; Bisnis.com, 6 Mei 2026: luas baku sawah 124.517 ha",
  status_verifikasi: "cek",
};
const SUMBER_RASIO: DasarHukum = {
  rujukan: "BPS 2 Feb 2026 (produksi padi nasional 2025, 60,21 juta ton) dan ringkasan data BPS (produksi beras nasional 2025, 34,69 juta ton)",
  status_verifikasi: "cek",
};
const SUMBER_KONSUMSI: DasarHukum = {
  rujukan: "Kementerian Pertanian, Buletin Konsumsi Pangan 2025: konsumsi beras 92,4 kg per kapita per tahun (data 2024)",
  status_verifikasi: "cek",
};

/** Gabah per hektare per tahun (ton GKG) = produksi kabupaten / luas baku */
export const gabahPerHa = () => SAWAH.produksi_gkg_ton / SAWAH.luas_baku_ha;
/** Rasio beras terhadap gabah, nasional */
export const rasioBeras = () => SAWAH.beras_nasional_juta_ton / SAWAH.padi_nasional_juta_ton;
/** Beras per hektare per tahun (ton) */
export const berasPerHa = () => gabahPerHa() * rasioBeras();
/** Jumlah orang yang berasnya setara hasil satu hektare setahun (tidak dibulatkan) */
export const orangPerHa = () => (berasPerHa() * 1000) / SAWAH.konsumsi_kg_per_orang;

/** Batasi luas ke rentang simulator; NaN dianggap batas bawah */
export function batasiLuas(luas_ha: number): number {
  if (!Number.isFinite(luas_ha)) return SAWAH.min_ha;
  return Math.min(SAWAH.maks_ha, Math.max(SAWAH.min_ha, luas_ha));
}

/** Hitung dampak bila luas_ha sawah dibangun. Pembulatan hanya di keluaran, bukan di antara langkah. */
export function hitungSawahHilang(luas_ha: number): SawahHilang {
  const luas = batasiLuas(luas_ha);
  const gabah = gabahPerHa() * luas;
  const beras = berasPerHa() * luas;
  const orang = (beras * 1000) / SAWAH.konsumsi_kg_per_orang;
  return {
    luas_ha: bulat(luas, 2),
    gabah_ton: bulat(gabah, 1),
    beras_ton: bulat(beras, 1),
    orang: Math.round(orang),
    label: SAWAH.label,
  };
}

/** Skenario prediksi BRIN, BIG, dan UI: setara beras setahun untuk berapa orang */
export function skenarioPrediksi() {
  const h = hitungSawahHilangTanpaBatas(SAWAH.prediksi_hilang_ha);
  return { luas_ha: SAWAH.prediksi_hilang_ha, orang: h.orang, beras_ton: h.beras_ton, label: "Prediksi model 2020-2030, bukan kejadian tercatat" };
}

function hitungSawahHilangTanpaBatas(luas_ha: number) {
  const beras = berasPerHa() * luas_ha;
  return { beras_ton: Math.round(beras), orang: Math.round((beras * 1000) / SAWAH.konsumsi_kg_per_orang) };
}

/** Tiga langkah untuk tombol "Dari mana angkanya?" */
export function langkahHitungSawah(): LangkahSawah[] {
  return [
    {
      nama: "Gabah per hektare per tahun",
      rumus: "produksi kabupaten 2025 / luas baku sawah",
      hitung: `${SAWAH.produksi_gkg_ton.toLocaleString("id-ID")} / ${SAWAH.luas_baku_ha.toLocaleString("id-ID")}`,
      nilai: bulat(gabahPerHa(), 2),
      satuan: "ton GKG",
      sumber: SUMBER_PRODUKSI,
    },
    {
      nama: "Rasio beras terhadap gabah",
      rumus: "produksi beras nasional / produksi padi nasional, 2025",
      hitung: `${SAWAH.beras_nasional_juta_ton} / ${SAWAH.padi_nasional_juta_ton}`,
      nilai: bulat(rasioBeras(), 3),
      satuan: "",
      sumber: SUMBER_RASIO,
    },
    {
      nama: "Setara berapa orang",
      rumus: "beras per hektare / konsumsi per orang",
      hitung: `${Math.round(berasPerHa() * 1000).toLocaleString("id-ID")} kg / ${SAWAH.konsumsi_kg_per_orang} kg`,
      nilai: Math.round(orangPerHa()),
      satuan: "orang",
      sumber: SUMBER_KONSUMSI,
    },
  ];
}

/**
 * Jumlah petak yang berubah jadi atap untuk bagian 0-1, dari total petak.
 * Dipakai adegan beranda dan simulator supaya hitungan di layar sama.
 */
export function petakAtap(bagianAtap: number, totalPetak: number): number {
  const b = Math.min(1, Math.max(0, Number.isFinite(bagianAtap) ? bagianAtap : 0));
  return Math.round(b * Math.max(0, Math.floor(totalPetak)));
}

/** Jumlah ikon orang di simulator: kelompok sepuluh, paling banyak 40 */
export function ikonOrang(orang: number): number {
  if (orang <= 0) return 0;
  return Math.min(40, Math.max(1, Math.round(orang / 10)));
}
