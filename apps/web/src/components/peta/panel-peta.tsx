"use client";

import {
  LABEL_PERAN_HAK_JAWAB,
  jarakTitik,
  luasM2,
  posisiTitik,
  type CheckResult,
  type LngLat,
  type Peran,
  type Polygon,
  type CoastCollection,
  type Project,
  type ProjectDetail,
} from "@indramaju/engine";
import Link from "next/link";
import { NAMA_KEPATUHAN } from "@/lib/bahasa";
import { angka, koordinat, tanggal } from "@/lib/format";
import type { Permintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { HasilCek, zonaDiketahui } from "../app/hasil-cek";
import { ChipKasus, HitungMundurSLA, RiwayatStatus } from "../app/kasus";
import { Kerangka, Kosong, KotakGalat, Memuat } from "../app/keadaan";
import { Field } from "../field";
import { Ikon } from "../ikon";
import { StatusPin } from "../status";
import { kelasTombol, Tombol } from "../tombol";
import type { HasilTempat } from "@/lib/cari-tempat";
import { CariTempat } from "./cari-tempat";
import { DiLuar } from "./di-luar";

// Isi panel kiri peta: awal (cari + daftar proyek), titik bebas, dan detail proyek.

const tautanSekunder =
  "inline-flex h-10 items-center gap-2 kaca rounded-full px-4 text-label-m text-ink transition-[filter] hover:brightness-125";

/* ------------------------------------------------------------------ */

export function PanelAwal({
  daftar,
  cariAwal,
  pesanCari,
  onCari,
  onPilihProyek,
}: {
  daftar: Permintaan<Project[]>;
  cariAwal: string;
  /** pencarian dari beranda yang tidak berhasil */
  pesanCari: string | null;
  onCari: (h: HasilTempat) => void;
  onPilihProyek: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="judul text-[27px] leading-[1.14] tracking-[-0.02em] text-balance text-ink">Cek tanah</h2>
        <p className="text-body-s text-ink-2">Ketik nama desa atau jalan, atau ketuk langsung di peta.</p>
      </div>
      <div className="flex flex-col gap-3">
        <CariTempat awal={cariAwal} onPilih={onCari} />
        {pesanCari && (
          <p role="alert" className="flex items-start gap-2.5 rounded-sm border border-line-strong p-3.5 text-body-s text-ink">
            <Ikon nama="info" ukuran={16} className="mt-0.5 shrink-0 text-ink-3" />
            <span>
              <span className="font-medium">“{cariAwal}”</span>: {pesanCari}
            </span>
          </p>
        )}
      </div>

      <section aria-labelledby="judul-proyek" className="flex flex-col gap-2">
        <h3 id="judul-proyek" className="text-label-m text-ink">
          Contoh bangunan yang sudah dicek
        </h3>
        {daftar.memuat && <Kerangka baris={4} className="py-2" />}
        {daftar.galat && <KotakGalat galat={daftar.galat} ulangi={daftar.ulangi} />}
        {daftar.data && daftar.data.length === 0 && <Kosong judul="Belum ada proyek yang dicek." />}
        {daftar.data && daftar.data.length > 0 && (
          <ul className="-mx-2 flex flex-col">
            {[...daftar.data]
              .sort((a, b) => b.skor - a.skor)
              .map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onPilihProyek(p.id)}
                    className="flex w-full items-center gap-3 rounded-sm px-2 py-2.5 text-left transition-colors hover:bg-[color-mix(in_oklab,var(--color-text-primary)_6%,transparent)]"
                  >
                    <StatusPin status={p.status_kasus === "selesai" ? "selesai" : p.status_kepatuhan} className="shrink-0 scale-90" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-label-m text-pretty text-ink">{p.nama_fiktif}</span>
                      <span className="truncate text-label-s text-ink-3">
                        {p.status_kasus === "selesai" ? "Kasus selesai" : NAMA_KEPATUHAN[p.status_kepatuhan]}, Kec. {p.kecamatan}
                      </span>
                    </span>
                    <Ikon nama="chevron-right" ukuran={16} className="shrink-0 text-ink-3" />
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

/** Jenis lahannya belum ada di data: bilang terus terang, lalu kasih dua jalan keluar. */
function BelumTerpetakan({ titik, contoh, onContoh }: { titik: LngLat; contoh: Project[]; onContoh: (id: string) => void }) {
  const dekat = contoh.map((p) => ({ p, km: jarakTitik(titik, p.titik) / 1000 })).sort((a, b) => a.km - b.km)[0];
  return (
    <section aria-labelledby="judul-belum" className="flex flex-col gap-3 rounded-sm border border-line-strong p-4">
      <h3 id="judul-belum" className="text-label-m text-ink">
        Kenapa belum pasti?
      </h3>
      <p className="text-body-s text-ink-2">
        Peta sawah lindung di aplikasi ini masih contoh dan baru mencakup sebagian Kota Indramayu, Juntinyuat, dan Kandanghaur. Untuk lokasi ini, cek peta resmi pemerintah atau tanya DPUPR.
      </p>
      <div className="flex flex-wrap gap-2">
        {dekat && (
          <button type="button" onClick={() => onContoh(dekat.p.id)} className={tautanSekunder}>
            <Ikon nama="map-pin" ukuran={16} />
            Lihat contoh terdekat ({angka(dekat.km, dekat.km < 10 ? 1 : 0)} km)
          </button>
        )}
        <a href="https://gistaru.atrbpn.go.id/rdtrinteraktif/" target="_blank" rel="noreferrer" className={tautanSekunder}>
          Peta resmi (GISTARU)
          <Ikon nama="external" ukuran={14} />
        </a>
      </div>
    </section>
  );
}

export function PanelTitik({
  titik,
  nama,
  pantai,
  contoh,
  onContoh,
  hasil,
  galatData,
  tapak,
  luasLahan,
  setLuasLahan,
  hapusTapak,
  gambar,
}: {
  titik: LngLat;
  /** nama tempat bila datang dari pencarian */
  nama: string | null;
  pantai: CoastCollection | null;
  contoh: Project[];
  onContoh: (id: string) => void;
  hasil: CheckResult | null;
  galatData: string | null;
  tapak: Polygon | null;
  luasLahan: string;
  setLuasLahan: (v: string) => void;
  hapusTapak: () => void;
  gambar: KeadaanGambar;
}) {
  const qs = `titik=${titik[0].toFixed(6)},${titik[1].toFixed(6)}`;
  const luas = Number(luasLahan.replace(",", "."));
  const luasTapak = tapak ? luasM2(tapak) : null;
  const luasTerlaluKecil = tapak && luasTapak !== null && luas > 0 && luas < luasTapak;
  const posisi = pantai ? posisiTitik(titik, pantai) : "dalam";

  if (posisi !== "dalam")
    return (
      <div className="flex flex-col gap-5">
        <p className="tabular-nums text-data-s text-ink-3">{koordinat(titik)}</p>
        <DiLuar posisi={posisi} />
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className={nama ? "text-[17px] leading-[1.35] font-medium text-ink" : "text-label-m text-ink-2"}>{nama ?? "Titik pilihanmu"}</h2>
        <p className="tabular-nums text-data-s text-ink-3">{koordinat(titik)}</p>
      </div>

      {galatData && <KotakGalat galat={galatData} />}
      {!hasil && !galatData && <Memuat label="Menghitung pemeriksaan" />}
      {hasil && <HasilCek hasil={hasil} />}
      {hasil && !zonaDiketahui(hasil) && <BelumTerpetakan titik={titik} contoh={contoh} onContoh={onContoh} />}

      {/* KDB butuh tapak bangunan */}
      <section aria-labelledby="judul-tapak" className="flex flex-col gap-3 rounded-sm border border-line p-4">
        <h3 id="judul-tapak" className="text-label-m text-ink">
          Sudah ada bangunannya?
        </h3>
        {!tapak && !gambar.simpul && (
          <>
            <p className="text-body-s text-ink-2">Tandai sudut-sudutnya di foto satelit. Nanti dihitung apakah bangunannya kebesaran untuk lahannya.</p>
            <button type="button" onClick={gambar.mulai} className={cn(tautanSekunder, "w-fit")}>
              <Ikon nama="pena" ukuran={16} />
              Tandai bangunan
            </button>
          </>
        )}
        {gambar.simpul && (
          <>
            <p className="text-body-s text-ink-2" aria-live="polite">
              Ketuk sudut bangunan di peta satu per satu.{" "}
              <span className="tabular-nums text-ink">{gambar.simpul.length}</span> titik
              {gambar.simpul.length < 3 ? `, perlu ${3 - gambar.simpul.length} lagi.` : "."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Tombol ikon={null} type="button" onClick={gambar.selesai} disabled={gambar.simpul.length < 3} className="h-10 px-4">
                Selesai
              </Tombol>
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
              Luas bangunan <span className="tabular-nums text-data-m text-ink">{angka(luasTapak, 0)} m²</span>
            </p>
            <Field
              label="Luas lahan"
              satuan="m²"
              inputMode="decimal"
              placeholder="mis. 1000"
              value={luasLahan}
              onChange={(e) => setLuasLahan(e.target.value)}
              galat={!!luasTerlaluKecil}
              catatan={luasTerlaluKecil ? "Lahannya lebih kecil dari bangunannya. Periksa lagi." : "Lihat di sertifikat tanah."}
            />
            <button type="button" onClick={hapusTapak} className="w-fit text-label-s text-ink-3 underline underline-offset-2 hover:text-ink">
              Hapus tanda
            </button>
          </>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href={`/lapor?${qs}`} className={tautanSekunder}>
          <Ikon nama="camera" ukuran={16} />
          Laporkan
        </Link>
        <Link href={`/pra-cek?${qs}`} className={kelasTombol("primary", "order-first h-10 px-4")}>
          Cek syarat izin di sini
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export const NAMA_DOKUMEN: Record<string, string> = {
  pbg_sah: "Izin bangunan (PBG)",
  bukti_hunian: "Bukti sudah lama tinggal",
  kajian_drainase: "Kajian saluran air",
  surat_teguran: "Surat teguran",
  revisi: "Revisi rencana",
  lainnya: "Dokumen lain",
};

export function PanelProyek({
  proyek,
  detail,
  hasil,
  peran,
}: {
  proyek: Project | undefined;
  detail: Permintaan<ProjectDetail>;
  hasil: CheckResult | null;
  peran: Peran;
}) {
  const p = detail.data ?? proyek;
  const d = detail.data;
  // tombol utamanya mengikuti kasusnya: hitung sawah hanya masuk akal di sawah, dan melapor lebih berguna buat warga
  const sawah = hasil?.pemeriksaan.some((x) => x.jenis === "zona" && x.aturan_keras) ?? false;
  const didampingi = hasil?.pendampingan ?? false;
  const utama = kelasTombol("primary", "order-first h-10 px-4");
  return (
    <div className="flex flex-col gap-6">
      {!p && detail.memuat && <Memuat />}
      {detail.galat && <KotakGalat galat={detail.galat} ulangi={detail.ulangi} />}
      {p && (
        <>
          <div className="flex flex-col gap-2">
            <h2 className="text-[17px] leading-[1.35] font-medium text-ink">{p.nama_fiktif}</h2>
            <p className="text-label-s text-ink-3">Kec. {p.kecamatan}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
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
                  Yang tersimpan di server: {NAMA_KEPATUHAN[p.status_kepatuhan]}. Yang di atas baru saja dihitung ulang di perangkatmu.
                </p>
              )}
            </>
          )}

          <div className="flex flex-wrap gap-2">
            {sawah && (
              <Link href="/simulator" className={cn(tautanSekunder, "order-last")}>
                <Ikon nama="sawah" ukuran={16} />
                Hitung sawah yang hilang
              </Link>
            )}
            {!sawah && !didampingi && (
              <Link href={`/pra-cek?titik=${p.titik[0]},${p.titik[1]}`} className={utama}>
                Cek syarat izin di sini
              </Link>
            )}
            <Link href={`/lapor?titik=${p.titik[0]},${p.titik[1]}`} className={sawah && !didampingi ? utama : tautanSekunder}>
              <Ikon nama="camera" ukuran={16} />
              Laporkan
            </Link>
            <Link href={`/portal?proyek=${p.id}`} className={didampingi ? utama : tautanSekunder}>
              <Ikon nama="pena" ukuran={16} />
              {peran === "dinas" || peran === "pengembang" ? "Kirim jawaban" : "Ini rumah saya"}
            </Link>
          </div>

          {d && (
            <section aria-labelledby="judul-pbg" className="flex flex-col gap-2">
              <h3 id="judul-pbg" className="text-label-m text-ink">
                Izin bangunannya (PBG)
              </h3>
              {d.pbg ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-body-s">
                  <dt className="text-ink-3">Nomor</dt>
                  <dd className="tabular-nums text-ink">{d.pbg.nomor_pbg}</dd>
                  <dt className="text-ink-3">Fungsi</dt>
                  <dd className="text-ink capitalize">{d.pbg.fungsi}</dd>
                  <dt className="text-ink-3">Luas di izin</dt>
                  <dd className="tabular-nums text-ink">{angka(d.pbg.kdb_izin)}% dari lahan</dd>
                  <dt className="text-ink-3">Terbit</dt>
                  <dd className="text-ink">
                    {tanggal(d.pbg.tanggal_terbit)}, {d.pbg.status_aktif ? "masih berlaku" : "tidak berlaku"}
                  </dd>
                </dl>
              ) : (
                <p className="text-body-s text-ink-2">Tidak ada izin yang tercatat.</p>
              )}
            </section>
          )}

          {d && d.hak_jawab.length > 0 && (
            <section aria-labelledby="judul-hak" className="flex flex-col gap-3">
              <h3 id="judul-hak" className="text-label-m text-ink">
                Jawaban mereka
              </h3>
              <ul className="flex flex-col gap-3">
                {d.hak_jawab.map((h) => (
                  <li key={h.id} className="flex flex-col gap-1 rounded-sm border border-line p-3.5">
                    <p className="flex flex-wrap items-center justify-between gap-2 text-label-s text-ink-3">
                      <span className="text-label-m text-ink">{NAMA_DOKUMEN[h.jenis_dokumen]}</span>
                      <span>
                        {LABEL_PERAN_HAK_JAWAB[h.peran]}, {tanggal(h.created_at)}
                      </span>
                    </p>
                    <p className="text-body-s text-ink-2">{h.ringkasan}</p>
                    {h.dokumen_tertutup && <p className="text-label-s text-ink-3">Ada dokumennya, tapi tidak dibuka untuk umum karena bisa berisi data pribadi.</p>}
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
                  Perjalanan kasusnya
                </h3>
                <Link href="/integritas" className="text-label-s text-accent-ink hover:underline">
                  Catatannya asli?
                </Link>
              </div>
              <RiwayatStatus entri={d.riwayat} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
