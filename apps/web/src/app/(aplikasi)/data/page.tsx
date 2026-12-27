import {
  AMBANG_SKOR,
  ANOMALI,
  BATAS_LAPORAN_HARIAN,
  DASAR,
  GS,
  PANTAI,
  SAWAH,
  SLA_HARI_KERJA,
  TOLERANSI_KDB,
  type DasarHukum,
} from "@indramaju/engine";
import type { Metadata } from "next";
import { TombolEkspor } from "@/components/app/ekspor";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { ChipCek } from "@/components/app/keadaan";
import { Ikon } from "@/components/ikon";
import { kelasTombol } from "@/components/tombol";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Unduh data | IndraMaju" };

// Open data (M6) + tabel aturan beserta sumbernya. Angka diambil langsung dari engine (rules.ts),
// jadi tabel ini selalu sama dengan yang dipakai menghitung.

const REPO = "https://github.com/danariqbalabi/IndraMaju";

const UNDUHAN = [
  { jenis: "proyek" as const, judul: "Bangunan yang sudah dicek", isi: "Lokasi, hasil cek, dan alasannya" },
  { jenis: "izin-janggal" as const, judul: "Izin janggal", isi: "Izin yang tidak cocok dengan lokasinya" },
  { jenis: "laporan" as const, judul: "Laporan warga", isi: "Lokasi, jenis, dan statusnya. Tanpa data pelapor" },
];

const SPASIAL = [
  { href: "/data/zona.geojson", judul: "Peta jenis lahan (simulasi)", format: "GeoJSON" },
  { href: "/data/sungai.geojson", judul: "Sungai, kedalaman, dan tanggulnya", format: "GeoJSON" },
  { href: "/data/pantai.geojson", judul: "Garis pantai dari OpenStreetMap", format: "GeoJSON" },
  { href: "/data/pusat-kecamatan.json", judul: "Titik tengah tiap kecamatan", format: "JSON" },
  { href: "/data/tempat.json", judul: "Nama desa dan kecamatan untuk pencarian", format: "JSON" },
];

const ATURAN: { aturan: string; nilai: string; dasar: DasarHukum }[] = [
  {
    aturan: "Jarak bangunan ke sungai",
    nilai: `Ada tanggul: ${GS.bertanggul} m. Tanpa tanggul: ${GS.dangkal} m kalau dalamnya sampai 3 m, ${GS.sedang} m sampai 20 m, ${GS.dalam} m kalau lebih dalam.`,
    dasar: DASAR.sempadan,
  },
  { aturan: "Sawah lindung", nilai: "Tidak boleh jadi bangunan, kecuali untuk kepentingan umum dan lahannya diganti.", dasar: DASAR.sawah_lindung },
  { aturan: "Jarak bangunan ke pantai", nilai: `Minimal ${PANTAI.sempadan_m} m dari air pasang tertinggi. Hitungan kami perkiraan kasar.`, dasar: DASAR.pantai },
  { aturan: "Luas bangunan di kawasan rumah dan toko (KDB)", nilai: "Rumah 70 sampai 80% dari lahan (R-2 80%, R-3 dan R-4 70%). Toko 90% (K-1, K-2).", dasar: DASAR.kdb_rdtr_permukiman },
  { aturan: "Luas bangunan di sawah dan lahan lindung (KDB)", nilai: "Sawah 20% (P-1), pinggir sungai dan pantai 10% (PS).", dasar: DASAR.kdb_rdtr_lindung },
  { aturan: "Luas bangunan di desa dan kawasan industri (KDB)", nilai: "60% dari lahan.", dasar: DASAR.kdb_rtrw },
  { aturan: "Batas jenis lahan di peta", nilai: "Digambar tim kami sebagai simulasi.", dasar: DASAR.zona },
  { aturan: "Beda luas izin dan kenyataan yang masih wajar", nilai: `${TOLERANSI_KDB} poin persen.`, dasar: DASAR.kdb_rdtr_permukiman },
  { aturan: "Hitungan sawah hilang", nilai: `${SAWAH.produksi_gkg_ton.toLocaleString("id-ID")} ton gabah dari ${SAWAH.luas_baku_ha.toLocaleString("id-ID")} hektare sawah. Satu orang makan ${SAWAH.konsumsi_kg_per_orang.toLocaleString("id-ID")} kg beras setahun.`, dasar: { rujukan: "BPS, Kementan, pemberitaan (lihat PRD bagian 6.4)", status_verifikasi: "cek" } },
  { aturan: "Biaya izin bangunan", nilai: "Ikut Perda Kabupaten Indramayu. Angkanya tidak kami tampilkan.", dasar: DASAR.retribusi },
  { aturan: "Syarat dan urutan mengurus izin", nilai: "Tergantung bangunannya untuk apa.", dasar: DASAR.pbg },
];

