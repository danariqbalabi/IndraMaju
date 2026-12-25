"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { koordinat } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "./ikon";
import { cariPhoton, type HasilTempat, POLA_KODE, POLA_KOORD } from "./peta/cari-tempat";

// Palet ⌘K: lompat ke halaman, cek alamat/koordinat di peta, atau buka kode lacak.
// Pakai <dialog> native supaya fokus terkunci, Esc jalan, dan selalu di atas peta.

type Baris = {
  kunci: string;
  label: string;
  detail?: string;
  ikon: NamaIkon;
  warna?: string;
  href: string;
};

export type HalamanPalet = { href: string; label: string; ikon: NamaIkon; warna: string; kata?: string };

const EKSTRA: HalamanPalet[] = [
  { href: "/lapor", label: "Lapor dugaan", ikon: "camera", warna: "from-[#eef0ea] to-[#a9b3ad]", kata: "laporan foto kirim" },
  { href: "/instansi", label: "Kinerja instansi", ikon: "chart", warna: "from-[#7fc6d6] to-[#2e7387]", kata: "sla dinas statistik dasbor" },
  { href: "/", label: "Beranda", ikon: "arrow-left", warna: "from-[#9aa6a1] to-[#55615c]", kata: "landing awal home" },
];

const KATA: Record<string, string> = {
  "/peta": "audit zona sawah lindung sempadan sungai pantai kdb",
  "/pra-cek": "pbg izin syarat bangun rumah sawah",
  "/simulator": "sawah hilang beras gabah padi luas",
  "/izin-janggal": "pbg maladministrasi ketidaksesuaian",
  "/lacak": "kode laporan status",
  "/integritas": "log hash checkpoint verifikasi",
  "/data": "csv unduh geojson aturan lisensi",
  "/portal": "dinas pengembang hak jawab verifikasi",
};

const normal = (s: string) => s.toLowerCase().normalize("NFKD");

