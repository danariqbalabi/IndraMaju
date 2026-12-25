// Mesin cek kepatuhan (M2) + deteksi izin janggal (M4).
// Semua status ditentukan aturan deterministik di bawah, tidak pernah oleh AI.
import type {
  CheckInput,
  CheckItem,
  CheckResult,
  EngineData,
  PermitFlag,
  RiskScore,
  StatusKepatuhan,
  ZoningRule,
} from "../types";
import { bulat, clamp01, jarakKeGaris, luasM2, titikDalamPoligon } from "./geo";
import { AMBANG_SKOR, BBOX_INDRAMAYU, BOBOT, DASAR, FAKTOR_PITA_SEMPADAN, GS, KDB_LUAR_ZONA, PANTAI, SKOR_ZONA, TOLERANSI_KDB, ZONA_ATURAN_KERAS, ZONA_PERLU_VERIFIKASI } from "./rules";

// --- Sempadan --------------------------------------------------------------

/** Garis sempadan minimum (m) menurut kondisi ruas, Permen PUPR 28/2015 kawasan perkotaan */
export function hitungGS(ruas: { bertanggul: boolean; kedalaman_m: number }): number {
  if (ruas.bertanggul) return GS.bertanggul;
  if (ruas.kedalaman_m <= 3) return GS.dangkal;
  if (ruas.kedalaman_m <= 20) return GS.sedang;
  return GS.dalam;
}

/** Komponen s: 1 bila d_eff < GS, turun linear sampai 0 di 1,5·GS */
export function komponenSempadan(d_eff: number, gs: number): number {
  if (d_eff < gs) return 1;
  const batasPita = FAKTOR_PITA_SEMPADAN * gs;
  if (d_eff >= batasPita) return 0;
  return clamp01((batasPita - d_eff) / (batasPita - gs));
}

export function cekSempadan(input: CheckInput, data: EngineData): CheckItem {
  // Lebar dan sempadan tiap ruas berbeda, jadi yang dipakai ruas paling menentukan, bukan garis tengah terdekat:
  // komponen s terbesar, lalu sisa jarak ke sempadan (d_eff - GS) terkecil.
  type Ruas = EngineData["sungai"]["features"][number]["properties"];
  let penentu: { d_garis: number; d_eff: number; gs: number; s: number; ruas: Ruas } | null = null;
  for (const f of data.sungai.features) {
    const ruas = f.properties;
    const d_garis = jarakKeGaris(input.titik, f.geometry);
    const d_eff = d_garis - ruas.offset_m;
    const gs = ruas.gs_m ?? hitungGS(ruas);
    const s = komponenSempadan(d_eff, gs);
    if (!penentu || s > penentu.s || (s === penentu.s && d_eff - gs < penentu.d_eff - penentu.gs)) penentu = { d_garis, d_eff, gs, s, ruas };
  }
  if (!penentu) {
    return {
      jenis: "sempadan",
      nilai: null,
      batas: null,
      satuan: "m",
      komponen: 0,
      aturan_keras: false,
      penjelasan: "Tidak ada data ruas sungai.",
      dasar_hukum: DASAR.sempadan,
      indikasi_kasar: false,
      dihitung: false,
    };
  }
  const { ruas, d_garis, d_eff, gs, s } = penentu;
  const asalOffset = ruas.offset_sumber === "osm" ? " (diukur dari poligon air OpenStreetMap)" : ruas.offset_sumber === "asumsi" ? " (asumsi)" : "";
  const kondisi = ruas.bertanggul
    ? "bertanggul (diukur dari tepi luar kaki tanggul)"
    : `tidak bertanggul, kedalaman ${ruas.kedalaman_m} m (diukur dari tepi palung)`;
  return {
    jenis: "sempadan",
    nilai: bulat(d_eff),
    batas: gs,
    satuan: "m",
    komponen: bulat(s, 3),
    aturan_keras: d_eff < gs,
    penjelasan:
      `Ruas penentu ${ruas.nama_sungai}, ${kondisi}: sempadan minimum ${gs} m. ` +
      `Jarak ke garis tengah ${bulat(d_garis)} m dikurangi offset ke tepi ${ruas.offset_m} m${asalOffset} = jarak efektif ${bulat(d_eff)} m. ` +
      (d_eff < gs
        ? `Jarak efektif kurang dari ${gs} m: indikasi berada di dalam garis sempadan.`
        : d_eff < FAKTOR_PITA_SEMPADAN * gs
          ? `Di luar sempadan tetapi masih di pita peringatan (< ${bulat(FAKTOR_PITA_SEMPADAN * gs)} m).`
          : "Di luar garis sempadan."),
    dasar_hukum: DASAR.sempadan,
    indikasi_kasar: false,
    dihitung: true,
  };
}

