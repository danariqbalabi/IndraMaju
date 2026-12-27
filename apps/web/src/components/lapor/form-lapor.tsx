"use client";

import { BATAS_LAPORAN_HARIAN, diIndramayu, type CreateReportResponse, type JenisDugaan, type LngLat } from "@indramaju/engine";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { type AreaBuram, deteksiWajah, jadikanJpeg, terapkanBuram } from "@/lib/foto";
import { koordinat } from "@/lib/format";
import { useGulirLangkah } from "@/lib/gulir";
import { GalatApi, kirim } from "@/lib/klien";
import { idPerangkat, simpanKode } from "@/lib/perangkat";
import { cn } from "@/lib/utils";
import { ChipKasus } from "../app/kasus";
import { KotakGalat } from "../app/keadaan";
import { BilahAksi, kelasSekunder, LangkahWizard } from "../app/kontrol";
import { Ikon } from "../ikon";
import { usePeran } from "../peran";
import { PetaPilih } from "../peta/peta-pilih";
import { EditorBuram } from "./editor-buram";
import { Lembar } from "../ui/lembar";
import { TautanTombol, Tombol } from "../tombol";
import { JALUR_DAUN, JALUR_MANGGA } from "../ui/mangga";

// Lapor 3 langkah tanpa login (M5): titik → foto + jenis → kode lacak.

const LANGKAH = ["Lokasi", "Yang kamu lihat", "Selesai"];

export const JENIS: { nilai: JenisDugaan; label: string }[] = [
  { nilai: "bangunan_dekat_sungai", label: "Bangunan dekat sungai" },
  { nilai: "tanpa_izin", label: "Bangunan tanpa izin" },
  { nilai: "alih_fungsi_sawah", label: "Sawah jadi bangunan" },
  { nilai: "relokasi_belum_jelas", label: "Relokasi atau ganti rugi tidak jelas" },
  { nilai: "pungutan_tidak_resmi", label: "Pungutan liar" },
  { nilai: "lainnya", label: "Lainnya" },
];

const BATAS_FOTO = 3 * 1024 * 1024;
const BATAS_FOTO_MENTAH = 20 * 1024 * 1024;
const BATAS_DESKRIPSI = 1000;

function titikDariParam(v: string | null): LngLat | null {
  if (!v) return null;
  const [lng, lat] = v.split(",").map(Number);
  return Number.isFinite(lng) && Number.isFinite(lat) && diIndramayu([lng!, lat!]) ? [lng!, lat!] : null;
}

