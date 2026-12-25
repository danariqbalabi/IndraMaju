"use client";

import type { EngineData, LngLat } from "@indramaju/engine";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { muatDataEngine } from "@/lib/data-peta";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { CariTempat } from "./cari-tempat";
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
  tinggi = "h-[360px] sm:h-[440px]",
}: {
  titik: LngLat | null;
  onPilih: (t: LngLat) => void;
  className?: string;
  tinggi?: string;
}) {
  const [data, setData] = useState<EngineData | null>(null);
  const [basemap, setBasemap] = useState<Basemap>("jalan");
  const [aksi, setAksi] = useState<AksiPeta>(() => (titik ? { ke: titik, zoom: 16, id: 0 } : null));

  useEffect(() => {
    muatDataEngine()
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <CariTempat
        onPilih={(h) => {
          onPilih(h.titik);
          setAksi({ ke: h.titik, zoom: 17, id: Date.now() });
        }}
      />
      <div className={cn("relative isolate overflow-hidden rounded-[20px] border border-line", tinggi)}>
        <PetaLeaflet
          basemap={basemap}
          lapisan={{ zona: true, sempadan: true, proyek: false, laporan: false, kecamatan: true }}
          zona={data?.zona ?? null}
          sungai={data?.sungai ?? null}
          kecamatan={null}
          proyek={[]}
          proyekPilih={null}
          titik={titik}
          tapak={null}
          simpulGambar={null}
          aksi={aksi}
          onKlik={onPilih}
          onPilihProyek={() => {}}
        />
        <div className="kaca-pekat absolute top-3 right-3 z-[500] flex rounded-full p-1 text-label-s">
          {(["jalan", "satelit"] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBasemap(b)}
              aria-pressed={basemap === b}
              className={cn("rounded-full px-3 py-1.5", basemap === b ? "bg-inverse text-ink-inverse" : "text-ink-2 hover:text-ink")}
            >
              {b === "jalan" ? "Peta" : "Satelit"}
            </button>
          ))}
        </div>
        {!titik && (
          <p className="kaca-pekat pointer-events-none absolute bottom-3 left-3 z-[500] flex items-center gap-2 rounded-full px-3.5 py-2 text-label-s text-ink">
            <Ikon nama="map-pin" ukuran={14} />
            Klik lokasi di peta
          </p>
        )}
      </div>
    </div>
  );
}
