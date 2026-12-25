// Pra-cek PBG (M3): kelayakan awal, potensi penolakan, checklist, tahapan, estimasi retribusi.
// Retribusi mengikuti Perda Kota Semarang 10/2023 jo. 4/2025 Lampiran III angka 1 (terverifikasi). Checklist dan tahapan: PP 16/2021, PP 21/2021, PP 28/2025.
import type {
  CheckItem,
  DasarHukum,
  EngineData,
  FungsiBangunan,
  KelayakanAwal,
  ParameterRetribusi,
  PreCheckInput,
  PreCheckResult,
  SlopeResult,
} from "../types";
import { cekKepatuhan } from "./check";
import { bulat } from "./geo";
import { AMBANG_SKOR, DASAR, LERENG, RETRIBUSI_PBG, koefisienLantai } from "./rules";

const PBG: DasarHukum = DASAR.pbg;

const CHECKLIST_UMUM = [
  { dokumen: "Data pemohon/pemilik dan data bangunan gedung (termasuk bukti hak atas tanah)", dasar_hukum: PBG },
  { dokumen: "Konfirmasi KKPR (Kesesuaian Kegiatan Pemanfaatan Ruang)", dasar_hukum: DASAR.kkpr },
  { dokumen: "Gambar situasi / rencana tapak (site plan)", dasar_hukum: PBG },
  { dokumen: "Dokumen rencana arsitektur", dasar_hukum: PBG },
  { dokumen: "Dokumen rencana struktur", dasar_hukum: PBG },
  { dokumen: "Dokumen rencana utilitas (mekanikal, elektrikal, plambing)", dasar_hukum: PBG },
];

const CHECKLIST_FUNGSI: Record<FungsiBangunan, typeof CHECKLIST_UMUM> = {
  hunian: [],
  usaha: [
    { dokumen: "Nomor Induk Berusaha (NIB)", dasar_hukum: DASAR.nib },
    { dokumen: "Persetujuan lingkungan sesuai dampak (SPPL / UKL-UPL / Amdal)", dasar_hukum: DASAR.lingkungan },
  ],
  campuran: [
    { dokumen: "Nomor Induk Berusaha (NIB) untuk bagian usaha", dasar_hukum: DASAR.nib },
    { dokumen: "Persetujuan lingkungan sesuai dampak (SPPL / UKL-UPL / Amdal)", dasar_hukum: DASAR.lingkungan },
  ],
};

/** Rumah tinggal tunggal kecil diperiksa TPT (PP 16/2021 Pasal 254 ayat 3, Pasal 257 ayat 1). */
function rumahKecil(input: PreCheckInput): boolean {
  if (input.fungsi !== "hunian") return false;
  const total = input.luas_lantai_dasar_m2 * input.jumlah_lantai;
  return (input.jumlah_lantai === 1 && total <= 72) || (input.jumlah_lantai === 2 && total <= 90);
}

function tahapan(input: PreCheckInput): PreCheckResult["tahapan"] {
  return [
    { nama: "Pendaftaran dan unggah dokumen di SIMBG", estimasi_hari_kerja: null, dasar_hukum: PBG },
    {
      nama: rumahKecil(input) ? "Konsultasi perencanaan dengan TPT (maksimal)" : "Konsultasi perencanaan dengan TPA (maksimal)",
      estimasi_hari_kerja: rumahKecil(input) ? 5 : 28,
      dasar_hukum: DASAR.konsultasi_pbg,
    },
    { nama: "Pernyataan pemenuhan standar teknis dan penetapan retribusi", estimasi_hari_kerja: null, dasar_hukum: PBG },
    { nama: "Pembayaran retribusi", estimasi_hari_kerja: null, dasar_hukum: DASAR.retribusi },
    { nama: "Penerbitan PBG", estimasi_hari_kerja: null, dasar_hukum: PBG },
  ];
}

/** Retribusi PBG per Perda Kota Semarang 10/2023 jo. 4/2025 Lampiran III angka 1 (angka di RETRIBUSI_PBG, rules.ts). */
export function estimasiRetribusi(input: PreCheckInput): PreCheckResult["retribusi"] {
  const R = RETRIBUSI_PBG;
  const llt = input.luas_lantai_dasar_m2 * input.jumlah_lantai;
  const kompleksitas = input.kompleksitas ?? "sederhana";
  const permanen = input.permanen ?? true;
  const kl = koefisienLantai(input.jumlah_lantai);
  const ikom = R.indeks_kompleksitas[kompleksitas];
  const iperm = permanen ? R.indeks_permanensi.permanen : R.indeks_permanensi.non_permanen;
  const sigma = R.bobot.kompleksitas * ikom + R.bobot.permanensi * iperm + R.bobot.ketinggian * kl;
  const f = R.indeks_fungsi;
  const iFungsi =
    input.fungsi === "usaha"
      ? f.usaha
      : input.fungsi === "hunian"
        ? llt < f.hunian.batas_m2
          ? f.hunian.kecil
          : f.hunian.besar
        : llt < f.campuran.batas_m2
          ? f.campuran.kecil
          : f.campuran.besar;
  const it = iFungsi * sigma * R.fm_swasta;
  const total = llt * (R.indeks_lokalitas * R.shst_rp_m2) * it * R.indeks_bg_terbangun_baru;
  const param = (nama: string, nilai: number): ParameterRetribusi => ({ nama, nilai: Math.round(nilai * 1e6) / 1e6, sumber: DASAR.retribusi, nilai_contoh: false });
  return {
    total_rp: Math.round(total),
    rumus: "Retribusi = LLt × (Ilo × SHST) × It × Ibg, dengan It = If × Σ(bp × Ip) × Fm",
    parameter: [
      param("LLt, luas total lantai (m²)", llt),
      param("Ilo, indeks lokalitas", R.indeks_lokalitas),
      param("SHST, standar harga satuan tertinggi (Rp/m²)", R.shst_rp_m2),
      param(`If, indeks fungsi (${input.fungsi})`, iFungsi),
      param(`Σ(bp × Ip): kompleksitas ${kompleksitas}, ${permanen ? "permanen" : "non-permanen"}, ${input.jumlah_lantai} lantai (KL ${kl})`, sigma),
      param("Fm, faktor kepemilikan (perorangan/badan usaha)", R.fm_swasta),
      param("Ibg, indeks bangunan gedung terbangun (baru)", R.indeks_bg_terbangun_baru),
    ],
  };
}

