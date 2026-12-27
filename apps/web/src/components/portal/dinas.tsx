"use client";

import { SLA_HARI_KERJA } from "@indramaju/engine";
import {
  type Project,
  type Report,
  type StatusKasus,
  type VerifyProjectRequest,
  type VerifyReportRequest,
} from "@indramaju/engine/types";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { NAMA_KASUS } from "@/lib/bahasa";
import { koordinat, waktu } from "@/lib/format";
import { gulirKe } from "@/lib/gulir";
import { GalatApi, kirim, type Permintaan, usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { AngkaNaik } from "../app/gerak";
import { RingkasCek } from "../app/hasil-cek";
import { AlurKasus, ChipKasus, HitungMundurSLA } from "../app/kasus";
import { Kerangka, Kosong, KotakGalat } from "../app/keadaan";
import { kelasSekunder, Segmen } from "../app/kontrol";
import { Ikon } from "../ikon";
import { JENIS } from "../lapor/form-lapor";
import { StatusPin } from "../status";
import { Tombol } from "../tombol";
import { FormHakJawab, kotak } from "./hak-jawab";

// Portal Dinas: antrean laporan (GET /api/reports dengan x-demo-role: dinas), moderasi foto,
// verifikasi laporan, dan keputusan kasus proyek. Setiap aksi menambah satu entri ke log audit.

type LaporanDinas = Report & { sla_deadline?: string | null; foto_disetujui?: boolean };

const AWAL: StatusKasus[] = ["terpantau", "sinyal_anomali"];
const FINAL: StatusKasus[] = ["selesai", "ditindaklanjuti"];
/** urutan antrean: yang dikejar SLA dulu, lalu yang menunggu jawaban, lalu yang belum diambil */
const PRIORITAS: Record<StatusKasus, number> = { verifikasi_dinas: 0, klarifikasi: 1, sinyal_anomali: 2, terpantau: 3, ditindaklanjuti: 4, selesai: 5 };

const fotoMenunggu = (r: LaporanDinas) => r.foto_disetujui === false && (!!r.foto_url || !!r.foto_terkunci);
const ceritaMenunggu = (r: LaporanDinas) => !!r.deskripsi_menunggu;
const labelJenis = (j: string) => JENIS.find((x) => x.nilai === j)?.label ?? j;

export function PortalDinas() {
  const laporan = usePermintaan<LaporanDinas[]>("/api/reports", "dinas");
  const proyek = usePermintaan<Project[]>("/api/projects");
  const [pilih, setPilih] = useState<string | null>(null);
  const terpilih = laporan.data?.find((r) => r.id === pilih) ?? null;

  const kotakDetail = useRef<HTMLDivElement>(null);
  const buka = (id: string) => {
    setPilih(id);
    // di HP detailnya ada di bawah daftar, jadi digulirkan ke sana
    if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => gulirKe(kotakDetail.current));
  };

  const segarkan = () => {
    laporan.segarkan();
    proyek.segarkan();
  };

  return (
    <div className="flex flex-col gap-14">
      <Ringkasan laporan={laporan.data} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <AntreanLaporan permintaan={laporan} pilih={pilih} onPilih={buka} />
        <div ref={kotakDetail} className="scroll-mt-24 lg:sticky lg:top-32">
          {terpilih ? (
            <DetailLaporan key={terpilih.id} laporan={terpilih} proyek={proyek.data?.find((p) => p.id === terpilih.project_id)} onBerubah={segarkan} />
          ) : (
            <div className={cn(kotak, "items-center py-14 text-center")}>
              <span className="flex size-12 items-center justify-center rounded-sm bg-[color-mix(in_oklab,var(--color-text-primary)_7%,transparent)] text-ink-2">
                <Ikon nama="file-alert" ukuran={22} />
              </span>
              <p className="text-label-m text-ink">Pilih satu laporan</p>
              <p className="max-w-[320px] text-body-s text-ink-3">Isinya, fotonya, dan tombol keputusannya muncul di sini.</p>
            </div>
          )}
        </div>
      </div>

      <KasusProyek permintaan={proyek} onBerubah={segarkan} />
      <FormHakJawab peran="dinas" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Ringkasan({ laporan }: { laporan: LaporanDinas[] | undefined }) {
  const angka = [
    { nilai: laporan?.filter((r) => AWAL.includes(r.status)).length, label: "belum diambil" },
    { nilai: laporan?.filter((r) => r.status === "verifikasi_dinas").length, label: "sedang diperiksa" },
    { nilai: laporan?.filter((r) => fotoMenunggu(r) || ceritaMenunggu(r)).length, label: "foto atau cerita perlu dicek" },
  ];
  return (
    <ul className="grid grid-cols-3 divide-x divide-line">
      {angka.map((a) => (
        <li key={a.label} className="px-4 first:pl-0 sm:px-8">
          <span className="flex flex-col">
            <span className="tabular-nums text-data-xl leading-none text-ink">{a.nilai === undefined ? "–" : <AngkaNaik nilai={a.nilai} />}</span>
            <span className="mt-2 text-label-s text-ink-2">{a.label}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */

function AntreanLaporan({
  permintaan,
  pilih,
  onPilih,
}: {
  permintaan: Permintaan<LaporanDinas[]>;
  pilih: string | null;
  onPilih: (id: string) => void;
}) {
  const idCari = useId();
  const [tab, setTab] = useState<"buka" | "tutup">("buka");
  const [cari, setCari] = useState("");

  const q = cari.trim().toUpperCase();
  const daftar = (permintaan.data ?? [])
    .filter((r) => (tab === "buka" ? !FINAL.includes(r.status) : FINAL.includes(r.status)))
    .filter((r) => !q || r.kode_lacak.includes(q) || labelJenis(r.jenis).toUpperCase().includes(q))
    .sort((a, b) => PRIORITAS[a.status] - PRIORITAS[b.status] || Number(fotoMenunggu(b)) - Number(fotoMenunggu(a)) || b.created_at.localeCompare(a.created_at));

  return (
    <section aria-labelledby="judul-antrean" className={kotak}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="judul-antrean" className="text-h3 text-ink">
          Laporan
        </h2>
        <div role="tablist" aria-label="Saring antrean" className="flex rounded-sm border border-line-strong p-0.5 text-label-s">
          {(
            [
              ["buka", "Perlu dikerjakan"],
              ["tutup", "Sudah selesai"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn("rounded-sm px-3 py-1.5 transition-colors", tab === k ? "bg-inverse text-ink-inverse" : "text-ink-2 hover:text-ink")}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <label htmlFor={idCari} className="sr-only">
        Cari kode atau jenis
      </label>
      <div className="flex h-11 items-center gap-2.5 rounded-sm border border-line-strong px-4 focus-within:border-focus">
        <Ikon nama="search" ukuran={16} className="text-ink-3" />
        <input
          id={idCari}
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari kode atau jenis"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-body-s text-ink outline-none placeholder:text-ink-3"
        />
      </div>

      {permintaan.memuat && <Kerangka baris={4} />}
      {permintaan.galat && <KotakGalat galat={permintaan.galat} ulangi={permintaan.ulangi} />}
      {permintaan.data && daftar.length === 0 && (
        <Kosong judul={q ? "Tidak ada laporan yang cocok." : tab === "buka" ? "Beres semua. Tidak ada laporan yang menunggu." : "Belum ada yang selesai."} />
      )}

      <ul className="-mx-2 flex max-h-[560px] flex-col overflow-y-auto overscroll-contain">
        {daftar.map((r) => {
          const aktif = r.id === pilih;
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onPilih(r.id)}
                aria-pressed={aktif}
                className={cn(
                  "flex w-full flex-col gap-2 rounded-sm px-3 py-3 text-left transition-colors duration-fast",
                  aktif ? "bg-[color-mix(in_oklab,var(--color-text-primary)_9%,transparent)]" : "hover:bg-[color-mix(in_oklab,var(--color-text-primary)_5%,transparent)]",
                )}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="tabular-nums text-data-m text-ink">{r.kode_lacak}</span>
                  <ChipKasus status={r.status} />
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label-s text-ink-3">
                  <span className="text-ink-2">{labelJenis(r.jenis)}</span>
                  <span>{waktu(r.created_at)}</span>
                  {fotoMenunggu(r) && (
                    <span className="flex items-center gap-1 text-[var(--color-status-verifikasi-fg)]">
                      <Ikon nama="camera" ukuran={12} />
                      foto perlu dicek
                    </span>
                  )}
                  {ceritaMenunggu(r) && (
                    <span className="flex items-center gap-1 text-[var(--color-status-verifikasi-fg)]">
                      <Ikon nama="pena" ukuran={12} />
                      cerita perlu dicek
                    </span>
                  )}
                </span>
                {r.status === "verifikasi_dinas" && r.sla_deadline && <HitungMundurSLA tenggat={r.sla_deadline} />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const KEPUTUSAN_LAPORAN: { nilai: VerifyReportRequest["keputusan"]; label: string; ket: string }[] = [
  { nilai: "klarifikasi", label: "Minta penjelasan", ket: "pemilik boleh menjawab" },
  { nilai: "ditindaklanjuti", label: "Tindak lanjuti", ket: "dugaannya terbukti" },
  { nilai: "selesai", label: "Selesai", ket: "tidak ada pelanggaran" },
];

/** Jalankan satu aksi Dinas: status proses, pesan sukses, galat */
function useAksi(onBerubah: (pesan: string) => void) {
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState<GalatApi | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  async function jalankan(fn: () => Promise<unknown>, sukses: string) {
    setProses(true);
    setGalat(null);
    setPesan(null);
    try {
      await fn();
      setPesan(sukses);
      onBerubah(sukses);
    } catch (e) {
      setGalat(e instanceof GalatApi ? e : new GalatApi(0, "galat", "Aksi gagal."));
    } finally {
      setProses(false);
    }
  }
  return { proses, galat, pesan, jalankan };
}

function DetailLaporan({ laporan, proyek, onBerubah }: { laporan: LaporanDinas; proyek?: Project; onBerubah: () => void }) {
  const [ikut, setIkut] = useState(false);
  // kasus bangunan hanya bisa ditutup kalau sudah diperiksa dan belum diputuskan
  const kasusTerbuka = proyek && (proyek.status_kasus === "verifikasi_dinas" || proyek.status_kasus === "klarifikasi") ? proyek : null;

  async function putuskan(keputusan: VerifyReportRequest["keputusan"], catatan: string) {
    await kirim<Report>(`/api/reports/${laporan.id}/verify`, { keputusan, catatan } satisfies VerifyReportRequest, "dinas");
    if (!ikut || !kasusTerbuka || keputusan === "klarifikasi") return;
    try {
      await kirim<Project>(`/api/projects/${kasusTerbuka.id}/verify`, { keputusan, catatan } satisfies VerifyProjectRequest, "dinas");
    } catch (e) {
      onBerubah();
      throw new GalatApi(409, "kasus_gagal", `Laporannya sudah diputuskan, tapi kasus bangunannya belum. ${e instanceof Error ? e.message : ""} Putuskan lewat daftar bangunan di bawah.`);
    }
  }

  const aksi = useAksi(() => onBerubah());
  const bisaAmbil = AWAL.includes(laporan.status);
  const bisaPutus = laporan.status === "verifikasi_dinas" || laporan.status === "klarifikasi";

  return (
    <section aria-label={`Laporan ${laporan.kode_lacak}`} className={kotak}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="tabular-nums text-data-l text-ink">{laporan.kode_lacak}</span>
        <ChipKasus status={laporan.status} />
      </div>
      <AlurKasus status={laporan.status} />

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-body-s">
        <dt className="text-ink-3">Jenis</dt>
        <dd className="text-ink">{labelJenis(laporan.jenis)}</dd>
        <dt className="text-ink-3">Masuk</dt>
        <dd className="text-ink">{waktu(laporan.created_at)}</dd>
        <dt className="text-ink-3">Lokasi</dt>
        <dd className="tabular-nums text-ink">{koordinat(laporan.titik)}</dd>
        {laporan.project_id && (
          <>
            <dt className="text-ink-3">Bangunan</dt>
            <dd>
              <Link href={`/peta?proyek=${laporan.project_id.replace(/^proyek-/, "")}`} className="text-ink underline underline-offset-2 hover:text-accent-ink">
                Proyek {laporan.project_id.replace(/^proyek-/, "").toUpperCase()}
              </Link>
            </dd>
          </>
        )}
        {laporan.deskripsi && (
          <>
            <dt className="text-ink-3">Cerita</dt>
            <dd className="text-ink-2">{laporan.deskripsi}</dd>
          </>
        )}
      </dl>
      {laporan.status === "verifikasi_dinas" && laporan.sla_deadline && <HitungMundurSLA tenggat={laporan.sla_deadline} />}

      {laporan.hasil_cek && <RingkasCek cek={laporan.hasil_cek} />}

      {laporan.deskripsi_menunggu && <ModerasiDeskripsi laporan={laporan} aksi={aksi} />}
      {laporan.foto_url && <ModerasiFoto laporan={laporan} aksi={aksi} />}
      {laporan.foto_terkunci && (
        <p className="flex items-start gap-2 border-t border-line pt-5 text-body-s text-ink-2">
          <Ikon nama="camera" ukuran={16} className="mt-0.5 shrink-0 text-ink-3" />
          Ada foto yang belum diperiksa. Karena siapa saja boleh mencoba demo ini, fotonya hanya bisa dibuka dari perangkat pengirimnya.
        </p>
      )}

      {bisaAmbil && (
        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <Tombol ikon={null}
            type="button"
            disabled={aksi.proses}
            onClick={() =>
              aksi.jalankan(() => kirim<Report>(`/api/reports/${laporan.id}/claim`, {}, "dinas"), `Pemeriksaan dimulai. Batasnya ${SLA_HARI_KERJA} hari kerja.`)
            }
            className="h-11 w-fit px-5"
          >
            Mulai periksa
          </Tombol>
          <p className="text-label-s text-ink-3">Waktunya mulai dihitung: {SLA_HARI_KERJA} hari kerja.</p>
        </div>
      )}

      {bisaPutus && (
        <FormKeputusan
          pilihan={KEPUTUSAN_LAPORAN}
          proses={aksi.proses}
          onKirim={(keputusan, catatan) =>
            aksi.jalankan(
              () => putuskan(keputusan, catatan),
              ikut && kasusTerbuka && keputusan !== "klarifikasi" ? "Laporan dan kasus bangunannya sudah diputuskan." : "Keputusanmu sudah dicatat.",
            )
          }
          tambahan={(keputusan) =>
            kasusTerbuka &&
            keputusan !== "klarifikasi" && (
              <label className="flex cursor-pointer items-start gap-3 rounded-sm border border-line p-3.5 text-body-s text-ink-2">
                <input type="checkbox" checked={ikut} onChange={(e) => setIkut(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--color-accent-default)]" />
                <span>
                  <span className="text-ink">Putuskan juga kasus bangunannya</span>
                  <br />
                  {kasusTerbuka.nama_fiktif}. Kalau tidak dicentang, kasusnya tetap terbuka.
                </span>
              </label>
            )
          }
        />
      )}

      <HasilAksi pesan={aksi.pesan} galat={aksi.galat} kode={laporan.kode_lacak} />
    </section>
  );
}

const tautanLanjut =
  "group inline-flex items-center gap-1.5 rounded-sm border border-line bg-surface/60 px-3 py-1.5 text-label-s text-ink transition-[border-color,background-color] duration-fast ease-out hover:border-line-strong hover:bg-surface";

function ModerasiDeskripsi({ laporan, aksi }: { laporan: LaporanDinas; aksi: ReturnType<typeof useAksi> }) {
  const moderasi = (setujui: boolean) =>
    aksi.jalankan(
      () => kirim<Report>(`/api/reports/${laporan.id}/deskripsi`, { setujui }, "dinas"),
      setujui ? "Ceritanya sekarang tampil untuk umum." : "Ceritanya dihapus.",
    );
  if (!laporan.deskripsi)
    return (
      <p className="border-t border-line pt-5 text-body-s text-ink-2">
        Ada cerita yang belum diperiksa. Di demo ini, isinya hanya bisa dibuka dari perangkat pengirimnya.
      </p>
    );
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-5">
      <p className="text-body-s text-ink-2">Cerita ini belum tampil untuk umum. Pastikan tidak ada nama orang atau data pribadi.</p>
      <div className="flex flex-wrap gap-2">
        <Tombol ikon={null} type="button" disabled={aksi.proses} onClick={() => moderasi(true)} className="h-10 px-4">
          Tampilkan
        </Tombol>
        <button type="button" disabled={aksi.proses} onClick={() => moderasi(false)} className={kelasSekunder}>
          Tolak dan hapus
        </button>
      </div>
    </div>
  );
}

function ModerasiFoto({ laporan, aksi }: { laporan: LaporanDinas; aksi: ReturnType<typeof useAksi> }) {
  const menunggu = fotoMenunggu(laporan);
  const moderasi = (setujui: boolean) =>
    aksi.jalankan(
      () => kirim<Report>(`/api/reports/${laporan.id}/foto`, { setujui }, "dinas"),
      setujui ? "Fotonya sekarang tampil untuk umum." : "Fotonya dihapus.",
    );
  return (
    <figure className="flex flex-col gap-3 border-t border-line pt-5">
      <figcaption className="flex items-center justify-between gap-3 text-label-s">
        <span className="text-ink-2">Foto bukti</span>
        <span className={menunggu ? "text-[var(--color-status-verifikasi-fg)]" : "text-[var(--color-status-patuh-fg)]"}>
          {menunggu ? "Belum tampil untuk umum" : "Sudah tampil"}
        </span>
      </figcaption>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={laporan.foto_url!} alt={`Foto bukti laporan ${laporan.kode_lacak}`} className="max-h-[320px] w-full rounded-sm border border-line bg-inset object-contain" />
      {menunggu && (
        <>
          <p className="text-body-s text-ink-2">Pastikan wajah dan pelat nomor sudah buram.</p>
          <div className="flex flex-wrap gap-2">
            <Tombol ikon={null} type="button" disabled={aksi.proses} onClick={() => moderasi(true)} className="h-10 px-4">
              <Ikon nama="check" ukuran={16} />
              Tampilkan foto
            </Tombol>
            <button type="button" disabled={aksi.proses} onClick={() => moderasi(false)} className={kelasSekunder}>
              <Ikon nama="x" ukuran={16} />
              Tolak dan hapus
            </button>
          </div>
        </>
      )}
    </figure>
  );
}

function FormKeputusan<T extends string>({
  pilihan,
  proses,
  onKirim,
  tombol = "Simpan keputusan",
  tambahan,
}: {
  pilihan: { nilai: T; label: string; ket: string }[];
  proses: boolean;
  onKirim: (keputusan: T, catatan: string) => void;
  tombol?: string;
  tambahan?: (keputusan: T) => React.ReactNode;
}) {
  const id = useId();
  const [keputusan, setKeputusan] = useState<T>(pilihan[0]!.nilai);
  const [catatan, setCatatan] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (catatan.trim()) onKirim(keputusan, catatan.trim());
      }}
      className="flex flex-col gap-4 border-t border-line pt-5"
    >
      {pilihan.length > 1 && <Segmen label="Keputusan" nilai={keputusan} pilihan={pilihan} onGanti={setKeputusan} />}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-label-s text-ink-2">
          Alasannya (wajib diisi, dibaca umum)
        </label>
        <textarea
          id={id}
          rows={3}
          maxLength={1000}
          required
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Contoh: sudah dicek ke lapangan 12 Des. Pemilik diminta menunjukkan izinnya."
          className="resize-none rounded-md border border-line-strong bg-surface px-3.5 py-3 text-body-m text-ink outline-none placeholder:text-ink-3 focus:border-focus"
        />
      </div>
      {tambahan?.(keputusan)}
      <Tombol ikon={null} type="submit" disabled={proses || !catatan.trim()} className="h-11 w-fit px-5">
        {proses ? "Menyimpan…" : tombol}
      </Tombol>
    </form>
  );
}

/** pesan hasil aksi + ke mana memeriksanya: aksi Dinas selalu berakhir di log publik */
function HasilAksi({ pesan, galat, kode }: { pesan: string | null; galat: GalatApi | null; kode?: string }) {
  return (
    <>
      {pesan && (
        <div role="status" className="flex flex-col gap-3 rounded-sm border border-[var(--color-status-patuh-fg)]/25 bg-[var(--color-status-patuh-bg)]/40 p-4">
          <p className="flex items-center gap-2 text-body-s text-[var(--color-status-patuh-fg)]">
            <Ikon nama="check-circle" ukuran={16} />
            {pesan}
          </p>
          <div className="flex flex-wrap gap-2">
            {kode && (
              <Link href={`/lacak/${kode}`} className={tautanLanjut}>
                <Ikon nama="hash" ukuran={14} />
                Lihat seperti warga
                <Ikon nama="arrow-right" ukuran={14} className="transition-transform duration-fast group-hover:translate-x-0.5" />
              </Link>
            )}
            <Link href="/integritas" className={tautanLanjut}>
              <Ikon nama="shield-check" ukuran={14} />
              Lihat di catatan keputusan
              <Ikon nama="arrow-right" ukuran={14} className="transition-transform duration-fast group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      )}
      {galat && <KotakGalat galat={galat} />}
    </>
  );
}

/* ------------------------------------------------------------------ */

const TUTUP_KASUS: { nilai: VerifyProjectRequest["keputusan"]; label: string; ket: string }[] = [
  { nilai: "ditindaklanjuti", label: "Tindak lanjuti", ket: "dugaannya terbukti" },
  { nilai: "selesai", label: "Selesai", ket: "tidak ada pelanggaran" },
];

function KasusProyek({ permintaan, onBerubah }: { permintaan: Permintaan<Project[]>; onBerubah: () => void }) {
  const [buka, setBuka] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const daftar = (permintaan.data ?? [])
    // bangunan yang sesuai aturan dan tidak dilaporkan tidak perlu diputuskan
    .filter((p) => !FINAL.includes(p.status_kasus) && !(p.status_kepatuhan === "patuh" && p.status_kasus === "terpantau"))
    .sort((a, b) => PRIORITAS[a.status_kasus] - PRIORITAS[b.status_kasus]);

  return (
    <section aria-labelledby="judul-kasus" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="judul-kasus" className="text-h3 text-ink">
          Bangunan yang belum diputuskan
        </h2>
        <p className="max-w-[640px] text-body-s text-ink-3">
          Baca laporan dan jawabannya dulu, baru putuskan.
        </p>
      </div>
      <HasilAksi pesan={pesan} galat={null} />
      {permintaan.memuat && <Kerangka baris={3} />}
      {permintaan.galat && <KotakGalat galat={permintaan.galat} ulangi={permintaan.ulangi} />}
      {permintaan.data && daftar.length === 0 && <Kosong judul="Semua sudah diputuskan." />}
      <ul className="grid gap-3 md:grid-cols-2">
        {daftar.map((p) => (
          <li key={p.id} className="kotak flex flex-col gap-4 rounded-md p-5">
            <div className="flex items-start gap-3">
              <StatusPin status={p.status_kepatuhan} className="mt-0.5 shrink-0 scale-90" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-label-m text-ink">{p.nama_fiktif}</span>
                <span className="text-label-s text-ink-3">
                  Kec. {p.kecamatan}, {NAMA_KASUS[p.status_kasus]}
                </span>
                {p.status_kasus === "verifikasi_dinas" && p.sla_deadline && <HitungMundurSLA tenggat={p.sla_deadline} className="mt-1" />}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {AWAL.includes(p.status_kasus) ? (
                <MulaiKasus
                  proyek={p}
                  onBerubah={(m) => {
                    setPesan(`${p.nama_fiktif}: ${m}`);
                    onBerubah();
                  }}
                />
              ) : (
                <button type="button" onClick={() => setBuka((b) => (b === p.id ? null : p.id))} aria-expanded={buka === p.id} className={kelasSekunder}>
                  {buka === p.id ? "Batal" : "Putuskan"}
                </button>
              )}
              <Link href={`/peta?proyek=${p.id.replace(/^proyek-/, "")}`} className={kelasSekunder}>
                <Ikon nama="map-pin" ukuran={16} />
                Lihat di peta
              </Link>
            </div>
            {buka === p.id && (
              <PutuskanProyek
                proyek={p}
                onBerubah={(m) => {
                  setPesan(`${p.nama_fiktif}: ${m}`);
                  setBuka(null);
                  onBerubah();
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Mulai memeriksa belum memutuskan apa-apa, jadi cukup satu tombol tanpa alasan */
function MulaiKasus({ proyek, onBerubah }: { proyek: Project; onBerubah: (pesan: string) => void }) {
  const aksi = useAksi(onBerubah);
  return (
    <>
      <button
        type="button"
        disabled={aksi.proses}
        onClick={() =>
          aksi.jalankan(
            () => kirim<Project>(`/api/projects/${proyek.id}/verify`, { keputusan: "verifikasi_dinas", catatan: "" } satisfies VerifyProjectRequest, "dinas"),
            `Pemeriksaan dimulai. Batasnya ${SLA_HARI_KERJA} hari kerja.`,
          )
        }
        className={kelasSekunder}
      >
        {aksi.proses ? "Memulai…" : "Mulai periksa"}
      </button>
      {aksi.galat && <KotakGalat galat={aksi.galat} className="order-last w-full" />}
    </>
  );
}

function PutuskanProyek({ proyek, onBerubah }: { proyek: Project; onBerubah: (pesan: string) => void }) {
  const aksi = useAksi(onBerubah);
  return (
    <div className="flex flex-col gap-3">
      <FormKeputusan
        pilihan={TUTUP_KASUS}
        proses={aksi.proses}
        onKirim={(keputusan, catatan) =>
          aksi.jalankan(
            () => kirim<Project>(`/api/projects/${proyek.id}/verify`, { keputusan, catatan } satisfies VerifyProjectRequest, "dinas"),
            "Kasusnya ditutup dan sudah dicatat.",
          )
        }
      />
      <HasilAksi pesan={aksi.pesan} galat={aksi.galat} />
    </div>
  );
}
