"use client";

import { BATAS_LAPORAN_HARIAN, type CreateReportResponse, type JenisDugaan, type LngLat } from "@indramaju/engine";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { type AreaBuram, deteksiWajah, jadikanJpeg, terapkanBuram } from "@/lib/foto";
import { koordinat } from "@/lib/format";
import { GalatApi, kirim } from "@/lib/klien";
import { idPerangkat, simpanKode } from "@/lib/perangkat";
import { cn } from "@/lib/utils";
import { ChipKasus } from "../app/kasus";
import { KotakGalat } from "../app/keadaan";
import { kelasSekunder, LangkahWizard } from "../app/kontrol";
import { Ikon } from "../ikon";
import { usePeran } from "../peran";
import { PetaPilih } from "../peta/peta-pilih";
import { EditorBuram } from "./editor-buram";
import { KotakGambar } from "../sketsa/kotak-gambar";
import { Lembar } from "../sketsa/lembar";
import { TautanTombol, Tombol } from "../tombol";

// Lapor 3 langkah tanpa login (M5): titik → foto + jenis → kode lacak.

const LANGKAH = ["Titik", "Bukti", "Kode lacak"];

export const JENIS: { nilai: JenisDugaan; label: string }[] = [
  { nilai: "bangunan_dekat_sungai", label: "Bangunan dekat sungai" },
  { nilai: "tanpa_izin", label: "Bangunan tanpa izin" },
  { nilai: "alih_fungsi_sawah", label: "Alih fungsi sawah" },
  { nilai: "relokasi_belum_jelas", label: "Relokasi atau kompensasi belum jelas" },
  { nilai: "pungutan_tidak_resmi", label: "Pungutan tidak resmi" },
  { nilai: "lainnya", label: "Lainnya" },
];

const BATAS_FOTO = 3 * 1024 * 1024;
const BATAS_FOTO_MENTAH = 20 * 1024 * 1024;
const BATAS_DESKRIPSI = 1000;

