"use client";

import { POLA_KODE_LACAK, SLA_HARI_KERJA } from "@indramaju/engine";
import { LABEL_PERAN_HAK_JAWAB, type ProjectDetail, type Report } from "@indramaju/engine/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore } from "react";
import { koordinat, tanggal, waktu } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { kodeSaya } from "@/lib/perangkat";
import { RingkasCek } from "../app/hasil-cek";
import { AlurKasus, ChipKasus, HitungMundurSLA, RiwayatStatus } from "../app/kasus";
import { KotakGalat, Memuat } from "../app/keadaan";
import { Ikon } from "../ikon";
import { JENIS } from "../lapor/form-lapor";
import { NAMA_DOKUMEN } from "../peta/panel-peta";
import { Tombol } from "../tombol";

// Lacak laporan dengan kode (M5). Kode yang pernah dikirim dari perangkat ini disimpan lokal.

export type LaporanLacak = Report & {
  sla_deadline?: string | null;
  riwayat: { seq?: number; from_status: string | null; to_status: string; payload?: Record<string, unknown>; ts: string }[];
};

const kosong: string[] = [];
const langgananKosong = () => () => {};
let cacheKode: { json: string; nilai: string[] } = { json: "[]", nilai: kosong };
function bacaKodeSaya() {
  const nilai = kodeSaya();
  const json = JSON.stringify(nilai);
  if (json !== cacheKode.json) cacheKode = { json, nilai };
  return cacheKode.nilai;
}

