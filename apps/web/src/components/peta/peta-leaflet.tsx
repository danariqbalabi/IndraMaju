"use client";

import "leaflet/dist/leaflet.css";
import "./peta.css";

import L from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Circle, CircleMarker, GeoJSON, MapContainer, Marker, Polygon, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import buffer from "@turf/buffer";
import { hitungGS, type LngLat, type Polygon as Poly, type Project, type RiverCollection, type ZoneCollection } from "@indramaju/engine";
import { KOTAK_INDRAMAYU, PUSAT_PETA } from "@/lib/data-peta";
import { NAMA_KASUS } from "@/lib/bahasa";
import { htmlPin } from "./pin";
import { GAYA_ZONA, WARNA_LAPORAN, type AksiPeta, type Basemap, type Lapisan, type TitikLaporan } from "./peta-tipe";

// Peta Leaflet. Komponen ini hanya menggambar; semua keputusan (status, skor) dari engine di induk.

const ll = ([lng, lat]: LngLat): [number, number] => [lat, lng];

type Props = {
  basemap: Basemap;
  lapisan: Lapisan;
  zona: ZoneCollection | null;
  sungai: RiverCollection | null;
  proyek: Project[];
  laporan?: TitikLaporan[];
  proyekPilih: string | null;
  titik: LngLat | null;
  tapak: Poly | null;
  simpulGambar: LngLat[] | null;
  aksi: AksiPeta;
  onKlik: (t: LngLat) => void;
  onPilihProyek: (id: string) => void;
  /** geser titik tuju ke bagian peta yang tidak tertutup panel hasil */
  hindariPanel?: boolean;
  zoomRef?: React.RefObject<{ masuk: () => void; keluar: () => void } | null>;
};

function labelPin(p: Project) {
  const m = /^proyek-([a-z0-9]+)$/i.exec(p.id);
  return m ? m[1]!.toUpperCase() : p.nama_fiktif.slice(0, 2);
}

function Pengendali({
  aksi,
  onKlik,
  zoomRef,
  hindariPanel,
  proyek,
  kosong,
}: Pick<Props, "aksi" | "onKlik" | "zoomRef" | "hindariPanel" | "proyek"> & { kosong: boolean }) {
  const map = useMap();
  map.attributionControl?.setPrefix("Leaflet");
  useMapEvents({ click: (e) => onKlik([e.latlng.lng, e.latlng.lat]) });

  // pane label di atas poligon zona, di bawah pin; tidak menangkap klik
  if (!map.getPane("label")) {
    const pane = map.createPane("label");
    pane.style.zIndex = "450";
    pane.style.pointerEvents = "none";
  }

  useEffect(() => {
    if (!aksi) return;
    const reduksi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = aksi.zoom ?? Math.max(map.getZoom(), 16);
    let tuju = L.latLng(ll(aksi.ke));
    if (hindariPanel) {
      const { x, y } = map.getSize();
      const geser: [number, number] = x >= 1024 ? [-190, 0] : [0, y * 0.2];
      tuju = map.unproject(map.project(tuju, zoom).add(geser), zoom);
    }
    if (reduksi) map.setView(tuju, zoom, { animate: false });
    else map.flyTo(tuju, zoom, { duration: 0.9 });
  }, [aksi, hindariPanel, map]);

  // Belum ada yang dipilih: tampilkan semua pin, di bagian peta yang tidak tertutup panel.
  const sudahTampil = useRef(false);
  useEffect(() => {
    if (!hindariPanel || !kosong || proyek.length < 2) return;
    const { x, y } = map.getSize();
    const opsi: L.FitBoundsOptions =
      x >= 1024 ? { paddingTopLeft: [460, 130], paddingBottomRight: [120, 60] } : { paddingTopLeft: [36, 190], paddingBottomRight: [48, y * 0.54 + 12] };
    const batas = L.latLngBounds(proyek.map((p) => ll(p.titik)));
    const langsung = !sudahTampil.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sudahTampil.current = true;
    if (langsung) map.fitBounds(batas, { ...opsi, animate: false });
    else map.flyToBounds(batas, { ...opsi, duration: 0.9 });
  }, [hindariPanel, kosong, map, proyek]);

  useEffect(() => {
    if (!zoomRef) return;
    zoomRef.current = { masuk: () => map.zoomIn(), keluar: () => map.zoomOut() };
  }, [map, zoomRef]);

  return null;
}

/** Pin yang jaraknya kurang dari ini (px) saling menutupi */
const JARAK_PIN = 56;

