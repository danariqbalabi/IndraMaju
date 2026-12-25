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
import Link from "next/link";
import { TombolEkspor } from "@/components/app/ekspor";
import { Halaman, KepalaHalaman } from "@/components/app/halaman";
import { ChipCek } from "@/components/app/keadaan";
import { Ikon } from "@/components/ikon";
import { LangkahBerikut } from "@/components/app/langkah-berikut";

export const metadata: Metadata = { title: "Data terbuka · IndraMaju" };

// Open data (M6) + tabel aturan beserta sumbernya. Angka diambil langsung dari engine (rules.ts),
// jadi tabel ini selalu sama dengan yang dipakai menghitung.

const REPO = "https://github.com/danariqbalabi/IndraMaju";

const UNDUHAN = [
  { jenis: "proyek" as const, judul: "Proyek terpantau", isi: "Nama rekaan, kecamatan, koordinat, status indikasi, skor, alasan" },
  { jenis: "izin-janggal" as const, judul: "Izin janggal", isi: "PBG aktif yang bertentangan dengan aturan keras atau beda KDB" },
  { jenis: "laporan" as const, judul: "Laporan warga", isi: "Kode lacak, titik, jenis dugaan, status. Tanpa data pelapor" },
];

const SPASIAL = [
  { href: "/data/zona.geojson", judul: "Zona RDTR (simulasi)", format: "GeoJSON" },
  { href: "/data/sungai.geojson", judul: "Ruas sungai + kedalaman, tanggul, offset", format: "GeoJSON" },
  { href: "/data/pantai.geojson", judul: "Garis pantai OpenStreetMap (bukan garis pasang tertinggi)", format: "GeoJSON" },
  { href: "/data/pusat-kecamatan.json", judul: "Titik pusat kecamatan", format: "JSON" },
];

const ATURAN: { aturan: string; nilai: string; dasar: DasarHukum }[] = [
  {
    aturan: "Sempadan sungai perkotaan",
    nilai: `bertanggul ${GS.bertanggul} m; tak bertanggul ≤ 3 m dalam ${GS.dangkal} m, 3–20 m ${GS.sedang} m, > 20 m ${GS.dalam} m`,
    dasar: DASAR.sempadan,
  },
  { aturan: "Sawah lindung", nilai: "lahan LP2B dilarang dialihfungsikan, kecuali kepentingan umum atau PSN dengan lahan pengganti", dasar: DASAR.sawah_lindung },
  { aturan: "Sempadan pantai", nilai: `minimal ${PANTAI.sempadan_m} m dari titik pasang tertinggi (indikasi kasar)`, dasar: DASAR.pantai },
  { aturan: "KDB maksimum per zona", nilai: "R-2 80%; R-3 dan R-4 70%; K-1 dan K-2 90%", dasar: DASAR.kdb_rdtr_permukiman },
  { aturan: "KDB sawah dan perlindungan setempat", nilai: "P-1 20%; PS 10%", dasar: DASAR.kdb_rdtr_lindung },
  { aturan: "KDB di luar area RDTR", nilai: "permukiman perdesaan dan industri 60%", dasar: DASAR.kdb_rtrw },
  { aturan: "Poligon zona", nilai: "digambar tim (simulasi)", dasar: DASAR.zona },
  { aturan: "Toleransi KDB izin vs terukur", nilai: `${TOLERANSI_KDB} poin persen`, dasar: DASAR.kdb_rdtr_permukiman },
  { aturan: "Simulator sawah hilang", nilai: `${SAWAH.produksi_gkg_ton.toLocaleString("id-ID")} ton GKG / ${SAWAH.luas_baku_ha.toLocaleString("id-ID")} ha, ${SAWAH.konsumsi_kg_per_orang} kg beras per orang`, dasar: { rujukan: "BPS, Kementan, pemberitaan (lihat PRD bagian 6.4)", status_verifikasi: "cek" } },
  { aturan: "Retribusi PBG", nilai: "mengikuti Perda Kabupaten Indramayu (tanpa angka)", dasar: DASAR.retribusi },
  { aturan: "Syarat dan tahapan PBG", nilai: "checklist per fungsi, konsultasi TPA/TPT", dasar: DASAR.pbg },
];

const KEBIJAKAN = [
  ["Ambang Perlu Verifikasi", `skor risiko ≥ ${AMBANG_SKOR}`],
  ["Sinyal Anomali", `≥ ${ANOMALI.min_laporan} perangkat berbeda dalam ${ANOMALI.radius_m} m`],
  ["SLA verifikasi dinas", `${SLA_HARI_KERJA} hari kerja`],
  ["Batas laporan", `${BATAS_LAPORAN_HARIAN} per perangkat per hari`],
] as const;

