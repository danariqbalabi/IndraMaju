"use client";

import {
  GENESIS_HASH,
  hitungHash,
  PUBKEY_CHECKPOINT,
  verifikasiRantai,
  type AuditLogResponse,
  type CheckpointsResponse,
  type IntegrityResult,
  type StatusEvent,
} from "@indramaju/engine";
import { useState } from "react";
import { namaStatus } from "@/lib/bahasa";
import { pendekHash, waktu } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Kerangka, Kosong, KotakGalat } from "../app/keadaan";
import { Ikon } from "../ikon";
import { Tombol } from "../tombol";

// Verifikasi log audit di browser (M6). Hash tiap entri dihitung ulang di sini;
// putusan akhir (termasuk tanda tangan checkpoint) dari verifikasiRantai di engine.

type StatusBaris = "belum" | "cocok" | "rusak" | "terputus";

const ALASAN: Record<Extract<IntegrityResult, { ok: false }>["alasan"], string> = {
  hash_tidak_cocok: "Isinya sudah tidak sama dengan waktu pertama dicatat.",
  prev_hash_putus: "Ada catatan yang disisipkan, dihapus, atau ditukar urutannya.",
  tanda_tangan_invalid: "Segelnya tidak cocok dengan kunci resmi IndraMaju.",
  head_tidak_cocok: "Segel terakhirnya tidak cocok dengan isi catatan.",
};

const namaEntri = (e: StatusEvent) => (e.entity_type === "project" ? `Proyek ${e.entity_id.replace(/^proyek-/, "").toUpperCase()}` : "Laporan warga");