export function CariKode() {
  const router = useRouter();
  const id = useId();
  const [kode, setKode] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const saya = useSyncExternalStore(langgananKosong, bacaKodeSaya, () => kosong);

  return (
    <div className="flex max-w-[560px] flex-col gap-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const k = kode.trim().toUpperCase();
          if (!POLA_KODE_LACAK.test(k)) return setGalat("Format kode: IM-XXXX-XXXX, mis. IM-A7K2-3B8M.");
          router.push(`/lacak/${k}`);
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor={id} className="text-label-s text-ink-2">
          Kode lacak
        </label>
        <div className="flex gap-2">
          <input
            id={id}
            value={kode}
            onChange={(e) => {
              setKode(e.target.value);
              setGalat(null);
            }}
            placeholder="IM-XXXX-XXXX"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={!!galat || undefined}
            className="h-12 min-w-0 flex-1 rounded-sm border border-line-strong bg-surface px-5 tabular-nums text-data-m tracking-[0.06em] text-ink uppercase outline-none placeholder:text-ink-3 placeholder:normal-case focus:border-focus"
          />
          <Tombol ikon={null} type="submit" className="h-12 px-6">
            Lacak
          </Tombol>
        </div>
        {galat && (
          <p role="alert" className="text-label-s text-[var(--color-status-pelanggaran-fg)]">
            {galat}
          </p>
        )}
      </form>

      {saya.length > 0 && (
        <section aria-labelledby="judul-saya" className="flex flex-col gap-2">
          <h2 id="judul-saya" className="text-label-m text-ink">
            Laporan dari perangkat ini
          </h2>
          <ul className="flex flex-col">
            {saya.map((k) => (
              <li key={k} className="border-t border-line first:border-t-0">
                <Link href={`/lacak/${k}`} className="flex items-center justify-between py-3 tabular-nums text-data-m text-ink hover:text-accent-ink">
                  {k}
                  <Ikon nama="chevron-right" ukuran={16} className="text-ink-3" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-body-s text-ink-2">
        Belum punya kode?{" "}
        <Link href="/lapor" className="text-accent-ink underline underline-offset-2">
          Kirim laporan
        </Link>{" "}
        dulu. Kode muncul setelah laporan terkirim.
      </p>
    </div>
  );
}

export function DetailLacak({ kode }: { kode: string }) {
  const q = usePermintaan<LaporanLacak>(`/api/reports/${encodeURIComponent(kode)}`);
  const r = q.data;
  const jenis = r ? (JENIS.find((j) => j.nilai === r.jenis)?.label ?? r.jenis) : "";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link href="/lacak" className="inline-flex w-fit items-center gap-1.5 text-label-m text-ink-2 hover:text-ink">
          <Ikon nama="arrow-left" ukuran={16} />
          Kode lain
        </Link>
        <h1 className="tabular-nums text-[34px] leading-none font-medium tracking-[0.03em] text-ink md:text-[46px]">{kode}</h1>
      </div>

      {q.memuat && <Memuat />}
      {q.galat && <KotakGalat galat={q.galat} ulangi={q.galat.status === 404 ? undefined : q.ulangi} />}

      {r && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
          <div className="flex flex-col gap-8">
            <section aria-label="Status" className="kotak flex flex-col gap-6 rounded-sm p-6">
              <div className="flex flex-wrap items-center gap-3">
                <ChipKasus status={r.status} />
                {r.status === "verifikasi_dinas" && r.sla_deadline && <HitungMundurSLA tenggat={r.sla_deadline} />}
              </div>
              <AlurKasus status={r.status} />
              {r.status === "terpantau" && (
                <p className="text-body-s text-ink-2">
                  Laporan tercatat. Bila ada ≥ 2 laporan dari perangkat berbeda dalam radius 250 m, statusnya naik jadi Sinyal Anomali dan masuk antrean
                  dinas.
                </p>
              )}
              {r.status === "verifikasi_dinas" && (
                <p className="text-body-s text-ink-2">Dinas sedang memverifikasi. Batas waktunya {SLA_HARI_KERJA} hari kerja sejak diambil.</p>
              )}
            </section>

            <section aria-labelledby="judul-riwayat" className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between">
                <h2 id="judul-riwayat" className="text-h3 text-ink">
                  Riwayat
                </h2>
                <Link href="/integritas" className="text-label-s text-accent-ink hover:underline">
                  Cek integritas log
                </Link>
              </div>
              {r.riwayat.length ? <RiwayatStatus entri={r.riwayat} /> : <p className="text-body-s text-ink-2">Belum ada riwayat.</p>}
            </section>
          </div>

          <aside className="flex flex-col gap-5">
            {r.foto_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.foto_url} alt="Foto bukti laporan" className="aspect-[4/3] w-full rounded-sm border border-line object-cover" />
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-body-s">
              <dt className="text-ink-3">Jenis</dt>
              <dd className="text-ink">{jenis}</dd>
              <dt className="text-ink-3">Dikirim</dt>
              <dd className="text-ink">{waktu(r.created_at)}</dd>
              <dt className="text-ink-3">Titik</dt>
              <dd className="tabular-nums text-data-s text-ink">{koordinat(r.titik)}</dd>
              {r.deskripsi_menunggu && (
                <>
                  <dt className="text-ink-3">Keterangan</dt>
                  <dd className="text-ink-3">Belum ditampilkan, menunggu diperiksa.</dd>
                </>
              )}
              {r.deskripsi && (
                <>
                  <dt className="text-ink-3">Keterangan</dt>
                  <dd className="text-ink-2">{r.deskripsi}</dd>
                </>
              )}
            </dl>
            {r.hasil_cek && <RingkasCek cek={r.hasil_cek} />}
            <div className="flex flex-wrap gap-2">
              <Link
                href={r.project_id ? `/peta?proyek=${r.project_id.replace(/^proyek-/, "")}` : `/peta?titik=${r.titik[0]},${r.titik[1]}`}
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-line-strong px-4 text-label-m text-ink hover:border-ink-3"
              >
                <Ikon nama="map-pin" ukuran={16} />
                {r.project_id ? "Lihat proyek terkait" : "Lihat di peta"}
              </Link>
            </div>
            {r.project_id && <KasusTerkait id={r.project_id} />}
          </aside>
        </div>
      )}
    </div>
  );
}

/** Kasus proyek yang tertaut ke laporan: status kasus + hak jawab (alur M5 lengkap) */
function KasusTerkait({ id }: { id: string }) {
  const q = usePermintaan<ProjectDetail>(`/api/projects/${encodeURIComponent(id)}`);
  const d = q.data;
  if (!d) return null;
  return (
    <section aria-labelledby="judul-kasus-terkait" className="kotak flex flex-col gap-4 rounded-sm p-5">
      <div className="flex flex-col gap-2">
        <h2 id="judul-kasus-terkait" className="text-label-m text-ink">
          Kasus proyek terkait
        </h2>
        <p className="text-body-s text-ink-2">{d.nama_fiktif}</p>
        <div className="flex flex-wrap items-center gap-2">
          <ChipKasus status={d.status_kasus} />
          {d.status_kasus === "verifikasi_dinas" && d.sla_deadline && <HitungMundurSLA tenggat={d.sla_deadline} />}
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <p className="text-label-s text-ink-3">Hak jawab</p>
        {d.hak_jawab.length === 0 ? (
          <p className="text-body-s text-ink-2">Belum ada hak jawab dari Dinas, Pengembang, atau pemilik rumah.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {d.hak_jawab.map((h) => (
              <li key={h.id} className="flex flex-col gap-1 rounded-sm border border-line p-3">
                <p className="flex flex-wrap items-center justify-between gap-2 text-label-s text-ink-3">
                  <span className="text-label-m text-ink">{NAMA_DOKUMEN[h.jenis_dokumen] ?? h.jenis_dokumen}</span>
                  <span>
                    {LABEL_PERAN_HAK_JAWAB[h.peran]} · {tanggal(h.created_at)}
                  </span>
                </p>
                <p className="text-body-s text-ink-2">{h.ringkasan}</p>
                {h.dokumen_url && (
                  <a href={h.dokumen_url} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 text-label-s text-accent-ink hover:underline">
                    Lihat dokumen <Ikon nama="external" ukuran={12} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