function potensiPenolakan(items: CheckItem[], input: PreCheckInput): PreCheckResult["potensi_penolakan"] {
  const out: PreCheckResult["potensi_penolakan"] = [];
  for (const it of items) {
    if (!it.dihitung) continue;
    if (it.jenis === "zona" && it.aturan_keras) {
      out.push({
        masalah: `Lokasi berada di zona lindung (${it.nilai}).`,
        cara_perbaikan: "Pilih lokasi di luar zona lindung; konfirmasi KKPR akan menunjukkan pemanfaatan ruang yang diizinkan.",
        dasar_hukum: it.dasar_hukum,
      });
    }
    if (it.jenis === "sempadan" && typeof it.nilai === "number" && it.batas !== null) {
      if (it.aturan_keras) {
        out.push({
          masalah: `Jarak efektif ke sungai ${it.nilai} m, kurang dari sempadan ${it.batas} m.`,
          cara_perbaikan: `Geser tapak bangunan minimal ${bulat(it.batas - it.nilai)} m menjauhi sungai.`,
          dasar_hukum: it.dasar_hukum,
        });
      } else if (it.komponen > 0) {
        out.push({
          masalah: `Lokasi di pita peringatan sempadan (jarak efektif ${it.nilai} m).`,
          cara_perbaikan: "Siapkan pengukuran batas sempadan di lapangan dan pertimbangkan sumur resapan.",
          dasar_hukum: it.dasar_hukum,
        });
      }
    }
    if (it.jenis === "lereng" && typeof it.nilai === "number") {
      if (it.aturan_keras) {
        out.push({
          masalah: `Kemiringan lereng ${it.nilai}% (≥ ${LERENG.lindung}%).`,
          cara_perbaikan: "Lereng ini termasuk kriteria kawasan lindung; pilih lokasi yang lebih landai.",
          dasar_hukum: it.dasar_hukum,
        });
      } else if (it.nilai >= 25) {
        out.push({
          masalah: `Kemiringan lereng ${it.nilai}% cukup curam.`,
          cara_perbaikan: "Siapkan kajian geoteknik dan rencana penahan tanah.",
          dasar_hukum: it.dasar_hukum,
        });
      }
    }
    if (it.jenis === "kdb" && it.aturan_keras && it.batas !== null) {
      const maks = bulat((it.batas / 100) * input.luas_lahan_m2);
      out.push({
        masalah: `KDB rencana ${it.nilai}% melebihi batas zona ${it.batas}%.`,
        cara_perbaikan: `Kurangi luas lantai dasar menjadi paling besar ${maks} m² (tambah lantai bila perlu ruang).`,
        dasar_hukum: it.dasar_hukum,
      });
    }
  }
  return out;
}

export function praCekPBG(input: PreCheckInput, data: EngineData, lereng: SlopeResult | null): PreCheckResult {
  if (input.luas_lahan_m2 <= 0) throw new Error("luas lahan harus > 0");
  const kdb_rencana = (input.luas_lantai_dasar_m2 / input.luas_lahan_m2) * 100;
  const pemeriksaan = cekKepatuhan({ titik: input.titik, kdb_persen: kdb_rencana, pbg: null }, data, lereng);
  const adaKeras = pemeriksaan.pemeriksaan.some((p) => p.aturan_keras);
  const kelayakan_awal: KelayakanAwal = adaKeras ? "berisiko_ditolak" : pemeriksaan.skor.total >= AMBANG_SKOR ? "perlu_kajian" : "layak";

  const checklist: PreCheckResult["checklist"] = [...CHECKLIST_UMUM, ...CHECKLIST_FUNGSI[input.fungsi]];
  const sempadan = pemeriksaan.pemeriksaan.find((p) => p.jenis === "sempadan");
  if (sempadan?.dihitung && sempadan.komponen > 0) {
    checklist.push({
      dokumen: "Rekomendasi teknis terkait sempadan sungai",
      keterangan: "Lokasi dekat sungai; instansi pengelola sungai dapat meminta rekomendasi.",
      dasar_hukum: DASAR.sempadan,
    });
  }

  return {
    kelayakan_awal,
    pemeriksaan,
    kdb_rencana: bulat(kdb_rencana),
    potensi_penolakan: potensiPenolakan(pemeriksaan.pemeriksaan, input),
    checklist,
    tahapan: tahapan(input),
    retribusi: estimasiRetribusi(input),
  };
}