/** Geseran tiap pin (px) di zoom sekarang: yang bertumpuk dijajarkan ke samping, yang sendirian tetap di tempatnya. */
function useGeserPin(proyek: Project[]) {
  const map = useMap();
  const langganan = useCallback(
    (kabari: () => void) => {
      map.on("zoomend", kabari);
      return () => void map.off("zoomend", kabari);
    },
    [map],
  );
  const zoom = useSyncExternalStore(langganan, () => map.getZoom());
  return useMemo(() => {
    const geser = new Map<string, number>();
    const sisa = proyek.map((p) => ({ id: p.id, px: map.project(ll(p.titik), zoom) })).sort((a, b) => a.px.x - b.px.x);
    while (sisa.length) {
      const grup = [sisa.shift()!];
      for (let i = 0; i < sisa.length; ) {
        if (grup.some((g) => g.px.distanceTo(sisa[i]!.px) < JARAK_PIN)) {
          grup.push(...sisa.splice(i, 1));
          i = 0;
        } else i++;
      }
      const tengah = grup.reduce((n, g) => n + g.px.x, 0) / grup.length;
      grup.forEach((g, i) => geser.set(g.id, grup.length === 1 ? 0 : Math.round(tengah + (i - (grup.length - 1) / 2) * 68 - g.px.x)));
    }
    return geser;
  }, [map, proyek, zoom]);
}

function PinProyek({ proyek, proyekPilih, onPilihProyek }: Pick<Props, "proyek" | "proyekPilih" | "onPilihProyek">) {
  const geser = useGeserPin(proyek);
  return proyek.map((p) => {
    const status = p.status_kasus === "selesai" ? "selesai" : p.status_kepatuhan;
    const aktif = p.id === proyekPilih;
    return (
      <Marker
        key={`${p.id}-${aktif}-${status}`}
        position={ll(p.titik)}
        zIndexOffset={aktif ? 1000 : 0}
        title={p.nama_fiktif}
        icon={L.divIcon({ className: "pin-ikon", html: htmlPin(status, labelPin(p), aktif), iconSize: [0, 0], iconAnchor: [-(geser.get(p.id) ?? 0), 0] })}
        eventHandlers={{
          click: (e) => {
            L.DomEvent.stopPropagation(e);
            onPilihProyek(p.id);
          },
          keypress: (e) => {
            const k = (e.originalEvent as KeyboardEvent).key;
            if (k === "Enter" || k === " ") onPilihProyek(p.id);
          },
        }}
      />
    );
  });
}