export function PaletPerintah({
  buka,
  onTutup,
  halaman,
}: {
  buka: boolean;
  onTutup: () => void;
  halaman: HalamanPalet[];
}) {
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [sorot, setSorot] = useState(0);
  const [tempat, setTempat] = useState<{ q: string; hasil: HasilTempat[]; galat: boolean } | null>(null);

  // sinkron dengan elemen <dialog>
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (buka && !d.open) d.showModal();
    if (!buka && d.open) d.close();
  }, [buka]);

  const teks = q.trim();
  const kode = POLA_KODE.test(teks);
  const koord = POLA_KOORD.exec(teks);

  // alamat (Photon), debounce 300 ms
  useEffect(() => {
    if (teks.length < 3 || kode || koord) return;
    const ac = new AbortController();
    const t = setTimeout(() => {
      cariPhoton(teks, ac.signal)
        .then((hasil) => setTempat({ q: teks, hasil, galat: false }))
        .catch((e: unknown) => {
          if ((e as Error).name !== "AbortError") setTempat({ q: teks, hasil: [], galat: true });
        });
    }, 300);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [teks, kode, koord]);

  const baris: Baris[] = [];
  if (kode) {
    const k = teks.toUpperCase();
    baris.push({ kunci: "kode", label: `Buka laporan ${k}`, detail: "Kode lacak", ikon: "hash", href: `/lacak/${k}` });
  }
  if (koord) {
    const t: [number, number] = [Number(koord[2]), Number(koord[1])];
    baris.push({
      kunci: "koord",
      label: `Cek titik ${koordinat(t)}`,
      detail: "Koordinat",
      ikon: "map-pin",
      href: `/peta?titik=${t[0].toFixed(6)},${t[1].toFixed(6)}`,
    });
  }
  const semuaHalaman = [...halaman, ...EKSTRA.filter((e) => !halaman.some((h) => h.href === e.href))];
  const n = normal(teks);
  for (const h of semuaHalaman) {
    const kata = h.kata ?? KATA[h.href] ?? "";
    if (!n || normal(`${h.label} ${kata}`).includes(n))
      baris.push({ kunci: h.href, label: h.label, detail: "Halaman", ikon: h.ikon, warna: h.warna, href: h.href });
  }
  const tempatKini = tempat && tempat.q === teks && !kode && !koord ? tempat : null;
  const unik = new Map((tempatKini?.hasil ?? []).map((h) => [`${h.nama}|${h.detail}`, h]));
  for (const [i, h] of [...unik.values()].entries()) {
    baris.push({
      kunci: `tempat-${i}`,
      label: h.nama,
      detail: h.detail || "Kabupaten Indramayu",
      ikon: "search",
      href: `/peta?titik=${h.titik[0].toFixed(6)},${h.titik[1].toFixed(6)}`,
    });
  }
  const aktif = Math.min(sorot, Math.max(baris.length - 1, 0));
  const menungguAlamat = teks.length >= 3 && !kode && !koord && !tempatKini;

  // event "close" (Esc, klik latar, atau sesudah pindah halaman) didengar langsung dari elemen
  const saatTutup = useEffectEvent(() => {
    setQ("");
    setSorot(0);
    onTutup();
  });
  useEffect(() => {
    const d = dialog.current;
    const f = () => saatTutup();
    d?.addEventListener("close", f);
    return () => d?.removeEventListener("close", f);
  }, []);

  function jalankan(b: Baris | undefined) {
    if (!b) return;
    router.push(b.href);
    dialog.current?.close();
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSorot((aktif + 1) % Math.max(baris.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSorot((aktif - 1 + baris.length) % Math.max(baris.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      jalankan(baris[aktif]);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      aria-label="Cari halaman, alamat, atau kode lacak"
      className="palet kaca-pekat m-0 mx-auto mt-[12vh] w-[calc(100%-24px)] max-w-[600px] overflow-hidden rounded-[22px] p-0 text-ink backdrop:bg-transparent"
    >
      <div className="flex h-14 items-center gap-3 border-b border-[var(--kaca-garis)] px-5">
        <Ikon nama="search" ukuran={18} className="shrink-0 text-ink-3" />
        <input
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={`${id}-daftar`}
          aria-activedescendant={baris[aktif] ? `${id}-${baris[aktif].kunci}` : undefined}
          aria-label="Cari"
          placeholder="Halaman, alamat, koordinat, atau kode lacak"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSorot(0);
          }}
          onKeyDown={onKey}
          className="h-full min-w-0 flex-1 bg-transparent text-body-m text-ink outline-none placeholder:text-ink-3"
        />
        <kbd className="rounded-md border border-[var(--kaca-garis)] px-1.5 py-0.5 font-sans text-label-s text-ink-3">Esc</kbd>
      </div>

      <ul id={`${id}-daftar`} role="listbox" aria-label="Hasil" className="max-h-[min(420px,55vh)] overflow-y-auto overscroll-contain p-2">
        {baris.map((b, i) => (
          <li
            key={b.kunci}
            id={`${id}-${b.kunci}`}
            role="option"
            aria-selected={i === aktif}
            onPointerMove={() => i !== aktif && setSorot(i)}
            onClick={() => jalankan(b)}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2.5 transition-colors duration-instant",
              i === aktif ? "bg-[color-mix(in_oklab,var(--color-text-primary)_8%,transparent)]" : "",
            )}
          >
            <span
              className={cn(
                "relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-white/15 text-white",
                b.warna ? `bg-gradient-to-b ${b.warna}` : "bg-[color-mix(in_oklab,var(--color-text-primary)_8%,transparent)] text-ink-2",
              )}
            >
              <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
              <Ikon nama={b.ikon} ukuran={16} className="relative" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-label-m text-ink">{b.label}</span>
              {b.detail && <span className="truncate text-label-s text-ink-3">{b.detail}</span>}
            </span>
            {i === aktif && <Ikon nama="arrow-right" ukuran={14} className="shrink-0 text-ink-3" />}
          </li>
        ))}
        {menungguAlamat && <li className="px-3 py-3 text-label-s text-ink-3">Mencari alamat di Kabupaten Indramayu…</li>}
        {tempatKini?.galat && <li className="px-3 py-3 text-label-s text-ink-3">Pencarian alamat sedang tidak tersedia. Coba koordinat atau pilih di peta.</li>}
        {tempatKini && !tempatKini.galat && tempatKini.hasil.length === 0 && baris.length === 0 && (
          <li className="px-3 py-3 text-label-s text-ink-3">Tidak ada yang cocok. Coba nama jalan, desa, atau kode IM-XXXX-XXXX.</li>
        )}
      </ul>

      <p className="flex items-center gap-4 border-t border-[var(--kaca-garis)] px-5 py-2.5 text-label-s text-ink-3">
        <span>↑↓ pilih</span>
        <span>Enter buka</span>
        <span className="ml-auto">Alamat dari Photon, © OpenStreetMap</span>
      </p>
    </dialog>
  );
}
