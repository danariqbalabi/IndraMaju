"use client";

import { diIndramayu, POLA_KODE_LACAK, type LngLat } from "@indramaju/engine";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { KOTAK_INDRAMAYU } from "@/lib/data-peta";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";

// Cari alamat (geocoder Photon/OSM, hasil di luar Kabupaten Indramayu dibuang), koordinat "lat, lng",
// atau kode lacak laporan (IM-XXXX-XXXX → halaman lacak).

export type HasilTempat = { nama: string; detail: string; titik: LngLat };

export const POLA_KODE = POLA_KODE_LACAK;
export const TIDAK_KETEMU = "Tidak ketemu di Kabupaten Indramayu. Coba nama desa atau jalan lain, atau ketuk langsung di peta.";
export const CARI_GANGGUAN = "Pencarian alamat sedang tidak tersedia. Ketuk langsung di peta saja.";

export const POLA_KOORD = /^\s*(-?\d{1,2}\.\d+)\s*[,\s]\s*(\d{2,3}\.\d+)\s*$/;

export async function cariPhoton(q: string, sinyal?: AbortSignal): Promise<HasilTempat[]> {
  const { barat, selatan, timur, utara } = KOTAK_INDRAMAYU;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=15&bbox=${barat},${selatan},${timur},${utara}`;
  const res = await fetch(url, { signal: sinyal });
  if (!res.ok) throw new Error("photon");
  const j = (await res.json()) as {
    features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[];
  };
  // desa atau kecamatan yang namanya cocok didahulukan daripada jalan dan stasiun
  const cocok = (p: Record<string, string | undefined>) => (p.osm_key === "place" && p.name?.toLowerCase().startsWith(q.trim().toLowerCase()) ? 0 : 1);
  const urut = j.features.filter((f) => diIndramayu(f.geometry.coordinates)).sort((a, b) => cocok(a.properties) - cocok(b.properties));
  return urut.slice(0, 5).map((f) => {
    const p = f.properties;
    const nama = p.name ?? [p.street, p.housenumber].filter(Boolean).join(" ") ?? "Tanpa nama";
    const detail = [p.street && p.name ? p.street : null, p.district, p.city ?? p.county].filter(Boolean).join(", ");
    return { nama: nama || "Tanpa nama", detail, titik: f.geometry.coordinates };
  });
}

export function CariTempat({
  awal = "",
  onPilih,
  className,
}: {
  awal?: string;
  onPilih: (h: HasilTempat) => void;
  className?: string;
}) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState(awal);
  const [hasil, setHasil] = useState<HasilTempat[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [buka, setBuka] = useState(false);
  const [sorot, setSorot] = useState(0);
  const ref = useRef<HTMLInputElement>(null);

  // "/" untuk fokus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || t?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // saran saat mengetik (debounce 350 ms)
  useEffect(() => {
    const teks = q.trim();
    if (teks.length < 3 || POLA_KODE.test(teks) || POLA_KOORD.test(teks)) return;
    const ac = new AbortController();
    const t = setTimeout(() => {
      cariPhoton(teks, ac.signal)
        .then((h) => {
          setHasil(h);
          setGalat(h.length ? null : TIDAK_KETEMU);
          setSorot(0);
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== "AbortError") setGalat(CARI_GANGGUAN);
        });
    }, 350);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [q]);

  function pilih(h: HasilTempat) {
    setBuka(false);
    setQ(h.nama);
    onPilih(h);
  }

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    const teks = q.trim();
    if (POLA_KODE.test(teks)) return router.push(`/lacak/${teks.toUpperCase()}`);
    const k = POLA_KOORD.exec(teks);
    if (k) return pilih({ nama: "Koordinat", detail: teks, titik: [Number(k[2]), Number(k[1])] });
    if (hasil[sorot]) return pilih(hasil[sorot]!);
    // Enter ditekan sebelum sarannya datang: cari sekarang juga
    if (teks.length < 3) return;
    setBuka(true);
    cariPhoton(teks)
      .then((h) => {
        setHasil(h);
        if (h[0]) pilih(h[0]);
        else setGalat(TIDAK_KETEMU);
      })
      .catch(() => setGalat(CARI_GANGGUAN));
  }

  const tampil = buka && q.trim().length >= 3 && (hasil.length > 0 || galat);

  return (
    <form role="search" onSubmit={kirim} className={cn("relative", className)}>
      <div className="flex h-12 items-center gap-2.5 rounded-sm border border-line-strong bg-[color-mix(in_oklab,var(--color-bg-surface)_70%,transparent)] pr-3 pl-4 transition-colors focus-within:border-focus">
        <Ikon nama="search" ukuran={18} className="shrink-0 text-ink-3" />
        <input
          ref={ref}
          type="search"
          role="combobox"
          aria-expanded={!!tampil}
          aria-controls={`${id}-daftar`}
          aria-activedescendant={tampil && hasil[sorot] ? `${id}-${sorot}` : undefined}
          aria-label="Cari alamat, koordinat, atau kode lacak"
          placeholder="Nama desa atau jalan"
          value={q}
          onChange={(e) => {
            const v = e.target.value;
            setQ(v);
            setBuka(true);
            setHasil([]);
            setGalat(null);
          }}
          onFocus={() => setBuka(true)}
          onBlur={() => setTimeout(() => setBuka(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSorot((s) => Math.min(s + 1, hasil.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSorot((s) => Math.max(s - 1, 0));
            } else if (e.key === "Escape") setBuka(false);
          }}
          className="min-w-0 flex-1 bg-transparent text-body-m text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      {tampil && (
        <ul
          id={`${id}-daftar`}
          role="listbox"
          className="kotak melayang absolute inset-x-0 top-[calc(100%+6px)] z-20 flex flex-col overflow-hidden rounded-sm p-1.5"
        >
          {hasil.map((h, i) => (
            <li
              key={`${h.titik.join()}-${i}`}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === sorot}
              onMouseDown={(e) => {
                e.preventDefault();
                pilih(h);
              }}
              onMouseEnter={() => setSorot(i)}
              className={cn("flex cursor-pointer items-start gap-3 rounded-sm px-3 py-2.5", i === sorot && "bg-[color-mix(in_oklab,var(--color-text-primary)_7%,transparent)]")}
            >
              <Ikon nama="map-pin" ukuran={16} className="mt-0.5 shrink-0 text-ink-3" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-label-m text-ink">{h.nama}</span>
                {h.detail && <span className="truncate text-label-s text-ink-3">{h.detail}</span>}
              </span>
            </li>
          ))}
          {hasil.length === 0 && galat && <li className="px-3 py-2.5 text-body-s text-ink-2">{galat}</li>}
          <li className="px-3 pt-1 pb-1.5 text-[11.5px] text-ink-3">Pencarian oleh Photon, data © OpenStreetMap</li>
        </ul>
      )}
    </form>
  );
}