// --- Zona ------------------------------------------------------------------

export function cariZona(input: { titik: CheckInput["titik"] }, data: EngineData): ZoningRule | null {
  for (const f of data.zona.features) {
    if (titikDalamPoligon(input.titik, f.geometry)) return f.properties;
  }
  return null;
}

const NAMA_KATEGORI: Record<ZoningRule["kategori"], string> = {
  sawah_lindung: "sawah lindung",
  perlindungan_setempat: "perlindungan setempat",
  rawan_banjir: "kawasan rawan banjir",
  permukiman: "permukiman",
  perdagangan_jasa: "perdagangan dan jasa",
  industri: "peruntukan industri",
};

export function cekZona(zona: ZoningRule | null): CheckItem {
  if (!zona) {
    return {
      jenis: "zona",
      nilai: null,
      batas: null,
      satuan: null,
      komponen: 0,
      aturan_keras: false,
      penjelasan:
        "Titik berada di luar poligon zona simulasi, jadi status sawah lindungnya belum terpetakan. Ini bukan berarti lokasinya aman: tanyakan ke Dinas Pertanian atau DPUPR sebelum membangun.",
      dasar_hukum: DASAR.zona,
      indikasi_kasar: false,
      dihitung: false,
    };
  }
  const z = SKOR_ZONA[zona.kategori];
  const keras = ZONA_ATURAN_KERAS.includes(zona.kategori);
  const sawah = zona.kategori === "sawah_lindung";
  const bersyarat = ZONA_PERLU_VERIFIKASI.includes(zona.kategori);
  return {
    jenis: "zona",
    nilai: zona.kode_zona,
    batas: null,
    satuan: null,
    komponen: z,
    aturan_keras: keras,
    penjelasan:
      `Titik berada di zona ${zona.kode_zona} (${NAMA_KATEGORI[zona.kategori]}). ` +
      (sawah
        ? "Lahan yang ditetapkan sebagai LP2B dilarang dialihfungsikan, kecuali untuk kepentingan umum atau proyek strategis nasional dengan syarat ketat dan lahan pengganti (UU 41/2009 Pasal 44). Poligonnya simulasi karena data resmi belum terbuka."
        : bersyarat
          ? "Bangunan di zona perlindungan setempat dibatasi ketat: gedung hunian hanya bersyarat, gudang tidak diizinkan, dan KDB paling tinggi 10%. Syaratnya perlu diverifikasi instansi."
          : z > 0
            ? `Zona ini menambah skor risiko (z = ${z}).`
            : "Zona ini tidak menambah skor risiko."),
    dasar_hukum: sawah ? DASAR.sawah_lindung : bersyarat ? DASAR.perlindungan_setempat : DASAR.zona,
    indikasi_kasar: false,
    dihitung: true,
  };
}

// --- Sempadan pantai -----------------------------------------------------------

/** Komponen p: 1 bila di bawah 100 m, turun linear sampai 0 di 150 m */
export function komponenPantai(jarak_m: number): number {
  if (jarak_m < PANTAI.sempadan_m) return 1;
  if (jarak_m >= PANTAI.pita_m) return 0;
  return clamp01((PANTAI.pita_m - jarak_m) / (PANTAI.pita_m - PANTAI.sempadan_m));
}

/** Jarak (m) titik ke garis pantai terdekat, atau null bila tidak ada data garis pantai */
export function jarakPantaiTerdekat(titik: CheckInput["titik"], data: EngineData): number | null {
  let min: number | null = null;
  for (const f of data.pantai?.features ?? []) {
    const d = jarakKeGaris(titik, f.geometry);
    if (min === null || d < min) min = d;
  }
  return min;
}

export function cekPantai(input: CheckInput, data: EngineData): CheckItem {
  const d = jarakPantaiTerdekat(input.titik, data);
  if (d === null) {
    return {
      jenis: "pantai",
      nilai: null,
      batas: PANTAI.sempadan_m,
      satuan: "m",
      komponen: 0,
      aturan_keras: false,
      penjelasan: "Tidak ada data garis pantai.",
      dasar_hukum: DASAR.pantai,
      indikasi_kasar: true,
      dihitung: false,
    };
  }
  const p = komponenPantai(d);
  const keras = d < PANTAI.sempadan_m;
  return {
    jenis: "pantai",
    nilai: bulat(d),
    batas: PANTAI.sempadan_m,
    satuan: "m",
    komponen: bulat(p, 3),
    aturan_keras: keras,
    penjelasan:
      `Jarak ke garis pantai OpenStreetMap ${bulat(d)} m; sempadan pantai minimal ${PANTAI.sempadan_m} m dari titik pasang tertinggi. ` +
      "Garis OpenStreetMap bukan garis pasang tertinggi, jadi hasil ini indikasi kasar. " +
      (keras
        ? `Jarak kurang dari ${PANTAI.sempadan_m} m: indikasi berada di dalam sempadan pantai.`
        : d < PANTAI.pita_m
          ? `Di luar ${PANTAI.sempadan_m} m tetapi masih di pita peringatan (< ${PANTAI.pita_m} m).`
          : "Di luar sempadan pantai."),
    dasar_hukum: DASAR.pantai,
    indikasi_kasar: true,
    dihitung: true,
  };
}