export default function DataTerbuka() {
  return (
    <Halaman>
      <KepalaHalaman judul="Data terbuka" deskripsi="Unduh data dan aturan yang dipakai menghitung status. Boleh dicek dan dipakai ulang dengan lisensi CC BY 4.0." />

      <div className="flex flex-col gap-14">
        <section aria-labelledby="judul-unduh" className="flex flex-col gap-5">
          <h2 id="judul-unduh" className="text-h3 text-ink">
            Unduhan CSV
          </h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {UNDUHAN.map((u) => (
              <li key={u.jenis} className="kaca muncul-gulir flex flex-col justify-between gap-5 rounded-[20px] p-5">
                <div className="flex flex-col gap-1.5">
                  <p className="text-label-m text-ink">{u.judul}</p>
                  <p className="text-body-s text-ink-2">{u.isi}</p>
                </div>
                <TombolEkspor jenis={u.jenis} />
              </li>
            ))}
          </ul>
          <p className="text-label-s text-ink-3">
            Log audit lengkap ada di{" "}
            <Link href="/integritas" className="text-accent-ink hover:underline">
              halaman integritas
            </Link>
            . Semua data adalah dataset simulasi; nama dan lokasi proyek rekaan.
          </p>
        </section>

        <section aria-labelledby="judul-spasial" className="flex flex-col gap-5">
          <h2 id="judul-spasial" className="text-h3 text-ink">
            Data spasial
          </h2>
          <ul className="flex flex-col">
            {SPASIAL.map((s) => (
              <li key={s.href} className="muncul-gulir-kecil border-t border-line first:border-t-0">
                <a href={s.href} download className="flex items-center justify-between gap-4 py-3.5 text-ink hover:text-accent-ink">
                  <span className="text-body-m">{s.judul}</span>
                  <span className="flex items-center gap-3 tabular-nums text-data-s text-ink-3">
                    {s.format}
                    <Ikon nama="download" ukuran={16} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="judul-aturan" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="judul-aturan" className="text-h3 text-ink">
              Aturan dan sumbernya
            </h2>
            <p className="flex items-center gap-2 text-label-s text-ink-3">
              <ChipCek /> = belum diverifikasi ke dokumen resmi
            </p>
          </div>
          <div className="overflow-x-auto rounded-[20px] border border-line">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-inset/50 text-label-s text-ink-3">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Aturan
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Nilai di mesin
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Dasar
                  </th>
                </tr>
              </thead>
              <tbody className="text-body-s">
                {ATURAN.map((a) => (
                  <tr key={a.aturan} className="border-t border-line align-top">
                    <th scope="row" className="px-5 py-4 text-label-m font-medium text-ink">
                      {a.aturan}
                    </th>
                    <td className="px-5 py-4 tabular-nums text-data-s text-ink">{a.nilai}</td>
                    <td className="max-w-[420px] px-5 py-4 text-ink-2">
                      {a.dasar.url ? (
                        <a href={a.dasar.url} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
                          {a.dasar.rujukan}
                        </a>
                      ) : (
                        a.dasar.rujukan
                      )}{" "}
                      {a.dasar.status_verifikasi === "cek" && <ChipCek />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {KEBIJAKAN.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
                <dt className="text-body-s text-ink-2">{k}</dt>
                <dd className="tabular-nums text-data-s text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-label-s text-ink-3">
            Rincian sumber per angka ada di{" "}
            <a href={`${REPO}/blob/main/docs/SUMBER-ATURAN.md`} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">
              docs/SUMBER-ATURAN.md
            </a>
            . Kebijakan di atas adalah keputusan desain sistem, bukan angka regulasi.
          </p>
        </section>

        <section aria-labelledby="judul-lisensi" className="flex flex-col gap-3 border-t border-line pt-8">
          <h2 id="judul-lisensi" className="text-label-m text-ink">
            Lisensi dan atribusi
          </h2>
          <p className="max-w-[720px] text-body-s text-ink-2">
            Data IndraMaju: CC BY 4.0. Data turunan: peta dasar © OpenStreetMap contributors (ODbL), citra
            satelit © Esri. Kode sumber terbuka di{" "}
            <a href={REPO} target="_blank" rel="noreferrer" className="text-accent-ink hover:underline">
              GitHub
            </a>
            .
          </p>
        </section>
      </div>
      <LangkahBerikut
        tujuan={[
          { href: "/integritas", ket: "Verifikasi bahwa log yang kamu unduh sama dengan yang ditandatangani server." },
          { href: "/peta", ket: "Lihat angka di tabel aturan ini bekerja pada satu proyek." },
        ]}
      />
    </Halaman>
  );
}
