"use client";

import {
  GENESIS_HASH,
  hitungHash,
  LABEL_STATUS_KASUS,
  LABEL_STATUS_KEPATUHAN,
  PUBKEY_CHECKPOINT,
  verifikasiRantai,
  type AuditLogResponse,
  type CheckpointsResponse,
  type IntegrityResult,
  type StatusEvent,
} from "@indramaju/engine";
import { useState } from "react";
import { pendekHash, waktu } from "@/lib/format";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Kerangka, Kosong, KotakGalat } from "../app/keadaan";
import { Ikon } from "../ikon";
import { PilButton } from "../ui/liquid-glass-button";
import { AngkaNaik } from "../app/gerak";

// Verifikasi log audit di browser (M6). Hash tiap entri dihitung ulang di sini;
// putusan akhir (termasuk tanda tangan checkpoint) dari verifikasiRantai di engine.

type StatusBaris = "belum" | "cocok" | "rusak" | "terputus";

const ALASAN: Record<Extract<IntegrityResult, { ok: false }>["alasan"], string> = {
  hash_tidak_cocok: "isi entri berubah: hash yang dihitung ulang tidak sama dengan yang tersimpan",
  prev_hash_putus: "sambungan ke entri sebelumnya putus (entri disisipkan, dihapus, atau diubah urutannya)",
  tanda_tangan_invalid: "tanda tangan checkpoint tidak sah untuk kunci publik ini",
  head_tidak_cocok: "head hash checkpoint tidak cocok dengan rantai",
};