// --- KDB -------------------------------------------------------------------

/** KDB terukur (persen) dari poligon tapak, atau kdb_persen langsung */
export function hitungKDB(input: CheckInput): number | null {
  if (input.tapak && input.luas_lahan_m2 && input.luas_lahan_m2 > 0) {
    return (luasM2(input.tapak) / input.luas_lahan_m2) * 100;
  }
  return input.kdb_persen ?? null;
}

export function komponenKDB(kdb: number, batas: number): number {
  if (batas <= 0) return kdb > 0 ? 1 : 0;
  return Math.min(1, Math.max(0, kdb - batas) / batas);
}

/** Titik di dalam kotak Kabupaten Indramayu */
export function diIndramayu([lng, lat]: CheckInput["titik"]): boolean {
  const b = BBOX_INDRAMAYU;
  return lng >= b.minLng && lng <= b.maxLng && lat >= b.minLat && lat <= b.maxLat;
}

/** Di luar poligon zona: bandingkan dengan batas RTRW 60% sebagai indikasi kasar, bukan aturan keras */
function cekKDBLuarZona(kdb: number): CheckItem {
  const { batas, dasar_hukum } = KDB_LUAR_ZONA;
  return {
    jenis: "kdb",
    nilai: bulat(kdb),
    batas,
    satuan: "%",
    komponen: bulat(komponenKDB(kdb, batas), 3),
    aturan_keras: false,
    penjelasan:
      `KDB = ${bulat(kdb)}%. Zona titik ini belum terpetakan, jadi dibandingkan dengan batas RTRW di luar RDTR: ${batas}%. ` +
      "Hasil ini indikasi kasar; batas sebenarnya mengikuti zona resminya." +
      (kdb > batas ? " KDB melebihi batas pembanding." : " KDB dalam batas pembanding."),
    dasar_hukum,
    indikasi_kasar: true,
    dihitung: true,
  };
}

export function cekKDB(input: CheckInput, zona: ZoningRule | null): CheckItem {
  const kdb = hitungKDB(input);
  if (kdb !== null && !zona && diIndramayu(input.titik)) return cekKDBLuarZona(kdb);
  const dasar = zona?.dasar_hukum ?? KDB_LUAR_ZONA.dasar_hukum;
  if (kdb === null || !zona) {
    return {
      jenis: "kdb",
      nilai: kdb === null ? null : bulat(kdb),
      batas: zona?.kdb_maks ?? null,
      satuan: "%",
      komponen: 0,
      aturan_keras: false,
      penjelasan:
        kdb === null
          ? "Gambar poligon tapak dan isi luas lahan untuk menghitung KDB."
          : "Batas KDB tidak diketahui karena titik di luar Kabupaten Indramayu.",
      dasar_hukum: dasar,
      indikasi_kasar: false,
      dihitung: false,
    };
  }
  const batas = zona.kdb_maks;
  const k = komponenKDB(kdb, batas);
  const asal = input.tapak ? `luas tapak (poligon) / luas lahan ${input.luas_lahan_m2} m²` : "luas lantai dasar / luas lahan";
  return {
    jenis: "kdb",
    nilai: bulat(kdb),
    batas,
    satuan: "%",
    komponen: bulat(k, 3),
    aturan_keras: kdb > batas,
    penjelasan:
      `KDB = ${asal} = ${bulat(kdb)}%. Batas zona ${zona.kode_zona}: ${batas}%` +
      (zona.nilai_contoh ? " (nilai contoh demo)." : ".") +
      (kdb > batas ? " KDB melebihi batas." : " KDB dalam batas."),
    dasar_hukum: dasar,
    indikasi_kasar: false,
    dihitung: true,
  };
}

// --- Skor dan status -------------------------------------------------------

export function hitungSkor(items: CheckItem[]): RiskScore {
  const ambil = (j: CheckItem["jenis"]) => items.find((i) => i.jenis === j)?.komponen ?? 0;
  const z = ambil("zona");
  const s = ambil("sempadan");
  const p = ambil("pantai");
  const k = ambil("kdb");
  return { total: bulat(BOBOT.z * z + BOBOT.s * s + BOBOT.p * p + BOBOT.k * k), z, s, p, k };
}

