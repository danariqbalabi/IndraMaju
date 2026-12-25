// Mesin cek kepatuhan (M2) + deteksi izin janggal (M4).
// Semua status ditentukan aturan deterministik di bawah, tidak pernah oleh AI.
import type {
  CheckInput,
  CheckItem,
  CheckResult,
  EngineData,
  PermitFlag,
  RiskScore,
  SlopeResult,
  StatusKepatuhan,
  ZoningRule,
} from "../types";
import { bulat, clamp01, jarakKeGaris, luasM2, titikDalamPoligon } from "./geo";
import { AMBANG_SKOR, BOBOT, DASAR, FAKTOR_PITA_SEMPADAN, GS, LERENG, SKOR_ZONA, TOLERANSI_KDB } from "./rules";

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
  let terdekat: { d_garis: number; ruas: EngineData["sungai"]["features"][number]["properties"] } | null = null;
  for (const f of data.sungai.features) {
    const d = jarakKeGaris(input.titik, f.geometry);
    if (!terdekat || d < terdekat.d_garis) terdekat = { d_garis: d, ruas: f.properties };
  }
  if (!terdekat) {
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
  const { ruas, d_garis } = terdekat;
  const gs = ruas.gs_m ?? hitungGS(ruas);
  const d_eff = d_garis - ruas.offset_m;
  const s = komponenSempadan(d_eff, gs);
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
      `Ruas terdekat ${ruas.nama_sungai}, ${kondisi}: sempadan minimum ${gs} m. ` +
      `Jarak ke garis tengah ${bulat(d_garis)} m dikurangi offset ${ruas.offset_m} m = jarak efektif ${bulat(d_eff)} m. ` +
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
  lindung: "kawasan lindung",
  resapan: "kawasan resapan air",
  rawan_bencana: "kawasan rawan bencana",
  permukiman: "permukiman",
  perdagangan_jasa: "perdagangan dan jasa",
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
      penjelasan: "Titik berada di luar poligon zona yang tersedia di dataset simulasi.",
      dasar_hukum: DASAR.zona,
      indikasi_kasar: false,
      dihitung: false,
    };
  }
  const z = SKOR_ZONA[zona.kategori];
  const keras = zona.kategori === "lindung";
  return {
    jenis: "zona",
    nilai: zona.kode_zona,
    batas: null,
    satuan: null,
    komponen: z,
    aturan_keras: keras,
    penjelasan:
      `Titik berada di zona ${zona.kode_zona} (${NAMA_KATEGORI[zona.kategori]}). ` +
      (keras
        ? "Pembangunan di zona lindung merupakan indikasi ketidaksesuaian tata ruang."
        : z > 0
          ? `Zona ini menambah skor risiko (z = ${z}).`
          : "Zona ini tidak menambah skor risiko."),
    dasar_hukum: zona.dasar_hukum ?? DASAR.zona,
    indikasi_kasar: false,
    dihitung: true,
  };
}

// --- Lereng ----------------------------------------------------------------

export function komponenLereng(p: number): number {
  if (p < LERENG.mulai) return 0;
  if (p >= LERENG.lindung) return 1;
  return (p - LERENG.mulai) / (LERENG.lindung - LERENG.mulai);
}

export function kelasLereng(p: number): string {
  const [a, b, c, d] = LERENG.kelas;
  if (p < a) return `0–${a}%`;
  if (p < b) return `${a}–${b}%`;
  if (p < c) return `${b}–${c}%`;
  if (p < d) return `${c}–${d}%`;
  return `> ${d}%`;
}

export function cekLereng(lereng: SlopeResult | null): CheckItem {
  if (!lereng) {
    return {
      jenis: "lereng",
      nilai: null,
      batas: LERENG.lindung,
      satuan: "%",
      komponen: 0,
      aturan_keras: false,
      penjelasan: "Data kemiringan lereng tidak tersedia untuk titik ini.",
      dasar_hukum: DASAR.lereng,
      indikasi_kasar: false,
      dihitung: false,
    };
  }
  const p = lereng.persen;
  const l = komponenLereng(p);
  const keras = p >= LERENG.lindung;
  const sumber =
    lereng.sumber === "demnas"
      ? "grid DEMNAS (±8 m, metode Horn)"
      : lereng.sumber === "simulasi"
        ? "nilai simulasi pada data seed demo"
        : "Open-Meteo (DEM ±90 m), indikasi kasar";
  return {
    jenis: "lereng",
    nilai: bulat(p),
    batas: LERENG.lindung,
    satuan: "%",
    komponen: bulat(l, 3),
    aturan_keras: keras,
    penjelasan:
      `Kemiringan ${bulat(p)}% (kelas ${kelasLereng(p)}) dari ${sumber}. ` +
      (keras
        ? `Lereng ≥ ${LERENG.lindung}% termasuk kriteria kawasan lindung.`
        : p >= LERENG.mulai
          ? `Lereng di atas ${LERENG.mulai}% menambah skor risiko.`
          : "Lereng landai, tidak menambah skor risiko."),
    dasar_hukum: DASAR.lereng,
    indikasi_kasar: lereng.indikasi_kasar,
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

export function cekKDB(input: CheckInput, zona: ZoningRule | null): CheckItem {
  const kdb = hitungKDB(input);
  const dasar = DASAR.kdb;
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
          : "Batas KDB tidak diketahui karena titik di luar zona dataset.",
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
  const l = ambil("lereng");
  const k = ambil("kdb");
  return { total: bulat(BOBOT.z * z + BOBOT.s * s + BOBOT.l * l + BOBOT.k * k), z, s, l, k };
}

export function tentukanStatus(adaAturanKeras: boolean, skor: number, pbgAktif: boolean): StatusKepatuhan {
  if (adaAturanKeras) return pbgAktif ? "indikasi_maladministrasi" : "indikasi_pelanggaran";
  if (skor >= AMBANG_SKOR || !pbgAktif) return "perlu_verifikasi";
  return "patuh";
}

/**
 * Jalankan seluruh pemeriksaan. `lereng` di-resolve dulu oleh pemanggil (grid atau Open-Meteo)
 * supaya fungsi ini sinkron dan cepat (< 200 ms).
 */
export function cekKepatuhan(input: CheckInput, data: EngineData, lereng: SlopeResult | null): CheckResult {
  const zona = cariZona(input, data);
  const pemeriksaan = [cekZona(zona), cekSempadan(input, data), cekLereng(lereng), cekKDB(input, zona)];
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

  return { status, skor, pemeriksaan, flags, ...(selisih_kdb ? { selisih_kdb } : {}) };
}

/** Kalimat alasan izin janggal, selalu berbahasa "indikasi yang perlu diverifikasi instansi" */
export function alasanIzinJanggal(hasil: CheckResult): string[] {
  const alasan: string[] = [];
  if (hasil.flags.includes("maladministrasi")) {
    for (const p of hasil.pemeriksaan.filter((x) => x.aturan_keras)) {
      const nilai = p.nilai !== null ? `${p.nilai}${p.satuan ?? ""}` : "";
      const teks: Record<CheckItem["jenis"], string> = {
        zona: `PBG aktif, tetapi lokasi berada di zona lindung (${nilai})`,
        sempadan: `PBG aktif, tetapi jarak efektif ke sungai ${nilai} kurang dari sempadan ${p.batas} m`,
        lereng: `PBG aktif, tetapi kemiringan lereng ${nilai} (≥ ${p.batas}%)`,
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
