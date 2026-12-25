"use client";

import {
  LABEL_KELAYAKAN,
  peringatanLokasi,
  praCekPBG,
  type EngineData,
  type FungsiBangunan,
  type KelayakanAwal,
  type LngLat,
  type PeringatanLokasi,
  type PreCheckResult,
} from "@indramaju/engine";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { angka, koordinat, rupiah } from "@/lib/format";
import { muatDataEngine } from "@/lib/data-peta";
import { cn } from "@/lib/utils";
import { Dasar, HasilCek } from "../app/hasil-cek";
import { ChipCek, KotakGalat, Memuat } from "../app/keadaan";
import { kelasSekunder, LangkahWizard, Segmen, Stepper } from "../app/kontrol";
import { Field } from "../field";
import { Ikon } from "../ikon";
import { PetaPilih } from "../peta/peta-pilih";
import { PilButton } from "../ui/liquid-glass-button";

// Wizard pra-cek PBG (M3): lokasi → rencana → hasil. Semua hitungan oleh engine di browser.

const LANGKAH = ["Lokasi", "Rencana", "Hasil"];

const NADA_KELAYAKAN: Record<KelayakanAwal, { token: string; ikon: "check-circle" | "clock" | "alert" }> = {
  layak: { token: "patuh", ikon: "check-circle" },
  perlu_kajian: { token: "verifikasi", ikon: "clock" },
  berisiko_ditolak: { token: "pelanggaran", ikon: "alert" },
};

function titikDariParam(v: string | null): LngLat | null {
  if (!v) return null;
  const [lng, lat] = v.split(",").map(Number);
  return Number.isFinite(lng) && Number.isFinite(lat) ? [lng!, lat!] : null;
}

const angkaDari = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));