export function tentukanStatus(adaAturanKeras: boolean, skor: number, pbgAktif: boolean): StatusKepatuhan {
  if (adaAturanKeras) return pbgAktif ? "indikasi_maladministrasi" : "indikasi_pelanggaran";
  if (skor >= AMBANG_SKOR || !pbgAktif) return "perlu_verifikasi";
  return "patuh";
}

/** Jalankan empat pemeriksaan. Sinkron dan murni, supaya hasil muncul cepat (< 2 detik) di browser. */
export function cekKepatuhan(input: CheckInput, data: EngineData): CheckResult {
  const zona = cariZona(input, data);
  const pemeriksaan = [cekZona(zona), cekSempadan(input, data), cekPantai(input, data), cekKDB(input, zona)];
  const skor = hitungSkor(pemeriksaan);
  const adaKeras = pemeriksaan.some((p) => p.aturan_keras);
  const pbgAktif = !!input.pbg?.status_aktif;

  let status = tentukanStatus(adaKeras, skor.total, pbgAktif);

  const flags: PermitFlag[] = [];
  if (status === "indikasi_maladministrasi") flags.push("maladministrasi");

  let selisih_kdb: CheckResult["selisih_kdb"];
  const kdbTerukur = input.tapak ? hitungKDB(input) : null;
  if (pbgAktif && input.pbg && kdbTerukur !== null) {
    const selisih = Math.abs(input.pbg.kdb_izin - kdbTerukur);
    selisih_kdb = { kdb_izin: input.pbg.kdb_izin, kdb_terukur: bulat(kdbTerukur), selisih: bulat(selisih) };
    if (selisih > TOLERANSI_KDB) flags.push("ketidaksesuaian_izin");
  }
  // Keputusan Danar 13 Des: ketidaksesuaian izin vs lapangan tidak boleh tampil "Patuh"
  if (status === "patuh" && flags.includes("ketidaksesuaian_izin")) status = "perlu_verifikasi";
  // Zona bersyarat (PS): syaratnya tidak bisa dicek aplikasi, jadi tidak pernah langsung "Patuh"
  if (status === "patuh" && zona && ZONA_PERLU_VERIFIKASI.includes(zona.kategori)) status = "perlu_verifikasi";

  // Hunian lama di bantaran/pesisir: status teknis sama, bahasanya pendampingan (PRD 6.3)
  const rawan = pemeriksaan.some((p) => (p.jenis === "sempadan" || p.jenis === "pantai") && p.aturan_keras) || skor.z > 0;
  const pendampingan = !!input.hunian_lama && rawan;

  return { status, skor, pemeriksaan, flags, pendampingan, ...(selisih_kdb ? { selisih_kdb } : {}) };
}

/** Kalimat alasan izin janggal, selalu berbahasa "indikasi yang perlu diverifikasi instansi" */
export function alasanIzinJanggal(hasil: CheckResult): string[] {
  const alasan: string[] = [];
  if (hasil.flags.includes("maladministrasi")) {
    for (const p of hasil.pemeriksaan.filter((x) => x.aturan_keras)) {
      const nilai = p.nilai !== null ? `${p.nilai}${p.satuan ?? ""}` : "";
      const teks: Record<CheckItem["jenis"], string> = {
        zona: `PBG aktif, tetapi lokasi berada di sawah lindung (${nilai}). ${DASAR.izin_sawah_lindung.rujukan}`,
        sempadan: `PBG aktif, tetapi jarak efektif ke sungai ${nilai} kurang dari sempadan ${p.batas} m`,
        pantai: `PBG aktif, tetapi jarak ke garis pantai ${nilai} kurang dari sempadan ${p.batas} m (indikasi kasar)`,
        kdb: `PBG aktif, tetapi KDB terukur ${nilai} melebihi batas zona ${p.batas}%`,
      };
      alasan.push(`${teks[p.jenis]}. Indikasi yang perlu diverifikasi instansi.`);
    }
  }
  if (hasil.flags.includes("ketidaksesuaian_izin") && hasil.selisih_kdb) {
    const { kdb_izin, kdb_terukur, selisih } = hasil.selisih_kdb;
    alasan.push(
      `KDB di dokumen PBG ${kdb_izin}%, KDB terukur dari poligon tapak ${kdb_terukur}% (selisih ${selisih} poin, toleransi ${TOLERANSI_KDB}). Indikasi yang perlu diverifikasi instansi.`,
    );
  }
  return alasan;
}