export default function PetaLeaflet(props: Props) {
  const { basemap, lapisan, zona, sungai, proyek, laporan = [], proyekPilih, titik, tapak, simpulGambar, aksi, onKlik, onPilihProyek, zoomRef, hindariPanel } = props;

  // koridor sempadan = buffer garis tengah sebesar offset + GS (d_eff < GS ⇔ d_garis < offset + GS);
  // garis putus-putus = batas pita peringatan 1,5·GS
  const koridor = useMemo(() => {
    if (!sungai) return null;
    const inti: GeoJSON.Feature[] = [];
    const pita: GeoJSON.Feature[] = [];
    for (const f of sungai.features) {
      const gs = f.properties.gs_m ?? hitungGS(f.properties);
      const o = f.properties.offset_m;
      const g = f as unknown as GeoJSON.Feature<GeoJSON.LineString>;
      const a = buffer(g, o + gs, { units: "meters", steps: 6 });
      const b = buffer(g, o + 1.5 * gs, { units: "meters", steps: 6 });
      if (a) inti.push({ ...a, properties: { nama: f.properties.nama_sungai, gs } });
      if (b) pita.push({ ...b, properties: {} });
    }
    return {
      inti: { type: "FeatureCollection", features: inti } as GeoJSON.FeatureCollection,
      pita: { type: "FeatureCollection", features: pita } as GeoJSON.FeatureCollection,
    };
  }, [sungai]);

  // Basemap tanpa API key: Esri Canvas gelap (dibirukan di peta.css, data asli s.d. zoom 16) + lapisan labelnya,
  // atau citra satelit Esri. (CARTO sekarang minta API key.)
  const esri = (layanan: string) => `https://server.arcgisonline.com/ArcGIS/rest/services/${layanan}/MapServer/tile/{z}/{y}/{x}`;
  const ubin =
    basemap === "satelit"
      ? { url: esri("World_Imagery"), label: null, attr: "Citra © Esri, Maxar, Earthstar Geographics", maks: 19 }
      : {
          url: esri("Canvas/World_Dark_Gray_Base"),
          label: esri("Canvas/World_Dark_Gray_Reference"),
          attr: "© Esri, HERE, Garmin, © OpenStreetMap contributors",
          maks: 16,
        };

  const garisAir = "#5db8ea";
  const garisTapak = "#ffffff";

  const ikonTitik = useMemo(() => L.divIcon({ className: "pin-ikon", html: '<span class="titik-cek"></span>', iconSize: [0, 0] }), []);
  const ikonSimpul = useMemo(() => L.divIcon({ className: "pin-ikon", html: '<span class="simpul-tapak"></span>', iconSize: [0, 0] }), []);

  return (
    <>
    <svg aria-hidden width="0" height="0" className="absolute">
      <pattern id="pola-padi" width="34" height="30" patternUnits="userSpaceOnUse">
        <rect width="34" height="30" fill="#7ca845" opacity="0.13" />
        <path d="M9 13V6M9 13c-.5-3-2-4.500-4-5M9 13c.5-3 2-4.500 4-5M26 28v-7M26 28c-.5-3-2-4.500-4-5M26 28c.5-3 2-4.500 4-5" fill="none" stroke="#a6c94c" strokeWidth="1.300" strokeLinecap="round" opacity="0.5" />
      </pattern>
    </svg>
    <MapContainer
      center={ll(PUSAT_PETA)}
      zoom={13}
      minZoom={9.5}
      zoomSnap={0.5}
      maxZoom={19}
      zoomControl={false}
      attributionControl
      maxBounds={[
        // longgar, supaya di HP seluruh kabupaten muat di atas lembar hasil
        [KOTAK_INDRAMAYU.selatan - 0.9, KOTAK_INDRAMAYU.barat - 0.6],
        [KOTAK_INDRAMAYU.utara + 0.6, KOTAK_INDRAMAYU.timur + 0.6],
      ]}
      className={`peta-audit peta-${basemap} h-full w-full ${simpulGambar ? "mode-gambar" : ""}`}
    >
      <TileLayer key={ubin.url} url={ubin.url} attribution={ubin.attr} maxNativeZoom={ubin.maks} maxZoom={19} />
      <Pengendali aksi={aksi} onKlik={onKlik} zoomRef={zoomRef} hindariPanel={hindariPanel} proyek={proyek} kosong={!proyekPilih && !titik && !simpulGambar} />

      {lapisan.zona && zona && (
        <GeoJSON
          key={`zona-${basemap}`}
          data={zona as unknown as GeoJSON.FeatureCollection}
          interactive={false}
          style={(f) => {
            const { warna: w, garis } = GAYA_ZONA[(f?.properties as { kategori: string }).kategori] ?? { warna: "#6b6b6b" };
            // sawah lindung bermotif padi, jadi terbaca tanpa legenda dan tanpa bergantung pada warna
            const sawah = w === GAYA_ZONA.sawah_lindung!.warna;
            return { color: w, weight: sawah ? 2 : 1.5, opacity: 0.85, dashArray: garis, fillColor: sawah ? "url(#pola-padi)" : w, fillOpacity: sawah ? 1 : basemap === "satelit" ? 0.24 : 0.12 };
          }}
        />
      )}

      {lapisan.sempadan && koridor && sungai && (
        <>
          <GeoJSON
            data={koridor.pita}
            interactive={false}
            style={{ color: garisAir, weight: 1, opacity: 0.55, dashArray: "3 5", fill: false }}
          />
          <GeoJSON
            data={koridor.inti}
            interactive={false}
            style={{ stroke: false, fillColor: garisAir, fillOpacity: 0.24 }}
          />
          <GeoJSON
            data={sungai as unknown as GeoJSON.FeatureCollection}
            interactive={false}
            style={{ color: garisAir, weight: 2, opacity: 0.95 }}
          />
        </>
      )}

      {tapak && (
        <Polygon
          positions={tapak.coordinates[0]!.map(ll)}
          interactive={false}
          pathOptions={{ color: garisTapak, weight: 2, fillColor: garisTapak, fillOpacity: 0.18 }}
        />
      )}

      {simpulGambar && simpulGambar.length > 0 && (
        <>
          <Polyline
            positions={[...simpulGambar, ...(simpulGambar.length > 2 ? [simpulGambar[0]!] : [])].map(ll)}
            interactive={false}
            pathOptions={{ color: garisTapak, weight: 2, dashArray: "5 5" }}
          />
          {simpulGambar.map((s, i) => (
            <Marker key={i} position={ll(s)} icon={ikonSimpul} interactive={false} keyboard={false} />
          ))}
        </>
      )}

      {lapisan.laporan &&
        laporan.map((r) => (
          <Circle
            key={`r-${r.id}`}
            center={ll(r.titik)}
            radius={250}
            interactive={false}
            pathOptions={{ color: WARNA_LAPORAN, weight: 1, opacity: 0.35, dashArray: "2 6", fillColor: WARNA_LAPORAN, fillOpacity: 0.03 }}
          />
        ))}
      {lapisan.laporan &&
        laporan.map((r) => (
          <CircleMarker
            key={`t-${r.id}`}
            center={ll(r.titik)}
            radius={5}
            bubblingMouseEvents={false}
            pathOptions={{ color: "#0d1b2e", weight: 2, fillColor: WARNA_LAPORAN, fillOpacity: 0.95 }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              Laporan warga: {(NAMA_KASUS as Record<string, string>)[r.status]?.toLowerCase()}
            </Tooltip>
          </CircleMarker>
        ))}

      {lapisan.proyek && <PinProyek proyek={proyek} proyekPilih={proyekPilih} onPilihProyek={onPilihProyek} />}

      {ubin.label && <TileLayer key={ubin.label} url={ubin.label} pane="label" maxNativeZoom={16} maxZoom={19} />}
      {titik && !proyekPilih && <Marker position={ll(titik)} icon={ikonTitik} interactive={false} keyboard={false} />}
    </MapContainer>
    </>
  );
}