export function WizardPraCek() {
  const sp = useSearchParams();
  // datang dari peta (?titik=) → lokasinya sudah ada, langsung ke langkah rencana
  const [dariPeta] = useState(() => titikDariParam(sp.get("titik")) !== null);
  const [langkah, setLangkah] = useState(() => (dariPeta ? 1 : 0));
  const [titik, setTitik] = useState<LngLat | null>(() => titikDariParam(sp.get("titik")));

  const [fungsi, setFungsi] = useState<FungsiBangunan>("hunian");
  const [luasLahan, setLuasLahan] = useState("");
  const [luasDasar, setLuasDasar] = useState("");
  const [lantai, setLantai] = useState(2);
  const [kompleksitas, setKompleksitas] = useState<"sederhana" | "tidak_sederhana">("sederhana");
  const [permanen, setPermanen] = useState(true);

  const [data, setData] = useState<EngineData | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    muatDataEngine()
      .then(setData)
      .catch(() => setGalat("Data zona dan sungai gagal dimuat. Muat ulang halaman."));
  }, []);

  // status sawah tampil begitu titik dipilih, sebelum pengguna mengisi rencana (PRD F7)
  const peringatan = useMemo(() => (data && titik ? peringatanLokasi(titik, data) : null), [data, titik]);

  const lahan = angkaDari(luasLahan);
  const dasar = angkaDari(luasDasar);
  const galatDasar = lahan > 0 && dasar > lahan ? "Luas lantai dasar lebih besar dari luas lahan." : null;
  const rencanaLengkap = lahan > 0 && dasar > 0 && !galatDasar;
  const kdbRencana = rencanaLengkap ? (dasar / lahan) * 100 : null;

  const hasil: PreCheckResult | null = useMemo(() => {
    if (!data || !titik || !rencanaLengkap) return null;
    return praCekPBG(
      { titik, fungsi, luas_lahan_m2: lahan, luas_lantai_dasar_m2: dasar, jumlah_lantai: lantai, kompleksitas, permanen },
      data,
    );
  }, [data, titik, rencanaLengkap, fungsi, lahan, dasar, lantai, kompleksitas, permanen]);

  function cetak() {
    // cetak selalu terang, lalu kembalikan tema
    const html = document.documentElement;
    const semula = html.dataset.theme;
    html.dataset.theme = "light";
    const pulihkan = () => {
      if (semula) html.dataset.theme = semula;
      else delete html.dataset.theme;
      window.removeEventListener("afterprint", pulihkan);
    };
    window.addEventListener("afterprint", pulihkan);
    window.print();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="print:hidden">
        <LangkahWizard langkah={LANGKAH} aktif={langkah} onPilih={setLangkah} />
      </div>

      {galat && <KotakGalat galat={galat} />}

      {langkah === 0 && (
        <section aria-labelledby="judul-lokasi" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-3">
            <h2 id="judul-lokasi" className="text-h3 text-ink">
              Di mana kamu mau membangun?
            </h2>
            <PetaPilih titik={titik} onPilih={setTitik} />
          </div>
          <div className="flex flex-col justify-end gap-4 lg:pb-1">
            {titik ? (
              <p className="flex flex-col gap-1 text-body-s text-ink-2">
                Titik terpilih
                <span className="tabular-nums text-data-m text-ink">{koordinat(titik)}</span>
              </p>
            ) : (
              <p className="text-body-s text-ink-2">Cari alamat atau klik langsung di peta. Zona dan koridor sungai ikut tampil.</p>
            )}
            {peringatan && <StatusSawah p={peringatan} />}
            <PilButton type="button" disabled={!titik} onClick={() => setLangkah(1)} className="h-12 w-fit px-6">
              Lanjut ke rencana
              <Ikon nama="arrow-right" ukuran={16} />
            </PilButton>
          </div>
        </section>
      )}

      {langkah === 1 && (
        <section aria-labelledby="judul-rencana" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-7">
            <div className="flex flex-col gap-2">
              <h2 id="judul-rencana" className="text-h3 text-ink">
                Seperti apa rencananya?
              </h2>
              {titik && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-s text-ink-2">
                  <Ikon nama="map-pin" ukuran={14} className="text-ink-3" />
                  {dariPeta ? "Lokasi dari peta" : "Lokasi"}
                  <span className="tabular-nums text-data-s text-ink">{koordinat(titik)}</span>
                  <button type="button" onClick={() => setLangkah(0)} className="text-label-s text-accent-ink underline-offset-2 hover:underline">
                    Ganti lokasi
                  </button>
                </p>
              )}
            </div>
            {peringatan && <StatusSawah p={peringatan} />}
            <Segmen
              label="Fungsi bangunan"
              nilai={fungsi}
              onGanti={setFungsi}
              pilihan={[
                { nilai: "hunian", label: "Hunian", ket: "rumah, kos" },
                { nilai: "usaha", label: "Usaha", ket: "toko, kantor" },
                { nilai: "campuran", label: "Campuran", ket: "ruko" },
              ]}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Luas lahan" satuan="m²" inputMode="decimal" placeholder="mis. 200" value={luasLahan} onChange={(e) => setLuasLahan(e.target.value)} />
              <Field
                label="Luas lantai dasar"
                satuan="m²"
                inputMode="decimal"
                placeholder="mis. 120"
                value={luasDasar}
                onChange={(e) => setLuasDasar(e.target.value)}
                galat={!!galatDasar}
                catatan={galatDasar ?? "Luas bangunan yang menapak tanah."}
              />
            </div>
            <Stepper label="Jumlah lantai" nilai={lantai} onGanti={setLantai} satuan="lantai" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Segmen
                label="Kompleksitas"
                nilai={kompleksitas}
                onGanti={setKompleksitas}
                pilihan={[
                  { nilai: "sederhana", label: "Sederhana" },
                  { nilai: "tidak_sederhana", label: "Tidak sederhana" },
                ]}
              />
              <Segmen
                label="Konstruksi"
                nilai={permanen ? "ya" : "tidak"}
                onGanti={(v) => setPermanen(v === "ya")}
                pilihan={[
                  { nilai: "ya", label: "Permanen" },
                  { nilai: "tidak", label: "Non-permanen" },
                ]}
              />
            </div>
          </div>

          <aside className="kaca flex h-fit flex-col gap-5 rounded-[20px] p-6 lg:sticky lg:top-32">
            <p className="text-label-s text-ink-3">KDB rencana</p>
            <p className="tabular-nums text-data-xl tracking-[-0.03em] text-ink">{kdbRencana === null ? "–" : `${angka(kdbRencana)}%`}</p>
            <p className="text-body-s text-ink-2">Luas lantai dasar dibagi luas lahan. Batas zonanya dicek di langkah berikut.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setLangkah(0)} className={kelasSekunder}>
                <Ikon nama="arrow-left" ukuran={16} />
                Lokasi
              </button>
              <PilButton type="button" disabled={!rencanaLengkap} onClick={() => setLangkah(2)} className="h-11 px-5">
                Lihat hasil
                <Ikon nama="arrow-right" ukuran={16} />
              </PilButton>
            </div>
          </aside>
        </section>
      )}

      {langkah === 2 && titik && (
        <>
          {!hasil && !galat && <Memuat label="Menghitung pra-cek" />}
          {hasil && <HasilPraCek hasil={hasil} titik={titik} fungsi={fungsi} lantai={lantai} onCetak={cetak} onUbah={() => setLangkah(1)} />}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Langkah 1: status sawah lindung di titik yang dipilih, beserta pasalnya */
function StatusSawah({ p }: { p: PeringatanLokasi }) {
  const token = p.sawah_lindung ? "pelanggaran" : p.terpetakan ? "patuh" : "verifikasi";
  return (
    <div
      role={p.sawah_lindung ? "alert" : "status"}
      className="flex items-start gap-3 rounded-[16px] border p-4"
      style={{
        borderColor: `color-mix(in oklab, var(--color-status-${token}-fg) 35%, transparent)`,
        background: `color-mix(in oklab, var(--color-status-${token}-bg) 60%, transparent)`,
      }}
    >
      <Ikon nama={p.sawah_lindung ? "alert" : p.terpetakan ? "check-circle" : "info"} ukuran={18} className={cn("mt-0.5 shrink-0", KELAS_TOKEN[token])} />
      <div className="flex flex-col gap-2">
        <p className="text-body-s text-ink">{p.pesan}</p>
        {p.dasar_hukum && <Dasar dasar={p.dasar_hukum} />}
      </div>
    </div>
  );
}

const KELAS_TOKEN = {
  pelanggaran: "text-[var(--color-status-pelanggaran-fg)]",
  patuh: "text-[var(--color-status-patuh-fg)]",
  verifikasi: "text-[var(--color-status-verifikasi-fg)]",
} as const;

function HasilPraCek({
  hasil,
  titik,
  fungsi,
  lantai,
  onCetak,
  onUbah,
}: {
  hasil: PreCheckResult;
  titik: LngLat;
  fungsi: FungsiBangunan;
  lantai: number;
  onCetak: () => void;
  onUbah: () => void;
}) {
  const n = NADA_KELAYAKAN[hasil.kelayakan_awal];
  return (
    <div className="flex flex-col gap-10">
      <div className="hidden flex-col gap-1 print:flex">
        <p className="text-h2">Ringkasan pra-cek PBG · IndraMaju</p>
        <p className="text-body-s">Dataset simulasi. Status adalah indikasi, bukan putusan hukum. Dicetak {new Date().toLocaleDateString("id-ID")}.</p>
      </div>
      {/* kepala hasil: kelayakan tegas + konteks */}
      <section className="flex flex-col gap-5 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <p className="text-label-s text-ink-3">Kelayakan awal</p>
          <p className="flex items-center gap-3 text-[34px] leading-[1.1] font-medium tracking-[-0.03em] md:text-[44px]" style={{ color: `var(--color-status-${n.token}-fg)` }}>
            <Ikon nama={n.ikon} ukuran={36} />
            {LABEL_KELAYAKAN[hasil.kelayakan_awal]}
          </p>
          <p className="text-body-s text-ink-2">
            <span className="capitalize">{fungsi}</span>, {lantai} lantai, KDB rencana <span className="tabular-nums text-ink">{angka(hasil.kdb_rencana)}%</span> di{" "}
            <span className="tabular-nums">{koordinat(titik)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" onClick={onUbah} className={kelasSekunder}>
            Ubah rencana
          </button>
          <PilButton type="button" onClick={onCetak} className="h-11 px-5">
            <Ikon nama="printer" ukuran={16} />
            Cetak ringkasan
          </PilButton>
        </div>
      </section>

      {/* pesan tetap soal biaya resmi */}
      <p
        role="note"
        className="flex items-start gap-3 rounded-[18px] border border-[color-mix(in_oklab,var(--color-status-ketidaksesuaian-fg)_30%,transparent)] bg-[color-mix(in_oklab,var(--color-status-ketidaksesuaian-bg)_70%,transparent)] p-5 text-body-m text-ink"
      >
        <Ikon nama="shield-check" ukuran={20} className="mt-0.5 shrink-0 text-[var(--color-status-ketidaksesuaian-fg)]" />
        <span>
          Biaya resmi hanya retribusi sesuai Perda. Pungutan lain dapat dilaporkan lewat{" "}
          <Link href="/lapor?jenis=pungutan_tidak_resmi" className="underline underline-offset-2">
            IndraMaju
          </Link>{" "}
          atau kanal pengaduan resmi{" "}
          <a href="https://www.lapor.go.id" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            SP4N-LAPOR!
          </a>
          .
        </span>
      </p>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="judul-penolakan" className="flex flex-col gap-4">
            <h2 id="judul-penolakan" className="text-h3 text-ink">
              Potensi penolakan
            </h2>
            {hasil.potensi_penolakan.length === 0 ? (
              <p className="text-body-s text-ink-2">{hasil.peringatan_lokasi.terpetakan
                  ? "Tidak ada aturan tata ruang yang terlanggar oleh rencana ini."
                  : "Tidak ada temuan dari sungai, pantai, dan KDB. Status sawah lindungnya belum terpetakan, jadi tetap harus ditanyakan ke instansi."}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {hasil.potensi_penolakan.map((p) => (
                  <li key={p.masalah} className="flex flex-col gap-2 rounded-[16px] border border-line p-4">
                    <p className="text-label-m text-ink">{p.masalah}</p>
                    <p className="flex gap-2 text-body-s text-ink-2">
                      <Ikon nama="arrow-right" ukuran={14} className="mt-[3px] shrink-0 text-accent-ink" />
                      {p.cara_perbaikan}
                    </p>
                    <Dasar dasar={p.dasar_hukum} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="judul-cek" className="flex flex-col gap-4">
            <h2 id="judul-cek" className="text-h3 text-ink">
              Pemeriksaan tata ruang
            </h2>
            <HasilCek hasil={hasil.pemeriksaan} />
          </section>
        </div>

        <div className="flex flex-col gap-10">
          <section aria-labelledby="judul-retribusi" className="kaca flex flex-col gap-4 rounded-[20px] p-6 print:border print:shadow-none">
            <h2 id="judul-retribusi" className="text-h3 text-ink">
              Retribusi
            </h2>
            <p className="text-body-m text-ink">{hasil.retribusi.teks}</p>
            <Dasar dasar={hasil.retribusi.dasar_hukum} />
          </section>

          <section aria-labelledby="judul-checklist" className="flex flex-col gap-4">
            <h2 id="judul-checklist" className="text-h3 text-ink">
              Dokumen yang perlu disiapkan
            </h2>
            <ul className="flex flex-col">
              {hasil.checklist.map((c) => (
                <li key={c.dokumen} className="border-t border-line py-3 first:border-t-0">
                  <label className="flex cursor-pointer gap-3">
                    <input type="checkbox" className="peer sr-only" />
                    <span
                      aria-hidden
                      className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-line-strong text-transparent transition-colors peer-checked:border-accent peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-focus"
                    >
                      <Ikon nama="check" ukuran={13} />
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="text-body-s text-ink">{c.dokumen}</span>
                      {c.keterangan && <span className="text-label-s text-ink-3">{c.keterangan}</span>}
                      <Dasar dasar={c.dasar_hukum} />
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="judul-tahapan" className="flex flex-col gap-4">
            <h2 id="judul-tahapan" className="text-h3 text-ink">
              Tahapan layanan
            </h2>
            <ol className="flex flex-col">
              {hasil.tahapan.map((t, i) => (
                <li key={t.nama} className="flex gap-4 border-t border-line py-3 first:border-t-0">
                  <span className="tabular-nums text-data-s text-ink-3">{i + 1}</span>
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="text-body-s text-ink">{t.nama}</span>
                    <Dasar dasar={t.dasar_hukum} />
                  </span>
                  <span className={cn("shrink-0 tabular-nums text-data-s", t.estimasi_hari_kerja === null ? "text-ink-3" : "text-ink")}>
                    {t.estimasi_hari_kerja === null ? <ChipCek /> : `${t.estimasi_hari_kerja} hari kerja`}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <p className="text-label-s text-ink-3">
        Hasil pra-cek adalah indikasi awal dari data simulasi, bukan keputusan perizinan. Pengajuan resmi tetap lewat SIMBG.
      </p>
    </div>
  );
}