const label = (s: string | null) =>
  s === null ? "–" : ((LABEL_STATUS_KASUS as Record<string, string>)[s] ?? (LABEL_STATUS_KEPATUHAN as Record<string, string>)[s] ?? s);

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
  a.download = "semaruang-log-audit.csv";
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

  return (
    <div className="flex flex-col gap-8">
      {galat && <KotakGalat galat={galat} ulangi={() => (log.galat ? log.ulangi() : cp.ulangi())} />}

      {/* ringkasan + aksi */}
      <section className="kaca flex flex-col gap-6 rounded-[24px] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3" aria-live="polite">
          {!hasil && !jalan && (
            <>
              <p className="text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-ink">
                {log.data ? (<><AngkaNaik nilai={events.length} /> entri status</>) : "Memuat log"}
                {cp.data && <span className="text-ink-3">, {checkpoints.length} checkpoint bertanda tangan</span>}
              </p>
              <p className="text-body-s text-ink-2">Hash tiap entri dihitung ulang di browser kamu, bukan di server.</p>
            </>
          )}
          {jalan && <p className="text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-ink">Menghitung ulang rantai…</p>}
          {hasil?.ok && (
            <>
              <p className="flex items-center gap-3 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--color-status-patuh-fg)]">
                <Ikon nama="shield-check" ukuran={28} />
                Rantai utuh
              </p>
              <p className="text-body-s text-ink-2">
                {hasil.diverifikasi_sampai_seq > 0
                  ? `Terlindungi anchor sampai entri #${hasil.diverifikasi_sampai_seq}. `
                  : "Belum ada checkpoint, jadi rantai belum terlindungi anchor. "}
                {hasil.entri_belum_ter_anchor > 0 && `${hasil.entri_belum_ter_anchor} entri terbaru baru akan terlindungi di checkpoint berikutnya.`}
              </p>
            </>
          )}
          {hasil && !hasil.ok && (
            <>
              <p className="flex items-center gap-3 text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--color-status-pelanggaran-fg)]">
                <Ikon nama="alert" ukuran={28} />
                Rantai rusak di entri #{hasil.seq_rusak}
              </p>
              <p className="max-w-[560px] text-body-s text-ink-2">Penyebab: {ALASAN[hasil.alasan]}.</p>
              {ubahan && (
                <p className="max-w-[560px] text-body-s text-ink-3">
                  Ini simulasi: status entri #{ubahan.seq} diubah di salinan lokal browser kamu, data asli tidak berubah.
                </p>
              )}
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <PilButton type="button" onClick={() => verifikasi(events)} disabled={!log.data || !cp.data || jalan} className="h-12 px-6">
            <Ikon nama="shield-check" ukuran={18} />
            {hasil ? "Verifikasi ulang" : "Verifikasi integritas"}
          </PilButton>
          {log.data && asli.length > 0 && (
            <button
              type="button"
              onClick={ubahan ? kembalikan : simulasiPemalsuan}
              disabled={jalan || !cp.data}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong px-5 text-label-m text-ink hover:border-ink-3 disabled:opacity-50"
            >
              <Ikon nama={ubahan ? "shield-check" : "alert"} ukuran={16} />
              {ubahan ? "Kembalikan data asli" : "Coba palsukan satu entri"}
            </button>
          )}
          {log.data && (
            <button
              type="button"
              onClick={() => unduhCsv(events)}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong px-5 text-label-m text-ink hover:border-ink-3"
            >
              <Ikon nama="download" ukuran={16} />
              Unduh log (CSV)
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        {/* daftar entri */}
        <section aria-labelledby="judul-entri" className="flex min-w-0 flex-col gap-3">
          <h2 id="judul-entri" className="text-h3 text-ink">
            Entri log
          </h2>
          {log.memuat && <Kerangka baris={6} />}
          {log.data && events.length === 0 && <Kosong judul="Log masih kosong." />}
          {events.length > 0 && (
            <ol className="flex flex-col">
              {events.map((e) => {
                const s = status[e.seq] ?? "belum";
                const anchor = checkpoints.some((c) => c.seq === e.seq);
                return (
                  <li
                    key={e.seq}
                    className={cn(
                      "muncul-gulir-kecil grid grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 border-t border-line px-2 py-3 transition-colors duration-300 first:border-t-0",
                      s === "rusak" && "rounded-[12px] border-transparent bg-[var(--color-status-pelanggaran-bg)]",
                    )}
                  >
                    <TandaBaris s={s} />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="text-label-m text-ink">
                        {e.from_status && <span className="text-ink-3">{label(e.from_status)} → </span>}
                        {label(e.to_status)}
                      </p>
                      <p className="flex flex-wrap gap-x-3 tabular-nums text-data-s text-ink-3">
                        <span>{waktu(e.ts)}</span>
                        <span className="truncate">
                          {e.entity_type}:{e.entity_id.length > 14 ? `${e.entity_id.slice(0, 8)}…` : e.entity_id}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 tabular-nums text-data-s">
                      <span className="text-ink-2">#{e.seq}</span>
                      <span className="text-ink-3" title={e.hash}>
                        {pendekHash(e.hash, 6)}
                      </span>
                      {anchor && (
                        <span className="flex items-center gap-1 text-accent-ink">
                          <Ikon nama="commit" ukuran={12} />
                          checkpoint
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* checkpoint */}
        <aside aria-labelledby="judul-cp" className="flex flex-col gap-4">
          <h2 id="judul-cp" className="text-h3 text-ink">
            Checkpoint
          </h2>
          {cp.memuat && <Kerangka baris={3} />}
          {cp.data && checkpoints.length === 0 && (
            <Kosong judul="Belum ada checkpoint.">Checkpoint dibuat tiap 20 entri atau 24 jam, ditandatangani Ed25519, lalu di-commit ke GitHub.</Kosong>
          )}
          <ul className="flex flex-col gap-3">
            {[...checkpoints].reverse().map((c) => (
              <li key={c.seq} className="muncul-gulir flex flex-col gap-2 rounded-[16px] border border-line p-4">
                <p className="flex items-baseline justify-between">
                  <span className="text-label-m text-ink">Sampai entri #{c.seq}</span>
                  <span className="text-label-s text-ink-3">{waktu(c.ts)}</span>
                </p>
                <p className="tabular-nums text-data-s break-all text-ink-3" title={c.head_hash}>
                  head {pendekHash(c.head_hash, 10)}
                </p>
                {c.anchor_commit_url ? (
                  <a href={c.anchor_commit_url} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1.5 text-label-s text-accent-ink hover:underline">
                    <Ikon nama="commit" ukuran={14} />
                    Commit anchor di GitHub
                    <Ikon nama="external" ukuran={12} />
                  </a>
                ) : (
                  <span className="text-label-s text-ink-3">Belum di-anchor</span>
                )}
              </li>
            ))}
          </ul>
          {cp.data?.pubkey && (
            <div className="flex flex-col gap-1.5">
              <p className="text-label-s text-ink-3">Kunci publik Ed25519</p>
              <p className="rounded-[12px] bg-inset/60 px-3 py-2 tabular-nums text-data-s break-all text-ink-2">{PUBKEY_CHECKPOINT}</p>
              <p className="text-label-s text-ink-3">
                {kunciBeda
                  ? "Peringatan: kunci dari server berbeda dengan kunci yang dipublikasikan di README. Verifikasi tetap memakai kunci README."
                  : "Sama dengan kunci di README; browser memakai kunci ini, bukan kiriman server."}
              </p>
            </div>
          )}
          {terakhir && (
            <p className="text-label-s text-ink-3">
              Entri setelah #{terakhir.seq} belum terlindungi anchor; jendela risikonya sama dengan interval checkpoint.
            </p>
          )}
          <details className="group rounded-[16px] border border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-label-m text-ink [&::-webkit-details-marker]:hidden">
              Cara kerjanya
              <Ikon nama="chevron-down" ukuran={16} className="text-ink-3 transition-transform group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-2 px-4 pb-4 text-body-s text-ink-2">
              <p className="tabular-nums text-data-s text-ink">hᵢ = SHA256(hᵢ₋₁ ‖ JCS(isiᵢ) ‖ tsᵢ)</p>
              <p>Mengubah satu entri mengubah hash-nya, sehingga sambungan ke entri berikutnya putus.</p>
              <p>Head hash ditandatangani dan di-commit ke repo publik, jadi riwayat git jadi saksi di luar basis data.</p>
            </div>
          </details>
        </aside>
      </div>
    </div>
  );
}

function TandaBaris({ s }: { s: StatusBaris }) {
  const gaya: Record<StatusBaris, { ikon: "check" | "x" | "minus" | null; warna: string; label: string }> = {
    belum: { ikon: null, warna: "var(--color-border-strong)", label: "belum diperiksa" },
    cocok: { ikon: "check", warna: "var(--color-status-patuh-fg)", label: "cocok" },
    rusak: { ikon: "x", warna: "var(--color-status-pelanggaran-fg)", label: "tidak cocok" },
    terputus: { ikon: "minus", warna: "var(--color-text-muted)", label: "tidak bisa dipercaya, rantai putus sebelumnya" },
  };
  const g = gaya[s];
  return (
    <span
      role="img"
      aria-label={g.label}
      className={cn("mt-0.5 flex size-6 items-center justify-center rounded-full border-2", s !== "belum" && "animate-[centang_260ms_var(--ease-out)_both]")}
      style={{ borderColor: g.warna, color: g.warna }}
    >
      {g.ikon && <Ikon nama={g.ikon} ukuran={13} strokeWidth={2.5} />}
    </span>
  );
}
