// Pra-cek izin (F7): dimulai dari status sawah, lalu kelayakan awal, potensi penolakan, checklist, dan tahapan.
// Retribusi tanpa angka: tarif Indramayu belum terbaca (PRD 6.5), jadi hanya teks dan tautan.
// Checklist dan tahapan memakai aturan nasional: PP 16/2021, PP 21/2021, PP 28/2025.
import type {
  CheckItem,
  DasarHukum,
  EngineData,
  FungsiBangunan,
  KelayakanAwal,
  PeringatanLokasi,
  PreCheckInput,
  PreCheckResult,
} from "../types";
import { cariZona, cekKepatuhan } from "./check";
import { bulat } from "./geo";
import { AMBANG_SKOR, DASAR, PANTAI } from "./rules";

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

/** Retribusi: hanya teks dan tautan, tanpa angka (PRD F7). */
export function infoRetribusi(): PreCheckResult["retribusi"] {
  return { teks: "Tarif resmi mengikuti Perda Kabupaten Indramayu", dasar_hukum: DASAR.retribusi };
}

/**
 * Langkah 1 pra-cek: bila titik di sawah lindung, peringatan dan pasalnya harus tampil
 * sebelum pengguna mengisi apa pun. Murni dari titik, tanpa input rencana.
 */
export function peringatanLokasi(titik: PreCheckInput["titik"], data: EngineData): PeringatanLokasi {
  const zona = cariZona({ titik }, data);
  if (zona?.kategori === "sawah_lindung") {
    return {
      sawah_lindung: true,
      terpetakan: true,
      pesan:
        "Lokasi ini berada di sawah lindung. Alih fungsi hanya boleh untuk kepentingan umum atau proyek strategis nasional, dengan syarat ketat dan lahan pengganti. Izin yang mengakibatkan alih fungsi di luar itu batal demi hukum. Cek dulu sebelum mengurus dokumen apa pun.",
      dasar_hukum: DASAR.sawah_lindung,
    };
  }
  if (!zona) {
    return {
      sawah_lindung: false,
      terpetakan: false,
      pesan:
        "Status sawah lindung di lokasi ini belum terpetakan. Ini bukan berarti aman: tanyakan ke Dinas Pertanian Kabupaten Indramayu atau DPUPR sebelum mengurus dokumen.",
      dasar_hukum: DASAR.sawah_lindung,
    };
  }
  return { sawah_lindung: false, terpetakan: true, pesan: "Lokasi ini tidak berada di sawah lindung pada dataset simulasi.", dasar_hukum: null };
}

function potensiPenolakan(items: CheckItem[], input: PreCheckInput): PreCheckResult["potensi_penolakan"] {
  const out: PreCheckResult["potensi_penolakan"] = [];
  for (const it of items) {
    if (!it.dihitung) continue;
    if (it.jenis === "zona" && (it.aturan_keras || it.dasar_hukum === DASAR.perlindungan_setempat)) {
      const sawah = it.dasar_hukum === DASAR.sawah_lindung;
      out.push({
        masalah: sawah ? `Lokasi berada di sawah lindung (${it.nilai}).` : `Lokasi berada di zona perlindungan setempat (${it.nilai}).`,
        cara_perbaikan: sawah
          ? "Pilih lokasi di luar sawah lindung. Izin yang mengakibatkan alih fungsi sawah lindung batal demi hukum, kecuali untuk kepentingan umum."
          : "Hunian hanya diizinkan dengan syarat bukti kepemilikan tanah, gudang tidak diizinkan, dan KDB paling tinggi 10%. Tanyakan ke DPUPR lewat konfirmasi KKPR, atau pilih lokasi lain.",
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
    if (it.jenis === "pantai" && typeof it.nilai === "number") {
      if (it.aturan_keras) {
        out.push({
          masalah: `Jarak ke garis pantai ${it.nilai} m, kurang dari sempadan ${PANTAI.sempadan_m} m (indikasi kasar).`,
          cara_perbaikan: `Geser tapak minimal ${bulat(PANTAI.sempadan_m - it.nilai)} m menjauhi pantai, lalu minta pengukuran titik pasang tertinggi di lapangan.`,
          dasar_hukum: it.dasar_hukum,
        });
      } else if (it.komponen > 0) {
        out.push({
          masalah: `Lokasi di pita peringatan sempadan pantai (jarak ${it.nilai} m).`,
          cara_perbaikan: "Minta pengukuran titik pasang tertinggi di lapangan sebelum merancang bangunan.",
          dasar_hukum: it.dasar_hukum,
        });
      }
    }
    if (it.jenis === "kdb" && it.komponen > 0 && it.batas !== null) {
      const maks = bulat((it.batas / 100) * input.luas_lahan_m2);
      out.push({
        masalah: it.aturan_keras
          ? `KDB rencana ${it.nilai}% melebihi batas zona ${it.batas}%.`
          : `KDB rencana ${it.nilai}% melebihi batas RTRW ${it.batas}% (indikasi kasar, zona belum terpetakan).`,
        cara_perbaikan: `Kurangi luas lantai dasar menjadi paling besar ${maks} m² (tambah lantai bila perlu ruang).`,
        dasar_hukum: it.dasar_hukum,
      });
    }
  }
  return out;
}

export function praCekPBG(input: PreCheckInput, data: EngineData): PreCheckResult {
  if (input.luas_lahan_m2 <= 0) throw new Error("luas lahan harus > 0");
  const kdb_rencana = (input.luas_lantai_dasar_m2 / input.luas_lahan_m2) * 100;
  const pemeriksaan = cekKepatuhan({ titik: input.titik, kdb_persen: kdb_rencana, pbg: null }, data);
  const adaKeras = pemeriksaan.pemeriksaan.some((p) => p.aturan_keras);
  const peringatan_lokasi = peringatanLokasi(input.titik, data);
  // Zona yang belum terpetakan tidak boleh disebut layak: status sawah lindungnya tidak diketahui
  const zonaBersyarat = pemeriksaan.pemeriksaan.some((p) => p.dasar_hukum === DASAR.perlindungan_setempat);
  const perluKajian = pemeriksaan.skor.total >= AMBANG_SKOR || zonaBersyarat || !peringatan_lokasi.terpetakan;
  const kelayakan_awal: KelayakanAwal = adaKeras ? "berisiko_ditolak" : perluKajian ? "perlu_kajian" : "layak";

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
    peringatan_lokasi,
    pemeriksaan,
    kdb_rencana: bulat(kdb_rencana),
    potensi_penolakan: potensiPenolakan(pemeriksaan.pemeriksaan, input),
    checklist,
    tahapan: tahapan(input),
    retribusi: infoRetribusi(),
  };
}