const KEBIJAKAN = [
  ["Perlu dicek dinas", `mulai risiko ${AMBANG_SKOR}`],
  ["Dianggap banyak yang melapor", `${ANOMALI.min_laporan} perangkat dalam ${ANOMALI.radius_m} m`],
  ["Batas waktu dinas", `${SLA_HARI_KERJA} hari kerja`],
  ["Batas laporan", `${BATAS_LAPORAN_HARIAN} sehari dari satu perangkat`],
] as const;

export default function DataTerbuka() {
  return (
    <Halaman>
      <KepalaHalaman judul="Unduh data" deskripsi="Semua data dan aturan yang dipakai aplikasi ini. Bebas dipakai, cukup sebut sumbernya (CC BY 4.0)." />

      <div className="flex flex-col gap-14">
        <section aria-label="Unduhan">
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {UNDUHAN.map((u) => (
              <li key={u.jenis} className="flex items-center justify-between gap-4 py-4">
                <div className="flex min-w-0 flex-col">
                  <p className="text-body-m font-medium text-ink">{u.judul}</p>
                  <p className="text-body-s text-ink-3">{u.isi}</p>
                </div>
                <TombolEkspor jenis={u.jenis} label="CSV" className="shrink-0" />
              </li>
            ))}
            {SPASIAL.map((s) => (
              <li key={s.href} className="flex items-center justify-between gap-4 py-4">
                <p className="text-body-m font-medium text-ink">{s.judul}</p>
                <a href={s.href} download className={kelasTombol("secondary", "h-10 px-4")}>
                  <Ikon nama="download" ukuran={16} />
                  {s.format}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="judul-aturan" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="judul-aturan" className="judul text-h2 text-ink">
              Aturan yang kami pakai
            </h2>
            <p className="text-body-s text-ink-2">
              Buka satu untuk melihat dasar hukumnya. Tanda <ChipCek /> artinya aturannya belum kami baca langsung di dokumen resminya.
            </p>
          </div>
          <div className="flex flex-col divide-y divide-line border-y border-line">
            {ATURAN.map((a) => (
              <details key={a.aturan} className="group">
                <summary className="grid list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 gap-y-1 py-4 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)_auto] [&::-webkit-details-marker]:hidden">
                  <span className="text-body-m font-medium text-ink">
                    {a.aturan} {a.dasar.status_verifikasi === "cek" && <ChipCek />}
                  </span>
                  <span className="text-body-s text-ink-2 max-md:col-start-1 max-md:row-start-2 md:pt-0.5">{a.nilai}</span>
                  <Ikon nama="chevron-down" ukuran={18} className="mt-0.5 text-ink-3 transition-transform duration-fast group-open:rotate-180" />
                </summary>
                <p className="max-w-[78ch] pb-5 text-body-s text-ink-3">
                  {a.dasar.url ? (
                    <a href={a.dasar.url} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-ink">
                      {a.dasar.rujukan}
                    </a>
                  ) : (
                    a.dasar.rujukan
                  )}
                </p>
              </details>
            ))}
          </div>
          <h3 className="mt-6 text-h3 text-ink">Batasan dari kami sendiri, bukan dari aturan pemerintah</h3>
          <dl className="grid gap-x-12 gap-y-3 sm:grid-cols-2">
            {KEBIJAKAN.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
                <dt className="text-body-s text-ink-2">{k}</dt>
                <dd className="tabular-nums text-body-s text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-label-s text-ink-3">
            Sumber tiap angka ada di{" "}
            <a href={`${REPO}/blob/main/docs/SUMBER-ATURAN.md`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">
              docs/SUMBER-ATURAN.md
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="judul-lisensi" className="flex flex-col gap-3 border-t border-line pt-8">
          <h2 id="judul-lisensi" className="text-label-m text-ink">
            Terima kasih kepada
          </h2>
          <p className="max-w-[720px] text-body-s text-ink-2">
            Peta dasar © OpenStreetMap contributors (ODbL), foto satelit © Esri. Data IndraMaju CC BY 4.0, kodenya terbuka di{" "}
            <a href={REPO} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">
              GitHub
            </a>
            .
          </p>
        </section>
      </div>
      <LangkahBerikut
        tujuan={[
          "/integritas",
          "/peta",
        ]}
      />
    </Halaman>
  );
}
