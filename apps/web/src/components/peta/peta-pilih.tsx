"use client";

import { posisiTitik, type EngineData, type LngLat } from "@indramaju/engine";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { muatDataEngine } from "@/lib/data-peta";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { CariTempat } from "./cari-tempat";
import { PESAN_LUAR } from "./di-luar";
import type { AksiPeta, Basemap } from "./peta-tipe";

// Peta kecil untuk memilih satu titik (pra-cek, lapor). Zona dan koridor sempadan ikut tampil
// supaya pengguna langsung lihat konteksnya.

const PetaLeaflet = dynamic(() => import("./peta-leaflet"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-land" />,
});

export function PetaPilih({
  titik,
  onPilih,
  className,
  tinggi = "h-[52svh] min-h-[320px] sm:h-[460px]",
}: {
  titik: LngLat | null;
  onPilih: (t: LngLat) => void;
  className?: string;
  tinggi?: string;
}) {
  const [data, setData] = useState<EngineData | null>(null);
  const [basemap, setBasemap] = useState<Basemap>("jalan");
  const [aksi, setAksi] = useState<AksiPeta>(() => (titik ? { ke: titik, zoom: 16, id: 0 } : null));

  const [gps, setGps] = useState<"diam" | "mencari" | "gagal">("diam");
  /** titik terakhir yang ditolak karena di laut atau di luar kabupaten */
  const [ditolak, setDitolak] = useState<"laut" | "luar" | null>(null);

  function coba(t: LngLat, zoom?: number) {
    const posisi = data ? posisiTitik(t, data.pantai) : "dalam";
    setGps("diam");
    if (posisi !== "dalam") return setDitolak(posisi);
    setDitolak(null);
    onPilih(t);
    if (zoom) setAksi({ ke: t, zoom, id: Date.now() });
  }

  function lokasiSaya() {
    if (!navigator.geolocation) return setGps("gagal");
    setGps("mencari");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        coba([p.coords.longitude, p.coords.latitude], 17);
      },
      () => setGps("gagal"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  useEffect(() => {
    muatDataEngine()
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <CariTempat
        onPilih={(h) => coba(h.titik, 17)}
      />
      <div className={cn("relative isolate overflow-hidden rounded-sm border border-line", tinggi)}>
        <PetaLeaflet
          basemap={basemap}
          lapisan={{ zona: true, sempadan: true, proyek: false, laporan: false }}
          zona={data?.zona ?? null}
          sungai={data?.sungai ?? null}
          proyek={[]}
          proyekPilih={null}
          titik={titik}
          tapak={null}
          simpulGambar={null}
          aksi={aksi}
          onKlik={coba}
          onPilihProyek={() => {}}
        />
        <div className="kotak melayang absolute top-3 right-3 z-[500] flex rounded-sm p-1 text-label-s">
          {(["jalan", "satelit"] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBasemap(b)}
              aria-pressed={basemap === b}
              className={cn("rounded-sm px-3 py-1.5", basemap === b ? "bg-inverse text-ink-inverse" : "text-ink-2 hover:text-ink")}
            >
              {b === "jalan" ? "Peta" : "Satelit"}
            </button>
          ))}
        </div>
        <button type="button" onClick={lokasiSaya} disabled={gps === "mencari"} className="kotak melayang absolute right-3 bottom-8 z-[500] flex h-11 items-center gap-2 rounded-full px-4 text-label-m text-ink">
          <Ikon nama="map-pin" ukuran={17} className="text-accent-ink" />
          {gps === "mencari" ? "Mencari…" : "Lokasi saya"}
        </button>
        {!titik && !ditolak && gps !== "gagal" && (
          <p className="kotak melayang pointer-events-none absolute top-3 left-3 z-[500] rounded-sm px-3.5 py-2 text-label-s text-ink">Ketuk lokasinya di peta</p>
        )}
        {ditolak && (
          <p role="alert" className="kotak melayang absolute top-3 left-3 z-[500] max-w-[58%] rounded-sm px-3.5 py-2 text-label-s text-ink">
            {PESAN_LUAR[ditolak].judul} Pilih lokasi lain.
          </p>
        )}
        {gps === "gagal" && (
          <p role="status" className="kotak melayang absolute top-3 left-3 z-[500] max-w-[58%] rounded-sm px-3.5 py-2 text-label-s text-ink">
            Lokasimu tidak terbaca. Ketuk di peta saja.
          </p>
        )}
      </div>
    </div>
  );
}