function unduhCsv(events: StatusEvent[]) {
  const kolom = ["seq", "ts", "entity_type", "entity_id", "from_status", "to_status", "payload", "prev_hash", "hash"] as const;
  const sel = (v: unknown) => {
    const s = typeof v === "string" ? v : v === null ? "" : JSON.stringify(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const isi = [
    "# Lisensi: CC BY 4.0. Sumber: IndraMaju (dataset simulasi). Log status ber-hash; verifikasi ulang dengan rumus di README.",
    kolom.join(","),
    ...events.map((e) => kolom.map((k) => sel(e[k])).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "indramaju-log-audit.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function Integritas() {
  const log = usePermintaan<AuditLogResponse>("/api/audit/log");
  const cp = usePermintaan<CheckpointsResponse>("/api/audit/checkpoints");
  const [status, setStatus] = useState<Record<number, StatusBaris>>({});
  const [hasil, setHasil] = useState<IntegrityResult | null>(null);
  const [jalan, setJalan] = useState(false);
  /** entri yang diubah di salinan lokal (simulasi pemalsuan; data asli tidak tersentuh) */
  const [ubahan, setUbahan] = useState<StatusEvent | null>(null);
  /** catatan yang sedang dibaca di bawah rantai */
  const [baca, setBaca] = useState<number | null>(null);

  const asli = log.data ? [...log.data.events].sort((a, b) => a.seq - b.seq) : [];
  const events = ubahan ? asli.map((e) => (e.seq === ubahan.seq ? ubahan : e)) : asli;
  const checkpoints = cp.data ? [...cp.data.checkpoints].sort((a, b) => a.seq - b.seq) : [];
  const kunciBeda = !!cp.data?.pubkey && cp.data.pubkey !== PUBKEY_CHECKPOINT;

  /** Ubah status satu entri yang sudah ter-anchor di salinan lokal, lalu verifikasi ulang */
  function simulasiPemalsuan() {
    const batas = checkpoints.at(-1)?.seq ?? Infinity;
    const calon = asli.filter((e) => e.seq <= batas && e.to_status);
    const target = calon[Math.floor(calon.length / 2)] ?? asli[0];
    if (!target) return;
    const palsu: StatusEvent["to_status"] = target.to_status === "selesai" ? "ditindaklanjuti" : "selesai";
    const ganti = { ...target, to_status: palsu };
    setUbahan(ganti);
    setBaca(ganti.seq);
    void verifikasi(asli.map((e) => (e.seq === ganti.seq ? ganti : e)));
  }

  function kembalikan() {
    setUbahan(null);
    void verifikasi(asli);
  }

  async function verifikasi(events: StatusEvent[] = asli) {
    if (!log.data || !cp.data) return;
    setJalan(true);
    setHasil(null);
    setStatus({});
    const reduksi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const jeda = reduksi ? 0 : Math.max(12, Math.min(60, 1200 / Math.max(1, events.length)));

    let prev = GENESIS_HASH;
    let putus = false;
    for (const e of events) {
      if (putus) {
        setStatus((s) => ({ ...s, [e.seq]: "terputus" }));
        continue;
      }
      const cocok = e.prev_hash === prev && (await hitungHash(prev, e)) === e.hash;
      setStatus((s) => ({ ...s, [e.seq]: cocok ? "cocok" : "rusak" }));
      if (!cocok) putus = true;
      prev = e.hash;
      if (jeda) await new Promise((r) => setTimeout(r, jeda));
    }
    setHasil(await verifikasiRantai(events, checkpoints, PUBKEY_CHECKPOINT));
    setJalan(false);
  }

  const galat = log.galat ?? cp.galat;
  const terakhir = checkpoints.at(-1);
  const siap = !!log.data && !!cp.data;
  const dibaca = events.find((e) => e.seq === baca) ?? events.at(-1);
  const aslinya = ubahan && dibaca?.seq === ubahan.seq ? asli.find((e) => e.seq === ubahan.seq) : undefined;

  return (
    <div className="flex flex-col gap-14">
      {galat && <KotakGalat galat={galat} ulangi={() => (log.galat ? log.ulangi() : cp.ulangi())} />}

      <section aria-label="Rantai catatan" className="kotak flex flex-col gap-7 rounded-md p-5 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-h-[64px] flex-col justify-center gap-1.5" aria-live="polite">
            {!hasil && !jalan && (
              <>
                <p className="judul text-[24px] leading-[1.2] tracking-[-0.02em] text-ink">{log.data ? `${events.length} catatan, saling terkunci` : "Mengambil catatan…"}</p>
                <p className="text-body-s text-ink-2">Pilih satu kotak untuk membacanya.</p>
              </>
            )}
            {jalan && <p className="judul text-[24px] leading-[1.2] tracking-[-0.02em] text-ink">Memeriksa satu per satu…</p>}
            {hasil?.ok && (
              <>
                <p className="judul flex items-center gap-2.5 text-[24px] leading-[1.2] tracking-[-0.02em] text-[var(--color-status-patuh-fg)]">
                  <Ikon nama="shield-check" ukuran={26} />
                  Semua catatan asli
                </p>
                <p className="text-body-s text-ink-2">
                  {hasil.diverifikasi_sampai_seq > 0 ? `Sudah disegel sampai catatan #${hasil.diverifikasi_sampai_seq}. ` : "Belum ada segelnya. "}
                  {hasil.entri_belum_ter_anchor > 0 && `${hasil.entri_belum_ter_anchor} catatan terbaru menunggu segel berikutnya.`}
                </p>
              </>
            )}
            {hasil && !hasil.ok && (
              <>
                <p className="judul flex items-center gap-2.5 text-[24px] leading-[1.2] tracking-[-0.02em] text-[var(--color-status-pelanggaran-fg)]">
                  <Ikon nama="alert" ukuran={26} />
                  Ketahuan di catatan #{hasil.seq_rusak}
                </p>
                <p className="max-w-[52ch] text-body-s text-ink-2">
                  {ALASAN[hasil.alasan]}
                  {ubahan && " Tenang, yang diubah cuma salinan di perangkatmu."}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {asli.length > 0 && (
              <Tombol ikon={null} onClick={ubahan ? kembalikan : simulasiPemalsuan} disabled={jalan || !siap} className="h-12 px-6">
                {ubahan ? "Kembalikan yang asli" : "Coba ubah satu catatan"}
              </Tombol>
            )}
            <Tombol varian="secondary" ikon={null} onClick={() => verifikasi(events)} disabled={!siap || jalan} className="h-12 px-6">
              {hasil ? "Periksa lagi" : "Periksa semua"}
            </Tombol>
          </div>
        </div>

        {log.memuat && <Kerangka baris={3} />}
        {log.data && events.length === 0 && <Kosong judul="Belum ada catatan." />}
        {events.length > 0 && (
          <ol className="flex flex-wrap gap-y-3">
            {events.map((e, i) => (
              <Mata key={e.seq} e={e} s={status[e.seq] ?? "belum"} disegel={checkpoints.some((c) => c.seq === e.seq)} sNanti={events[i + 1] ? (status[events[i + 1]!.seq] ?? "belum") : null} dibaca={dibaca?.seq === e.seq} onBaca={() => setBaca(e.seq)} />
            ))}
          </ol>
        )}

        {dibaca && (
          <div className="grid gap-x-10 gap-y-4 border-t border-line pt-6 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <p className="text-label-m text-ink-3">#{dibaca.seq}</p>
            <div className="flex flex-col gap-1">
              <p className="text-body-m text-ink">
                {namaEntri(dibaca)}: {aslinya && <s className="mr-1.5 text-ink-3">{namaStatus(aslinya.to_status)}</s>}
                <span className={cn("font-medium", aslinya && "text-[var(--color-status-pelanggaran-fg)]")}>{namaStatus(dibaca.to_status)}</span>
                {!aslinya && dibaca.from_status && dibaca.from_status === dibaca.to_status && <span className="text-ink-3">, foto atau cerita diperiksa</span>}
                {!aslinya && dibaca.from_status && dibaca.from_status !== dibaca.to_status && <span className="text-ink-3">, sebelumnya {namaStatus(dibaca.from_status).toLowerCase()}</span>}
              </p>
              <p className="tabular-nums text-body-s text-ink-3">{waktu(dibaca.ts)}</p>
            </div>
            <p className="tabular-nums text-data-s text-ink-3 sm:text-right" title={dibaca.hash}>
              <span className="block text-label-s">Sidik jari (hash)</span>
              {pendekHash(dibaca.hash, 10)}
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-20">
        <section aria-labelledby="judul-cara" className="flex flex-col gap-4">
          <h2 id="judul-cara" className="text-h3 text-ink">
            Kok bisa ketahuan?
          </h2>
          <p className="max-w-[56ch] text-body-m text-ink-2">
            Tiap catatan punya sidik jari yang dihitung dari isinya dan dari sidik jari catatan sebelumnya. Ubah satu huruf saja, sidik jarinya beda, dan semua sesudahnya ikut putus.
          </p>
          <p className="max-w-[56ch] text-body-m text-ink-2">Pemeriksaannya jalan di perangkatmu sendiri, jadi kamu tidak perlu percaya kata server.</p>
        </section>

        <section aria-labelledby="judul-cp" className="flex flex-col gap-4">
          <h2 id="judul-cp" className="text-h3 text-ink">
            Untuk yang mau memeriksa sendiri
          </h2>
          {cp.memuat && <Kerangka baris={3} />}
          {cp.data && checkpoints.length === 0 && <p className="text-body-s text-ink-2">Belum ada segel. Segel dibuat tiap 20 catatan atau 24 jam.</p>}
          <dl className="flex flex-col divide-y divide-line border-y border-line text-body-s">
            <div className="flex flex-col gap-1 py-3.5">
              <dt className="text-ink-3">Rumus sidik jari</dt>
              <dd className="tabular-nums text-ink">hᵢ = SHA256(hᵢ₋₁ ‖ JCS(isiᵢ) ‖ tsᵢ)</dd>
            </div>
            {[...checkpoints].reverse().map((c) => (
              <div key={c.seq} className="flex flex-col gap-1 py-3.5">
                <dt className="text-ink-3">
                  Segel sampai catatan #{c.seq}, {waktu(c.ts)}
                </dt>
                <dd className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums text-ink">
                  <span title={c.head_hash}>{pendekHash(c.head_hash, 10)}</span>
                  {c.anchor_commit_url ? (
                    <a href={c.anchor_commit_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-accent-ink hover:underline">
                      Lihat di GitHub
                      <Ikon nama="external" ukuran={12} />
                    </a>
                  ) : (
                    <span className="text-ink-3">belum dipasang di GitHub</span>
                  )}
                </dd>
              </div>
            ))}
            {cp.data?.pubkey && (
              <div className="flex flex-col gap-1 py-3.5">
                <dt className="text-ink-3">Kunci publik Ed25519</dt>
                <dd className="tabular-nums text-data-s break-all text-ink-2">{PUBKEY_CHECKPOINT}</dd>
                {kunciBeda && <dd className="text-[var(--color-status-verifikasi-fg)]">Awas: kunci dari server beda dengan yang ada di README. Pemeriksaan tetap memakai kunci README.</dd>}
              </div>
            )}
          </dl>
          {terakhir && events.some((e) => e.seq > terakhir.seq) && <p className="text-body-s text-ink-3">Catatan sesudah #{terakhir.seq} belum disegel.</p>}
          {log.data && (
            <Tombol varian="secondary" ikon={null} onClick={() => unduhCsv(events)} className="w-fit">
              <Ikon nama="download" ukuran={16} />
              Unduh semua catatan (CSV)
            </Tombol>
          )}
        </section>
      </div>
    </div>
  );
}

const GAYA_MATA: Record<StatusBaris, { ikon: "check" | "x" | "minus" | null; warna: string; label: string }> = {
  belum: { ikon: null, warna: "var(--color-border-strong)", label: "belum diperiksa" },
  cocok: { ikon: "check", warna: "var(--color-status-patuh-fg)", label: "asli" },
  rusak: { ikon: "x", warna: "var(--color-status-pelanggaran-fg)", label: "sudah diubah" },
  terputus: { ikon: "minus", warna: "var(--color-text-muted)", label: "tidak bisa dipercaya, rantainya putus sebelum ini" },
};

/** Satu mata rantai. Sambungannya ke kiri ikut putus kalau catatan sebelumnya rusak. */
function Mata({ e, s, disegel, sNanti, dibaca, onBaca }: { e: StatusEvent; s: StatusBaris; disegel: boolean; sNanti: StatusBaris | null; dibaca: boolean; onBaca: () => void }) {
  const g = GAYA_MATA[s];
  // sambungan ke catatan sesudahnya, jadi tiap baris rata kiri waktu rantainya melipat
  const putus = sNanti === "rusak" || sNanti === "terputus";
  return (
    <li className="flex items-center">
      <button
        type="button"
        onClick={onBaca}
        aria-pressed={dibaca}
        aria-label={`Catatan ${e.seq}, ${namaEntri(e)}, ${g.label}${disegel ? ", disegel" : ""}`}
        className={cn(
          "relative flex size-11 flex-col items-center justify-center rounded-[12px] border-2 text-label-s tabular-nums transition-[background-color,border-color,rotate,translate] duration-base ease-pegas sm:size-12",
          dibaca ? "bg-white/14 text-ink" : "bg-inset/60 text-ink-2 hover:bg-white/8",
          s === "rusak" && "-translate-y-1 rotate-6 bg-[var(--color-status-pelanggaran-bg)]",
        )}
        style={{ borderColor: g.warna, color: s === "belum" ? undefined : g.warna }}
      >
        {g.ikon ? <Ikon nama={g.ikon} ukuran={17} strokeWidth={2.4} /> : e.seq}
        {disegel && <span aria-hidden title="Disegel" className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full border-2 border-surface bg-accent" />}
      </button>
      {sNanti && (
        <span
          aria-hidden
          className={cn("h-[3px] w-3 transition-[opacity,scale,background-color] duration-base sm:w-3.5", putus && "scale-x-50 opacity-25")}
          style={{ background: sNanti === "belum" ? "var(--color-border-strong)" : GAYA_MATA[sNanti].warna }}
        />
      )}
    </li>
  );
}