function titikDariParam(v: string | null): LngLat | null {
  if (!v) return null;
  const [lng, lat] = v.split(",").map(Number);
  return Number.isFinite(lng) && Number.isFinite(lat) ? [lng!, lat!] : null;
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
  const [gps, setGps] = useState<"diam" | "mencari" | "gagal">("diam");
  const inputFoto = useRef<HTMLInputElement>(null);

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

  function lokasiSaya() {
    if (!navigator.geolocation) return setGps("gagal");
    setGps("mencari");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setTitik([p.coords.longitude, p.coords.latitude]);
        setGps("diam");
      },
      () => setGps("gagal"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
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
    <div className="flex flex-col gap-8">
      <LangkahWizard langkah={LANGKAH} aktif={langkah} onPilih={hasil ? undefined : setLangkah} />

      {langkah === 0 && (
        <section aria-labelledby="judul-titik" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-3">
            <h2 id="judul-titik" className="text-h3 text-ink">
              Di mana lokasinya?
            </h2>
            <PetaPilih titik={titik} onPilih={setTitik} />
          </div>
          <div className="flex flex-col gap-4 lg:pt-[52px]">
            <button type="button" onClick={lokasiSaya} disabled={gps === "mencari"} className={cn(kelasSekunder, "w-fit")}>
              <Ikon nama="map-pin" ukuran={16} />
              {gps === "mencari" ? "Mencari lokasi…" : "Pakai lokasi saya"}
            </button>
            {gps === "gagal" && <p className="text-label-s text-[var(--color-status-verifikasi-fg)]">Lokasi tidak bisa dibaca. Pilih di peta saja.</p>}
            {titik && (
              <p className="flex flex-col gap-1 text-body-s text-ink-2">
                Titik terpilih
                <span className="tabular-nums text-data-m text-ink">{koordinat(titik)}</span>
              </p>
            )}
            <Tombol ikon={null} type="button" disabled={!titik} onClick={() => setLangkah(1)} className="h-12 w-fit px-6">
              Lanjut
              <Ikon nama="arrow-right" ukuran={16} />
            </Tombol>
          </div>
        </section>
      )}

      {langkah === 1 && (
        <section aria-labelledby="judul-bukti" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-7">
            <h2 id="judul-bukti" className="text-h3 text-ink">
              Apa yang kamu lihat?
            </h2>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-label-s text-ink-2">Jenis dugaan</legend>
              <div className="flex flex-wrap gap-2">
                {JENIS.map((j) => (
                  <label
                    key={j.nilai}
                    className={cn(
                      "cursor-pointer rounded-sm border px-4 py-2 text-label-m transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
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
                Keterangan (opsional)
              </label>
              <textarea
                id={idDes}
                rows={4}
                maxLength={BATAS_DESKRIPSI}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="mis. Pondasi baru dicor tepat di bibir sungai sejak minggu lalu."
                className="resize-none rounded-md border border-line-strong bg-surface px-3.5 py-3 text-body-m text-ink outline-none placeholder:text-ink-3 focus:border-focus focus:ring-1 focus:ring-focus"
              />
              <p className="text-right tabular-nums text-data-s text-ink-3">
                {deskripsi.length}/{BATAS_DESKRIPSI}
              </p>
              <p className="text-label-s text-ink-3">Jangan tulis nama orang atau data pribadi. Keterangan tampil publik setelah diperiksa.</p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-label-s text-ink-2">Foto (opsional)</p>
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
                capture="environment"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  void pilihFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {galatFoto && <p className="text-label-s text-[var(--color-status-pelanggaran-fg)]">{galatFoto}</p>}
              <p className="text-label-s text-ink-3">
                Metadata lokasi di foto dihapus otomatis. Foto baru tampil publik setelah diperiksa Dinas.
              </p>
            </div>

            {galat && <KotakGalat galat={galat} />}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setLangkah(0)} className={kelasSekunder}>
                <Ikon nama="arrow-left" ukuran={16} />
                Titik
              </button>
              <Tombol ikon={null} type="button" disabled={!jenis || mengirim || memprosesFoto} onClick={() => setKonfirmasi(true)} className="h-11 px-5">
                {mengirim ? "Mengirim…" : "Kirim laporan"}
              </Tombol>
            </div>
            <p className="text-label-s text-ink-3">Tanpa akun. Batas {BATAS_LAPORAN_HARIAN} laporan per perangkat per hari.</p>
          </div>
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
        Foto tidak tampil ke publik sebelum disetujui petugas.
      </Lembar>
    </div>
  );
}

function KodeLacak({ hasil }: { hasil: CreateReportResponse }) {
  const [tersalin, setTersalin] = useState(false);
  const { setPeran } = usePeran();
  return (
    <section aria-labelledby="judul-kode" className="flex max-w-[640px] flex-col gap-6">
      <KotakGambar className="w-40">Mangga matang (K8)</KotakGambar>
      <div className="flex flex-col gap-2">
        <h2 id="judul-kode" className="text-h3 text-ink">
          Laporan tercatat di log publik.
        </h2>
        <p className="text-body-m text-ink-2">Simpan kode ini untuk melacak statusnya. Siapa pun yang punya kode bisa melihat status laporan, tanpa identitas pengirimnya.</p>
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
        <TautanTombol href={`/lacak/${hasil.kode_lacak}`}>Lacak laporan</TautanTombol>
        <Link href="/peta" className={kelasSekunder}>
          Kembali ke peta
        </Link>
      </div>
      <div className="flex flex-col gap-3 rounded-sm border border-line p-5">
        <p className="text-label-m text-ink">Coba sisi instansinya (demo)</p>
        <p className="text-body-s text-ink-2">
          Masuk sebagai Dinas untuk mengambil laporan ini dari antrean, memeriksa fotonya, dan memutuskan tindak lanjut. Setiap langkah tercatat di log audit.
        </p>
        <Link href="/portal" onClick={() => setPeran("dinas")} className={cn(kelasSekunder, "w-fit")}>
          <Ikon nama="user" ukuran={16} />
          Buka portal sebagai Dinas
        </Link>
      </div>
    </section>
  );
}