export function FormLapor() {
  const sp = useSearchParams();
  const idDes = useId();
  const [langkah, setLangkah] = useState(0);
  const [titik, setTitik] = useState<LngLat | null>(() => titikDariParam(sp.get("titik")));
  const [jenis, setJenis] = useState<JenisDugaan | null>(() => {
    const j = sp.get("jenis");
    return JENIS.some((x) => x.nilai === j) ? (j as JenisDugaan) : null;
  });
  const [deskripsi, setDeskripsi] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [area, setArea] = useState<AreaBuram[]>([]);
  const [galatFoto, setGalatFoto] = useState<string | null>(null);
  const [memprosesFoto, setMemprosesFoto] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [galat, setGalat] = useState<GalatApi | null>(null);
  const [hasil, setHasil] = useState<CreateReportResponse | null>(null);
  const inputFoto = useRef<HTMLInputElement>(null);
  useGulirLangkah(langkah);

  async function pilihFoto(f: File | undefined) {
    setGalatFoto(null);
    if (!f) return;
    if (!f.type.startsWith("image/")) return setGalatFoto("Pilih file foto.");
    if (f.size > BATAS_FOTO_MENTAH) return setGalatFoto("Foto terlalu besar. Maksimal 20 MB.");
    setMemprosesFoto(true);
    try {
      const jpeg = await jadikanJpeg(f, BATAS_FOTO);
      setArea(await deteksiWajah(jpeg));
      setFoto(jpeg);
    } catch {
      setGalatFoto("Foto ini tidak bisa dibaca browser. Coba foto lain atau ambil ulang dengan kamera.");
    } finally {
      setMemprosesFoto(false);
    }
  }

  async function kirimLaporan() {
    if (!titik || !jenis) return;
    setMengirim(true);
    setGalat(null);
    const f = new FormData();
    f.set("titik", JSON.stringify(titik));
    f.set("jenis", jenis);
    f.set("deskripsi", deskripsi.trim());
    f.set("device_id", idPerangkat());
    try {
      if (foto) f.set("foto", await terapkanBuram(foto, area, BATAS_FOTO));
      const r = await kirim<CreateReportResponse>("/api/reports", f);
      simpanKode(r.kode_lacak);
      setHasil(r);
      setLangkah(2);
    } catch (e) {
      setGalat(e instanceof GalatApi ? e : new GalatApi(0, "galat", "Laporan gagal dikirim."));
    } finally {
      setMengirim(false);
    }
  }

  return (
    <div className="flex scroll-mt-24 flex-col gap-8">
      <LangkahWizard langkah={LANGKAH} aktif={langkah} onPilih={hasil ? undefined : setLangkah} />

      {langkah === 0 && (
        <section aria-labelledby="judul-titik" className="flex flex-col gap-5">
          <h2 id="judul-titik" className="text-h3 text-ink">
            Di mana lokasinya?
          </h2>
          <PetaPilih titik={titik} onPilih={setTitik} />
          <BilahAksi
            ket={
              titik ? (
                <>
                  Titik terpilih <span className="tabular-nums text-ink">{koordinat(titik)}</span>
                </>
              ) : (
                "Belum ada titik. Ketuk peta, cari alamat, atau pakai lokasimu."
              )
            }
          >
            <Tombol disabled={!titik} onClick={() => setLangkah(1)} className="h-12 px-7">
              Lanjut
            </Tombol>
          </BilahAksi>
        </section>
      )}

      {langkah === 1 && (
        <section aria-labelledby="judul-bukti" className="flex flex-col gap-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
          <div className="flex flex-col gap-7">
            <h2 id="judul-bukti" className="text-h3 text-ink">
              Apa yang kamu lihat?
            </h2>

            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Jenis</legend>
              <div className="flex flex-wrap gap-2">
                {JENIS.map((j) => (
                  <label
                    key={j.nilai}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center rounded-sm border px-4 py-2 text-label-m transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                      jenis === j.nilai ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink hover:border-ink-3",
                    )}
                  >
                    <input type="radio" name="jenis" value={j.nilai} className="sr-only" checked={jenis === j.nilai} onChange={() => setJenis(j.nilai)} />
                    {j.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={idDes} className="text-label-s text-ink-2">
                Ceritakan singkat (boleh kosong)
              </label>
              <textarea
                id={idDes}
                rows={4}
                maxLength={BATAS_DESKRIPSI}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Contoh: pondasi baru dicor persis di pinggir sungai sejak minggu lalu."
                className="resize-none rounded-md border border-line-strong bg-surface px-3.5 py-3 text-body-m text-ink outline-none placeholder:text-ink-3 focus:border-focus focus:ring-1 focus:ring-focus"
              />
              <p className="flex justify-between gap-4 text-label-s font-normal text-ink-3">
                <span>Jangan tulis nama orang. Ceritamu baru tampil setelah diperiksa.</span>
                {deskripsi.length > BATAS_DESKRIPSI * 0.7 && (
                  <span className="tabular-nums">
                    {deskripsi.length}/{BATAS_DESKRIPSI}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-label-s text-ink-2">Foto (boleh kosong)</p>
              {foto ? (
                <>
                  <EditorBuram foto={foto} area={area} onUbah={setArea} />
                  <p className="text-label-s text-ink-2">
                    {area.some((a) => a.otomatis)
                      ? `${area.filter((a) => a.otomatis).length} wajah diburamkan otomatis (kotak putus-putus). Seret di foto kalau masih ada wajah atau pelat nomor yang kelihatan.`
                      : "Seret di foto untuk memburamkan wajah, pelat nomor, atau nomor rumah."}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <button
                      type="button"
                      onClick={() => inputFoto.current?.click()}
                      className="text-label-s text-ink-3 underline underline-offset-2 hover:text-ink"
                    >
                      Ganti foto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFoto(null);
                        setArea([]);
                      }}
                      className="text-label-s text-ink-3 underline underline-offset-2 hover:text-ink"
                    >
                      Hapus foto
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => inputFoto.current?.click()}
                  disabled={memprosesFoto}
                  className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-sm border border-dashed border-line-strong text-ink-2 transition-colors hover:border-ink-3"
                >
                  {memprosesFoto ? (
                    <span className="text-label-m text-ink-3">Menyiapkan foto…</span>
                  ) : (
                    <span className="flex flex-col items-center gap-2 text-label-m">
                      <Ikon nama="camera" ukuran={24} />
                      Ambil atau pilih foto
                    </span>
                  )}
                </button>
              )}
              <input
                ref={inputFoto}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  void pilihFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {galatFoto && <p className="text-label-s text-[var(--color-status-pelanggaran-fg)]">{galatFoto}</p>}
              <p className="text-label-s text-ink-3">
                Wajah diburamkan otomatis, data lokasi di foto dihapus. Fotonya baru tampil setelah diperiksa dinas.
              </p>
            </div>

          </div>
          </div>
          {galat && <KotakGalat galat={galat} />}
          <BilahAksi ket={jenis ? `Tanpa akun. Paling banyak ${BATAS_LAPORAN_HARIAN} laporan sehari dari satu perangkat.` : "Pilih dulu apa yang kamu lihat."}>
            <button type="button" onClick={() => setLangkah(0)} className={cn(kelasSekunder, "h-12")}>
              Kembali
            </button>
            <Tombol ikon={null} disabled={!jenis || mengirim || memprosesFoto} onClick={() => setKonfirmasi(true)} className="h-12 px-7">
              {mengirim ? "Mengirim…" : "Kirim laporan"}
            </Tombol>
          </BilahAksi>
        </section>
      )}

      {langkah === 2 && hasil && <KodeLacak hasil={hasil} />}
      <Lembar
        buka={konfirmasi}
        onTutup={() => setKonfirmasi(false)}
        judul="Kirim laporan ini?"
        batal="Periksa lagi"
        lanjut="Kirim laporan"
        onLanjut={kirimLaporan}
      >
        {foto || deskripsi.trim()
          ? `${foto && deskripsi.trim() ? "Foto dan ceritamu" : foto ? "Fotomu" : "Ceritamu"} baru tampil ke umum setelah diperiksa petugas.`
          : "Lokasi dan jenis laporannya langsung tampil di peta. Namamu tidak dicatat."}
      </Lembar>
    </div>
  );
}

/** Mangga matang dari hijau ke kuning: laporan sudah diterima. */
function ManggaMatang() {
  return (
    <svg aria-hidden viewBox="0 0 30 38" width="66" height="84">
      <path d={JALUR_MANGGA} fill="var(--color-accent-default)" className="mangga-matang" />
      <path d={JALUR_DAUN} fill="var(--daun)" />
      <path d="M9.500 22.500l4 4 7-8" fill="none" stroke="var(--color-bg-canvas)" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function KodeLacak({ hasil }: { hasil: CreateReportResponse }) {
  const [tersalin, setTersalin] = useState(false);
  const { setPeran } = usePeran();
  return (
    <section aria-labelledby="judul-kode" className="flex max-w-[640px] flex-col gap-6">
      <ManggaMatang />
      <div className="flex flex-col gap-2">
        <h2 id="judul-kode" className="judul text-h2 text-ink">
          Laporanmu sudah masuk.
        </h2>
        <p className="text-body-m text-ink-2">Simpan kode ini buat mengecek kelanjutannya. Namamu tidak tercatat di mana pun.</p>
      </div>
      <div className="kotak flex flex-wrap items-center justify-between gap-4 rounded-sm px-6 py-5">
          <span className="tabular-nums text-[32px] leading-none font-medium tracking-[0.04em] text-ink sm:text-[40px]">{hasil.kode_lacak}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(hasil.kode_lacak).then(() => setTersalin(true));
            }}
            className={kelasSekunder}
          >
            <Ikon nama={tersalin ? "check" : "copy"} ukuran={16} />
            {tersalin ? "Tersalin" : "Salin"}
          </button>
        </div>
      <div className="flex items-center gap-3 text-body-s text-ink-2">
        Status sekarang <ChipKasus status={hasil.status} />
      </div>
      <div className="flex flex-wrap gap-2">
        <TautanTombol href={`/lacak/${hasil.kode_lacak}`}>Lihat laporanku</TautanTombol>
        <Link href="/peta" className={kelasSekunder}>
          Kembali ke peta
        </Link>
      </div>
      <div className="flex flex-col gap-3 rounded-sm border border-line p-5">
        <p className="text-label-m text-ink">Penasaran apa yang dilihat dinas?</p>
        <p className="text-body-s text-ink-2">
          Ini demo, jadi kamu boleh coba jadi petugas: periksa laporan ini, lalu putuskan.
        </p>
        <Link href="/portal" onClick={() => setPeran("dinas")} className={cn(kelasSekunder, "w-fit")}>
          <Ikon nama="user" ukuran={16} />
          Coba jadi petugas dinas
        </Link>
      </div>
    </section>
  );
}
