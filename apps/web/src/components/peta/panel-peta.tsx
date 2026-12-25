"use client";

import {
  LABEL_PERAN_HAK_JAWAB,
  LABEL_STATUS_KEPATUHAN,
  luasM2,
  type CheckResult,
  type LngLat,
  type Peran,
  type Polygon,
  type Project,
  type ProjectDetail,
} from "@indramaju/engine";
import Link from "next/link";
import { angka, koordinat, tanggal } from "@/lib/format";
import type { Permintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { HasilCek } from "../app/hasil-cek";
import { ChipKasus, HitungMundurSLA, RiwayatStatus } from "../app/kasus";
import { Kerangka, Kosong, KotakGalat, Memuat } from "../app/keadaan";
import { Field } from "../field";
import { Ikon } from "../ikon";
import { StatusPin } from "../status";
import { PilButton } from "../ui/liquid-glass-button";
import { CariTempat, type HasilTempat } from "./cari-tempat";

// Isi panel kiri peta: awal (cari + daftar proyek), titik bebas, dan detail proyek.

const tautanSekunder =
  "inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-label-m text-ink transition-colors hover:border-ink-3";

function Tutup({ onTutup, label = "Semua proyek" }: { onTutup: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onTutup}
      className="-ml-1 inline-flex w-fit items-center gap-1.5 rounded-full px-1 py-1 text-label-m text-ink-2 hover:text-ink"
    >
      <Ikon nama="arrow-left" ukuran={16} />
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */

export function PanelAwal({
  daftar,
  cariAwal,
  onCari,
  onPilihProyek,
}: {
  daftar: Permintaan<Project[]>;
  cariAwal: string;
  onCari: (h: HasilTempat) => void;
  onPilihProyek: (id: string) => void;
}) {
  const ada = daftar.data?.some((p) => p.id === "proyek-a");
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[26px] leading-[1.1] font-medium tracking-[-0.025em] text-ink">Peta audit</h2>
        <p className="text-body-m text-pretty text-ink-2">Klik titik mana pun di peta untuk mengecek sawah lindung, sempadan sungai, sempadan pantai, dan KDB-nya.</p>
      </div>
      <CariTempat awal={cariAwal} onPilih={onCari} />
      {ada && (
        <PilButton type="button" onClick={() => onPilihProyek("proyek-a")} className="h-11 w-fit px-5">
          Coba kasus sampel
          <Ikon nama="arrow-right" ukuran={16} />
        </PilButton>
      )}

      <section aria-labelledby="judul-proyek" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h3 id="judul-proyek" className="text-label-m text-ink">
            Proyek terpantau
          </h3>
          {daftar.data && <span className="tabular-nums text-data-s text-ink-3">{daftar.data.length}</span>}
        </div>
        {daftar.memuat && <Kerangka baris={4} className="py-2" />}
        {daftar.galat && <KotakGalat galat={daftar.galat} ulangi={daftar.ulangi} />}
        {daftar.data && daftar.data.length === 0 && <Kosong judul="Belum ada proyek di basis data." />}
        {daftar.data && daftar.data.length > 0 && (
          <ul className="-mx-2 flex flex-col">
            {[...daftar.data]
              .sort((a, b) => b.skor - a.skor)
              .map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onPilihProyek(p.id)}
                    className="flex w-full items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors hover:bg-[color-mix(in_oklab,var(--color-text-primary)_6%,transparent)]"
                  >
                    <StatusPin status={p.status_kasus === "selesai" ? "selesai" : p.status_kepatuhan} className="shrink-0 scale-90" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-label-m text-ink">{p.nama_fiktif}</span>
                      <span className="truncate text-label-s text-ink-3">
                        {p.kecamatan} · {LABEL_STATUS_KEPATUHAN[p.status_kepatuhan]}
                      </span>
                    </span>
                    <span className="tabular-nums text-data-s text-ink-2">{angka(p.skor)}</span>
                  </button>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export type KeadaanGambar = {
  simpul: LngLat[] | null;
  mulai: () => void;
  selesai: () => void;
  urungkan: () => void;
  batal: () => void;
};

export function PanelTitik({
  titik,
  hasil,
  galatData,
  tapak,
  luasLahan,
  setLuasLahan,
  hapusTapak,
  gambar,
  onTutup,
}: {
  titik: LngLat;
  hasil: CheckResult | null;
  galatData: string | null;
  tapak: Polygon | null;
  luasLahan: string;
  setLuasLahan: (v: string) => void;
  hapusTapak: () => void;
  gambar: KeadaanGambar;
  onTutup: () => void;
}) {
  const qs = `titik=${titik[0].toFixed(6)},${titik[1].toFixed(6)}`;
  const luas = Number(luasLahan.replace(",", "."));
  const luasTapak = tapak ? luasM2(tapak) : null;
  const luasTerlaluKecil = tapak && luasTapak !== null && luas > 0 && luas < luasTapak;

  return (
    <div className="flex flex-col gap-6">
      <Tutup onTutup={onTutup} label="Tutup" />
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px] leading-[1.2] font-medium tracking-[-0.02em] text-ink">Titik yang kamu pilih</h2>
        <p className="tabular-nums text-data-s text-ink-3">{koordinat(titik)}</p>
      </div>

      {galatData && <KotakGalat galat={galatData} />}
      {!hasil && !galatData && <Memuat label="Menghitung pemeriksaan" />}
      {hasil && <HasilCek hasil={hasil} />}

      {/* KDB butuh tapak bangunan */}
      <section aria-labelledby="judul-tapak" className="flex flex-col gap-3 rounded-[18px] border border-line p-4">
        <h3 id="judul-tapak" className="text-label-m text-ink">
          Tapak bangunan
        </h3>
        {!tapak && !gambar.simpul && (
          <>
            <p className="text-body-s text-ink-2">Gambar sudut-sudut bangunan di atas citra satelit untuk menghitung KDB terukur.</p>
            <button type="button" onClick={gambar.mulai} className={cn(tautanSekunder, "w-fit")}>
              <Ikon nama="pena" ukuran={16} />
              Gambar tapak
            </button>
          </>
        )}
        {gambar.simpul && (
          <>
            <p className="text-body-s text-ink-2" aria-live="polite">
              Klik sudut bangunan di peta satu per satu.{" "}
              <span className="tabular-nums text-ink">{gambar.simpul.length}</span> titik
              {gambar.simpul.length < 3 ? `, perlu ${3 - gambar.simpul.length} lagi.` : "."}
            </p>
            <div className="flex flex-wrap gap-2">
              <PilButton type="button" onClick={gambar.selesai} disabled={gambar.simpul.length < 3} className="h-10 px-4">
                Selesai
              </PilButton>
              <button type="button" onClick={gambar.urungkan} disabled={!gambar.simpul.length} className={cn(tautanSekunder, "disabled:opacity-40")}>
                Urungkan
              </button>
              <button type="button" onClick={gambar.batal} className="px-3 text-label-m text-ink-2 hover:text-ink">
                Batal
              </button>
            </div>
          </>
        )}
        {tapak && (
          <>
            <p className="flex items-baseline justify-between text-body-s text-ink-2">
              Luas tapak <span className="tabular-nums text-data-m text-ink">{angka(luasTapak, 0)} m²</span>
            </p>
            <Field
              label="Luas lahan"
              satuan="m²"
              inputMode="decimal"
              placeholder="mis. 1000"
              value={luasLahan}
              onChange={(e) => setLuasLahan(e.target.value)}
              galat={!!luasTerlaluKecil}
              catatan={luasTerlaluKecil ? "Luas lahan lebih kecil dari luas tapak. Periksa lagi." : "Dari sertifikat atau dokumen tanah."}
            />
            <button type="button" onClick={hapusTapak} className="w-fit text-label-s text-ink-3 underline underline-offset-2 hover:text-ink">
              Hapus tapak
            </button>
          </>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href={`/lapor?${qs}`} className={tautanSekunder}>
          <Ikon nama="camera" ukuran={16} />
          Laporkan di sini
        </Link>
        <Link href={`/pra-cek?${qs}`} className={tautanSekunder}>
          <Ikon nama="calc" ukuran={16} />
          Pra-cek rencana
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export const NAMA_DOKUMEN: Record<string, string> = {
  pbg_sah: "PBG sah",
  bukti_hunian: "Bukti hunian lama",
  kajian_drainase: "Kajian drainase",
  surat_teguran: "Surat teguran",
  revisi: "Revisi rencana",
  lainnya: "Dokumen lain",
};

export function PanelProyek({
  proyek,
  detail,
  hasil,
  peran,
  onTutup,
}: {
  proyek: Project | undefined;
  detail: Permintaan<ProjectDetail>;
  hasil: CheckResult | null;
  peran: Peran;
  onTutup: () => void;
}) {
  const p = detail.data ?? proyek;
  const d = detail.data;
  return (
    <div className="flex flex-col gap-6">
      <Tutup onTutup={onTutup} />
      {!p && detail.memuat && <Memuat />}
      {detail.galat && <KotakGalat galat={detail.galat} ulangi={detail.ulangi} />}
      {p && (
        <>
          <div className="flex flex-col gap-2">
            <h2 className="text-[22px] leading-[1.2] font-medium tracking-[-0.02em] text-ink">{p.nama_fiktif}</h2>
            <p className="text-label-s text-ink-3">
              Kec. {p.kecamatan} · <span className="tabular-nums">{koordinat(p.titik)}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <ChipKasus status={p.status_kasus} />
              {p.sla_deadline && p.status_kasus === "verifikasi_dinas" && <HitungMundurSLA tenggat={p.sla_deadline} />}
            </div>
          </div>

          {!d && detail.memuat && <Memuat label="Memuat detail proyek" />}
          {hasil && (
            <>
              <HasilCek hasil={hasil} />
              {hasil.status !== p.status_kepatuhan && (
                <p className="text-body-s text-ink-3">
                  Status tersimpan: {LABEL_STATUS_KEPATUHAN[p.status_kepatuhan]}. Yang di atas dihitung ulang di browser dari data
                  terbuka.
                </p>
              )}
            </>
          )}

          {d && (
            <section aria-labelledby="judul-pbg" className="flex flex-col gap-2">
              <h3 id="judul-pbg" className="text-label-m text-ink">
                Persetujuan Bangunan Gedung
              </h3>
              {d.pbg ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-body-s">
                  <dt className="text-ink-3">Nomor</dt>
                  <dd className="tabular-nums text-data-s text-ink">{d.pbg.nomor_pbg}</dd>
                  <dt className="text-ink-3">Fungsi</dt>
                  <dd className="text-ink capitalize">{d.pbg.fungsi}</dd>
                  <dt className="text-ink-3">KDB di izin</dt>
                  <dd className="tabular-nums text-data-s text-ink">{angka(d.pbg.kdb_izin)}%</dd>
                  <dt className="text-ink-3">Terbit</dt>
                  <dd className="text-ink">
                    {tanggal(d.pbg.tanggal_terbit)} · {d.pbg.status_aktif ? "aktif" : "tidak aktif"}
                  </dd>
                </dl>
              ) : (
                <p className="text-body-s text-ink-2">Tidak ditemukan di registri PBG.</p>
              )}
            </section>
          )}

          {d && d.hak_jawab.length > 0 && (
            <section aria-labelledby="judul-hak" className="flex flex-col gap-3">
              <h3 id="judul-hak" className="text-label-m text-ink">
                Hak jawab
              </h3>
              <ul className="flex flex-col gap-3">
                {d.hak_jawab.map((h) => (
                  <li key={h.id} className="flex flex-col gap-1 rounded-[14px] border border-line p-3.5">
                    <p className="flex flex-wrap items-center justify-between gap-2 text-label-s text-ink-3">
                      <span className="text-label-m text-ink">{NAMA_DOKUMEN[h.jenis_dokumen]}</span>
                      <span>
                        {LABEL_PERAN_HAK_JAWAB[h.peran]} · {tanggal(h.created_at)}
                      </span>
                    </p>
                    <p className="text-body-s text-ink-2">{h.ringkasan}</p>
                    {h.dokumen_tertutup && <p className="text-label-s text-ink-3">Dokumen dilampirkan, tidak ditampilkan karena bisa memuat data pribadi.</p>}
                    {h.dokumen_url && (
                      <a href={h.dokumen_url} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 text-label-s text-accent-ink hover:underline">
                        Lihat dokumen <Ikon nama="external" ukuran={12} />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {d && d.riwayat.length > 0 && (
            <section aria-labelledby="judul-riwayat" className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <h3 id="judul-riwayat" className="text-label-m text-ink">
                  Riwayat status
                </h3>
                <Link href="/integritas" className="text-label-s text-accent-ink hover:underline">
                  Cek integritas log
                </Link>
              </div>
              <RiwayatStatus entri={d.riwayat} />
            </section>
          )}

          <div className="flex flex-wrap gap-2">
            <Link href={`/simulator?proyek=${p.id}`} className={tautanSekunder}>
              <Ikon nama="sawah" ukuran={16} />
              Simulasikan dampak
            </Link>
            <Link href={`/lapor?titik=${p.titik[0]},${p.titik[1]}`} className={tautanSekunder}>
              <Ikon nama="camera" ukuran={16} />
              Laporkan
            </Link>
            <Link href={`/portal?proyek=${p.id}`} className={tautanSekunder}>
              <Ikon nama="upload" ukuran={16} />
              {peran === "dinas" || peran === "pengembang" ? "Beri hak jawab" : "Ini rumah saya, beri hak jawab"}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
