"use client";

import { SLA_HARI_KERJA } from "@indramaju/engine";
import {
  LABEL_STATUS_KASUS,
  type Project,
  type Report,
  type StatusKasus,
  type VerifyProjectRequest,
  type VerifyReportRequest,
} from "@indramaju/engine/types";
import Link from "next/link";
import { useId, useState } from "react";
import { koordinat, waktu } from "@/lib/format";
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
const labelJenis = (j: string) => JENIS.find((x) => x.nilai === j)?.label ?? j;

export function PortalDinas() {
  const laporan = usePermintaan<LaporanDinas[]>("/api/reports", "dinas");
  const proyek = usePermintaan<Project[]>("/api/projects");
  const [pilih, setPilih] = useState<string | null>(null);
  const terpilih = laporan.data?.find((r) => r.id === pilih) ?? null;

  const segarkan = () => {
    laporan.segarkan();
    proyek.segarkan();
  };

  return (
    <div className="flex flex-col gap-14">
      <Ringkasan laporan={laporan.data} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <AntreanLaporan permintaan={laporan} pilih={pilih} onPilih={setPilih} />
        <div className="lg:sticky lg:top-32">
          {terpilih ? (
            <DetailLaporan key={terpilih.id} laporan={terpilih} onBerubah={segarkan} />
          ) : (
            <div className={cn(kotak, "items-center py-14 text-center")}>
              <span className="flex size-12 items-center justify-center rounded-sm bg-[color-mix(in_oklab,var(--color-text-primary)_7%,transparent)] text-ink-2">
                <Ikon nama="file-alert" ukuran={22} />
              </span>
              <p className="text-label-m text-ink">Pilih laporan dari antrean</p>
              <p className="max-w-[320px] text-body-s text-ink-3">Detail, foto bukti, dan tombol keputusan muncul di sini.</p>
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
    { nilai: laporan?.filter((r) => AWAL.includes(r.status)).length, label: "laporan belum diambil", ikon: "file-alert" as const },
    { nilai: laporan?.filter((r) => r.status === "verifikasi_dinas").length, label: `dalam verifikasi (SLA ${SLA_HARI_KERJA} hari kerja)`, ikon: "clock" as const },
    { nilai: laporan?.filter(fotoMenunggu).length, label: "foto menunggu diperiksa", ikon: "camera" as const },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {angka.map((a) => (
        <li key={a.label} className="kotak flex items-center gap-4 rounded-sm p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-[color-mix(in_oklab,var(--color-text-primary)_7%,transparent)] text-ink-2">
            <Ikon nama={a.ikon} ukuran={20} />
          </span>
          <span className="flex flex-col">
            <span className="tabular-nums text-data-xl leading-none text-ink">{a.nilai === undefined ? "–" : <AngkaNaik nilai={a.nilai} />}</span>
            <span className="mt-1.5 text-label-s text-ink-3">{a.label}</span>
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
          Antrean laporan
        </h2>
        <div role="tablist" aria-label="Saring antrean" className="flex rounded-sm border border-line-strong p-0.5 text-label-s">
          {(
            [
              ["buka", "Perlu tindakan"],
              ["tutup", "Sudah ditutup"],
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
        Cari kode lacak atau jenis
      </label>
      <div className="flex h-11 items-center gap-2.5 rounded-sm border border-line-strong px-4 focus-within:border-focus">
        <Ikon nama="search" ukuran={16} className="text-ink-3" />
        <input
          id={idCari}
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari kode lacak atau jenis"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-body-s text-ink outline-none placeholder:text-ink-3"
        />
      </div>

      {permintaan.memuat && <Kerangka baris={4} />}
      {permintaan.galat && <KotakGalat galat={permintaan.galat} ulangi={permintaan.ulangi} />}
      {permintaan.data && daftar.length === 0 && (
        <Kosong judul={q ? "Tidak ada laporan yang cocok." : tab === "buka" ? "Antrean kosong. Semua laporan sudah ditangani." : "Belum ada laporan yang ditutup."} />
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
  { nilai: "klarifikasi", label: "Minta klarifikasi", ket: "pemilik diberi hak jawab" },
  { nilai: "ditindaklanjuti", label: "Tindak lanjuti", ket: "indikasi terverifikasi" },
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

function DetailLaporan({ laporan, onBerubah }: { laporan: LaporanDinas; onBerubah: () => void }) {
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
        <dt className="text-ink-3">Titik</dt>
        <dd className="tabular-nums text-data-s text-ink">{koordinat(laporan.titik)}</dd>
        {laporan.project_id && (
          <>
            <dt className="text-ink-3">Proyek</dt>
            <dd>
              <Link href={`/peta?proyek=${laporan.project_id.replace(/^proyek-/, "")}`} className="text-ink underline underline-offset-2 hover:text-accent-ink">
                Proyek {laporan.project_id.replace(/^proyek-/, "").toUpperCase()}
              </Link>
            </dd>
          </>
        )}
        {laporan.deskripsi && (
          <>
            <dt className="text-ink-3">Keterangan</dt>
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
          Ada foto yang menunggu diperiksa. Karena peran Dinas di demo terbuka untuk siapa saja, foto hanya bisa dibuka dari perangkat yang mengirimnya;
          foto lain diperiksa tim.
        </p>
      )}

      {bisaAmbil && (
        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <Tombol ikon={null}
            type="button"
            disabled={aksi.proses}
            onClick={() =>
              aksi.jalankan(() => kirim<Report>(`/api/reports/${laporan.id}/claim`, {}, "dinas"), `Verifikasi dimulai. SLA ${SLA_HARI_KERJA} hari kerja berjalan.`)
            }
            className="h-11 w-fit px-5"
          >
            Mulai verifikasi
          </Tombol>
          <p className="text-label-s text-ink-3">Kasus proyek yang tertaut ikut masuk Verifikasi Dinas dengan tenggat yang sama.</p>
        </div>
      )}

      {bisaPutus && (
        <FormKeputusan
          pilihan={KEPUTUSAN_LAPORAN}
          proses={aksi.proses}
          onKirim={(keputusan, catatan) =>
            aksi.jalankan(() => kirim<Report>(`/api/reports/${laporan.id}/verify`, { keputusan, catatan } satisfies VerifyReportRequest, "dinas"), "Keputusan tercatat di log audit.")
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
      setujui ? "Keterangan disetujui dan sekarang tampil publik." : "Keterangan ditolak dan dihapus.",
    );
  if (!laporan.deskripsi)
    return (
      <p className="border-t border-line pt-5 text-body-s text-ink-2">
        Ada keterangan yang menunggu diperiksa. Di demo, isinya hanya bisa dibuka dari perangkat yang mengirimnya; yang lain diperiksa tim.
      </p>
    );
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-5">
      <p className="text-body-s text-ink-2">Keterangan belum tampil publik. Pastikan tidak memuat nama orang atau data pribadi.</p>
      <div className="flex flex-wrap gap-2">
        <Tombol ikon={null} type="button" disabled={aksi.proses} onClick={() => moderasi(true)} className="h-10 px-4">
          Setujui keterangan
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
      setujui ? "Foto disetujui dan sekarang tampil publik." : "Foto ditolak dan dihapus dari penyimpanan.",
    );
  return (
    <figure className="flex flex-col gap-3 border-t border-line pt-5">
      <figcaption className="flex items-center justify-between gap-3 text-label-s">
        <span className="text-ink-2">Foto bukti</span>
        <span className={menunggu ? "text-[var(--color-status-verifikasi-fg)]" : "text-[var(--color-status-patuh-fg)]"}>
          {menunggu ? "Belum tampil publik" : "Tampil publik"}
        </span>
      </figcaption>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={laporan.foto_url!} alt={`Foto bukti laporan ${laporan.kode_lacak}`} className="max-h-[320px] w-full rounded-sm border border-line bg-inset object-contain" />
      {menunggu && (
        <>
          <p className="text-body-s text-ink-2">Pastikan wajah, pelat nomor, dan data pribadi sudah buram sebelum disetujui.</p>
          <div className="flex flex-wrap gap-2">
            <Tombol ikon={null} type="button" disabled={aksi.proses} onClick={() => moderasi(true)} className="h-10 px-4">
              <Ikon nama="check" ukuran={16} />
              Setujui foto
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
}: {
  pilihan: { nilai: T; label: string; ket: string }[];
  proses: boolean;
  onKirim: (keputusan: T, catatan: string) => void;
  tombol?: string;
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
          Catatan (wajib, tampil publik di log)
        </label>
        <textarea
          id={id}
          rows={3}
          maxLength={1000}
          required
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="mis. Sudah dicek lapangan 12 Des; pemilik diminta menunjukkan PBG."
          className="resize-none rounded-md border border-line-strong bg-surface px-3.5 py-3 text-body-m text-ink outline-none placeholder:text-ink-3 focus:border-focus"
        />
      </div>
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
                Lihat seperti yang dilihat warga
                <Ikon nama="arrow-right" ukuran={14} className="transition-transform duration-fast group-hover:translate-x-0.5" />
              </Link>
            )}
            <Link href="/integritas" className={tautanLanjut}>
              <Ikon nama="shield-check" ukuran={14} />
              Cek entrinya di log integritas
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
  { nilai: "ditindaklanjuti", label: "Tindak lanjuti", ket: "indikasi terverifikasi" },
  { nilai: "selesai", label: "Selesai", ket: "tidak ada pelanggaran" },
];
const MULAI_KASUS: { nilai: VerifyProjectRequest["keputusan"]; label: string; ket: string }[] = [
  { nilai: "verifikasi_dinas", label: "Mulai verifikasi", ket: `SLA ${SLA_HARI_KERJA} hari kerja` },
];

function KasusProyek({ permintaan, onBerubah }: { permintaan: Permintaan<Project[]>; onBerubah: () => void }) {
  const [buka, setBuka] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const daftar = (permintaan.data ?? [])
    .filter((p) => !FINAL.includes(p.status_kasus))
    .sort((a, b) => PRIORITAS[a.status_kasus] - PRIORITAS[b.status_kasus]);

  return (
    <section aria-labelledby="judul-kasus" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="judul-kasus" className="text-h3 text-ink">
          Kasus proyek
        </h2>
        <p className="max-w-[640px] text-body-s text-ink-3">
          Putuskan kasus setelah memeriksa laporan dan hak jawab. Kasus harus diverifikasi dulu sebelum bisa ditutup.
        </p>
      </div>
      <HasilAksi pesan={pesan} galat={null} />
      {permintaan.memuat && <Kerangka baris={3} />}
      {permintaan.galat && <KotakGalat galat={permintaan.galat} ulangi={permintaan.ulangi} />}
      {permintaan.data && daftar.length === 0 && <Kosong judul="Semua kasus proyek sudah ditutup." />}
      <ul className="grid gap-3 md:grid-cols-2">
        {daftar.map((p) => (
          <li key={p.id} className="kotak flex flex-col gap-4 rounded-sm p-5">
            <div className="flex items-start gap-3">
              <StatusPin status={p.status_kepatuhan} className="mt-0.5 shrink-0 scale-90" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-label-m text-ink">{p.nama_fiktif}</span>
                <span className="text-label-s text-ink-3">
                  Kec. {p.kecamatan}, {LABEL_STATUS_KASUS[p.status_kasus]}
                </span>
                {p.status_kasus === "verifikasi_dinas" && p.sla_deadline && <HitungMundurSLA tenggat={p.sla_deadline} className="mt-1" />}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBuka((b) => (b === p.id ? null : p.id))}
                aria-expanded={buka === p.id}
                className={kelasSekunder}
              >
                {buka === p.id ? "Batal" : AWAL.includes(p.status_kasus) ? "Mulai verifikasi" : "Putuskan kasus"}
              </button>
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

function PutuskanProyek({ proyek, onBerubah }: { proyek: Project; onBerubah: (pesan: string) => void }) {
  const aksi = useAksi(onBerubah);
  const awal = AWAL.includes(proyek.status_kasus);
  return (
    <div className="flex flex-col gap-3">
      <FormKeputusan
        pilihan={awal ? MULAI_KASUS : TUTUP_KASUS}
        proses={aksi.proses}
        tombol={awal ? "Mulai verifikasi" : "Simpan keputusan"}
        onKirim={(keputusan, catatan) =>
          aksi.jalankan(
            () => kirim<Project>(`/api/projects/${proyek.id}/verify`, { keputusan, catatan } satisfies VerifyProjectRequest, "dinas"),
            awal ? `Verifikasi dimulai. SLA ${SLA_HARI_KERJA} hari kerja berjalan.` : "Kasus ditutup dan tercatat di log audit.",
          )
        }
      />
      <HasilAksi pesan={aksi.pesan} galat={aksi.galat} />
    </div>
  );
}
