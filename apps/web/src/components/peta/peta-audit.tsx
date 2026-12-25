"use client";

import {
  cekKepatuhan,
  type CheckResult,
  type EngineData,
  type LngLat,
  type Polygon,
  type Project,
  type ProjectDetail,
  type Report,
} from "@indramaju/engine";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { muatDataEngine } from "@/lib/data-peta";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { usePeran } from "../peran";
import { StatusPin, type NadaStatus } from "../status";
import { cariPhoton, type HasilTempat } from "./cari-tempat";
import { PanelAwal, PanelProyek, PanelTitik, type KeadaanGambar } from "./panel-peta";
import { GAYA_ZONA, WARNA_LAPORAN, type AksiPeta, type Basemap, type Lapisan } from "./peta-tipe";

const PetaLeaflet = dynamic(() => import("./peta-leaflet"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-land" />,
});

type Pilihan = { jenis: "proyek"; id: string } | { jenis: "titik"; titik: LngLat } | null;

function idProyekDariParam(v: string | null) {
  if (!v) return null;
  return v.startsWith("proyek-") ? v : `proyek-${v.toLowerCase()}`;
}

function titikDariParam(v: string | null): LngLat | null {
  if (!v) return null;
  const [lng, lat] = v.split(",").map(Number);
  return Number.isFinite(lng) && Number.isFinite(lat) ? [lng!, lat!] : null;
}

const kelasKontrol =
  "kotak flex items-center justify-center text-ink-2 transition-colors hover:text-ink";

export function PetaAudit() {
  const sp = useSearchParams();
  const router = useRouter();
  const { peran } = usePeran();

  const daftar = usePermintaan<Project[]>("/api/projects");
  const laporanPublik = usePermintaan<Report[]>("/api/reports");
  const titikLaporan = useMemo(
    () => (laporanPublik.data ?? []).map((r) => ({ id: r.id, titik: r.titik, status: r.status, jenis: r.jenis })),
    [laporanPublik.data],
  );
  const [data, setData] = useState<EngineData | null>(null);
  const [galatData, setGalatData] = useState<string | null>(null);

  useEffect(() => {
    muatDataEngine()
      .then(setData)
      .catch(() => setGalatData("Data zona dan sungai gagal dimuat. Muat ulang halaman."));
  }, []);

  const [lapisan, setLapisan] = useState<Lapisan>({ zona: true, sempadan: true, proyek: true, laporan: true });
  const [basemap, setBasemap] = useState<Basemap>("jalan");
  const [bukaLapisan, setBukaLapisan] = useState(false);
  const [bukaLegenda, setBukaLegenda] = useState(false);
  /** tinggi lembar di HP: 0 = kepala saja, 1 = setengah, 2 = hampir penuh */
  const [tinggi, setTinggi] = useState<0 | 1 | 2>(1);
  const zoomRef = useRef<{ masuk: () => void; keluar: () => void } | null>(null);

  const [pilih, setPilih] = useState<Pilihan>(() => {
    const id = idProyekDariParam(sp.get("proyek"));
    if (id) return { jenis: "proyek", id };
    const t = titikDariParam(sp.get("titik"));
    return t ? { jenis: "titik", titik: t } : null;
  });
  const [aksi, setAksi] = useState<AksiPeta>(() => (pilih?.jenis === "titik" ? { ke: pilih.titik, id: 0 } : null));
  const terbang = useCallback((ke: LngLat, zoom?: number) => setAksi({ ke, zoom, id: Date.now() }), []);

  const [tapak, setTapak] = useState<Polygon | null>(null);
  const [luasLahan, setLuasLahan] = useState("");
  const [simpul, setSimpul] = useState<LngLat[] | null>(null);

  const tulisUrl = useCallback(
    (qs: string) => router.replace(qs ? `/peta?${qs}` : "/peta", { scroll: false }),
    [router],
  );

  // ?cari= dari landing: geocode sekali, ambil hasil pertama
  const cariAwal = sp.get("cari") ?? "";
  const sudahCari = useRef(false);
  useEffect(() => {
    if (!cariAwal || sudahCari.current || pilih) return;
    sudahCari.current = true;
    cariPhoton(cariAwal)
      .then((h) => {
        if (!h[0]) return;
        setPilih({ jenis: "titik", titik: h[0].titik });
        terbang(h[0].titik, 17);
      })
      .catch(() => {});
  }, [cariAwal, pilih, terbang]);

  // terbang ke proyek dari URL begitu daftar tersedia (sekali; pola "state dari render sebelumnya")
  const [terbangAwal, setTerbangAwal] = useState(false);
  if (!terbangAwal && pilih?.jenis === "proyek" && daftar.data) {
    setTerbangAwal(true);
    const p = daftar.data.find((x) => x.id === pilih.id);
    if (p) setAksi({ ke: p.titik, zoom: 17, id: 1 });
  }

  const titikPilih = pilih?.jenis === "titik" ? pilih.titik : null;

  const luasAngka = Number(luasLahan.replace(",", "."));
  const hasilTitik: CheckResult | null = useMemo(() => {
    if (!data || !titikPilih) return null;
    return cekKepatuhan(
      {
        titik: titikPilih,
        tapak: tapak ?? undefined,
        luas_lahan_m2: luasAngka > 0 ? luasAngka : undefined,
        pbg: null,
      },
      data,
    );
  }, [data, titikPilih, tapak, luasAngka]);

  const idProyek = pilih?.jenis === "proyek" ? pilih.id : null;

  // URL diganti dari luar saat sudah di /peta (mis. palet ⌘K): ikuti. Perubahan URL dari
  // klik di peta sendiri sudah sama dengan pilihan sekarang, jadi tidak memicu apa-apa.
  const paramKini = `${sp.get("proyek") ?? ""}|${sp.get("titik") ?? ""}`;
  const [paramLalu, setParamLalu] = useState(paramKini);
  if (paramKini !== paramLalu) {
    setParamLalu(paramKini);
    const id = idProyekDariParam(sp.get("proyek"));
    const t = titikDariParam(sp.get("titik"));
    const samaTitik = (a: LngLat, b: LngLat) => a[0].toFixed(6) === b[0].toFixed(6) && a[1].toFixed(6) === b[1].toFixed(6);
    if (id && id !== idProyek) {
      setPilih({ jenis: "proyek", id });
      setSimpul(null);
      setTinggi(1);
      const p = daftar.data?.find((x) => x.id === id);
      if (p) setAksi({ ke: p.titik, zoom: 17, id: (aksi?.id ?? 0) + 1 });
    } else if (t && !(titikPilih && samaTitik(t, titikPilih))) {
      setPilih({ jenis: "titik", titik: t });
      setTapak(null);
      setLuasLahan("");
      setSimpul(null);
      setTinggi(1);
      setAksi({ ke: t, zoom: 17, id: (aksi?.id ?? 0) + 1 });
    }
  }
  const detail = usePermintaan<ProjectDetail>(idProyek ? `/api/projects/${idProyek}` : null);
  const proyek = daftar.data?.find((p) => p.id === idProyek);
  const hasilProyek: CheckResult | null = useMemo(() => {
    const d = detail.data;
    if (!data || !d) return null;
    return cekKepatuhan(
      { titik: d.titik, tapak: d.tapak ?? undefined, luas_lahan_m2: d.luas_lahan_m2 ?? undefined, hunian_lama: d.hunian_lama, pbg: d.pbg },
      data,
    );
  }, [data, detail.data]);

  /* --- aksi --- */

  const pilihProyek = useCallback(
    (id: string) => {
      setPilih({ jenis: "proyek", id });
      setSimpul(null);
      setTinggi(1);
      const p = daftar.data?.find((x) => x.id === id);
      if (p) terbang(p.titik, 17);
      tulisUrl(`proyek=${id.replace(/^proyek-/, "")}`);
    },
    [daftar.data, terbang, tulisUrl],
  );

  const pilihTitik = useCallback(
    (t: LngLat) => {
      setPilih({ jenis: "titik", titik: t });
      setTapak(null);
      setLuasLahan("");
      setTinggi(1);
      tulisUrl(`titik=${t[0].toFixed(6)},${t[1].toFixed(6)}`);
    },
    [tulisUrl],
  );

  const onKlik = useCallback(
    (t: LngLat) => {
      if (simpul) setSimpul((s) => [...(s ?? []), t]);
      else pilihTitik(t);
    },
    [simpul, pilihTitik],
  );

  const onCari = useCallback(
    (h: HasilTempat) => {
      pilihTitik(h.titik);
      terbang(h.titik, 17);
    },
    [pilihTitik, terbang],
  );

  const tutup = useCallback(() => {
    setPilih(null);
    setSimpul(null);
    setTapak(null);
    tulisUrl("");
  }, [tulisUrl]);

  const gambar: KeadaanGambar = {
    simpul,
    mulai: () => {
      setSimpul([]);
      setBasemap("satelit");
      if (titikPilih) terbang(titikPilih, 19);
    },
    selesai: () => {
      if (!simpul || simpul.length < 3) return;
      setTapak({ type: "Polygon", coordinates: [[...simpul, simpul[0]!]] });
      setSimpul(null);
    },
    urungkan: () => setSimpul((s) => (s ? s.slice(0, -1) : s)),
    batal: () => setSimpul(null),
  };

  const tapakTampil = pilih?.jenis === "proyek" ? (detail.data?.tapak ?? proyek?.tapak ?? null) : tapak;

  return (
    <main id="isi" className="fixed inset-0 z-0">
      <h1 className="sr-only">Peta audit tata ruang Kabupaten Indramayu</h1>
      <div className="absolute inset-0">
        <PetaLeaflet
          basemap={basemap}
          lapisan={lapisan}
          zona={data?.zona ?? null}
          sungai={data?.sungai ?? null}
          proyek={daftar.data ?? []}
          laporan={titikLaporan}
          proyekPilih={idProyek}
          titik={titikPilih}
          tapak={tapakTampil}
          simpulGambar={simpul}
          aksi={aksi}
          onKlik={onKlik}
          onPilihProyek={pilihProyek}
          zoomRef={zoomRef}
        />
      </div>

      {/* kontrol kanan atas */}
      <div className="absolute top-[92px] right-3 z-[500] flex flex-col items-end gap-2 xl:right-4">
        <div className="kotak flex rounded-sm p-1 text-label-s">
          {(["jalan", "satelit"] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBasemap(b)}
              aria-pressed={basemap === b}
              className={cn(
                "flex items-center gap-1.5 rounded-sm px-3 py-1.5 transition-colors",
                basemap === b ? "bg-inverse text-ink-inverse" : "text-ink-2 hover:text-ink",
              )}
            >
              <Ikon nama={b === "jalan" ? "map-pin" : "satellite"} ukuran={14} />
              {b === "jalan" ? "Peta" : "Satelit"}
            </button>
          ))}
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setBukaLapisan((v) => !v)}
            aria-expanded={bukaLapisan}
            aria-label="Atur lapisan peta"
            className={cn(kelasKontrol, "size-10 rounded-sm")}
          >
            <Ikon nama="layers" ukuran={18} />
          </button>
          {bukaLapisan && (
            <fieldset className="kotak absolute top-0 right-12 flex w-52 flex-col gap-1 rounded-sm p-2">
              <legend className="sr-only">Lapisan</legend>
              {(
                [
                  ["zona", "Zona RDTR"],
                  ["sempadan", "Koridor sempadan"],
                  ["proyek", "Pin proyek"],
                  ["laporan", "Laporan warga"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-2 text-label-m text-ink hover:bg-[color-mix(in_oklab,var(--color-text-primary)_6%,transparent)]">
                  {label}
                  <input
                    type="checkbox"
                    checked={lapisan[k]}
                    onChange={(e) => setLapisan((l) => ({ ...l, [k]: e.target.checked }))}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="relative h-5 w-9 rounded-full bg-line-strong transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-focus after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-canvas after:transition-[translate] peer-checked:after:translate-x-4"
                  />
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <div className="kotak hidden flex-col overflow-hidden rounded-sm sm:flex">
          <button type="button" aria-label="Perbesar" onClick={() => zoomRef.current?.masuk()} className="flex size-10 items-center justify-center text-ink-2 hover:text-ink">
            <Ikon nama="plus" ukuran={18} />
          </button>
          <span className="mx-2.5 h-px bg-line" />
          <button type="button" aria-label="Perkecil" onClick={() => zoomRef.current?.keluar()} className="flex size-10 items-center justify-center text-ink-2 hover:text-ink">
            <Ikon nama="minus" ukuran={18} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setBukaLegenda((v) => !v)}
          aria-expanded={bukaLegenda}
          className={cn(kelasKontrol, "h-10 gap-1.5 rounded-sm px-3.5 text-label-s xl:hidden")}
        >
          <Ikon nama="info" ukuran={14} />
          Legenda
        </button>
      </div>

      {/* legenda: selalu terlihat di desktop */}
      <div
        className={cn(
          "kotak absolute right-3 z-[500] w-60 flex-col gap-3 rounded-sm p-4 xl:right-4 xl:bottom-7 xl:flex",
          bukaLegenda ? "top-[272px] flex" : "hidden",
          "xl:top-auto",
        )}
      >
        <Legenda />
      </div>

      {/* panel kiri (desktop) / lembar bawah (mobile) */}
      <aside
        aria-label="Hasil audit"
        className={cn(
          "kotak absolute z-[600] flex flex-col overflow-hidden rounded-md",
          "inset-x-2 bottom-[82px] xl:inset-x-auto xl:top-[92px] xl:left-4 xl:max-h-none xl:w-[400px]",
          ["max-h-11", "max-h-[46dvh]", "max-h-[calc(100dvh-180px)]"][tinggi],
        )}
      >
        <div className="flex h-11 shrink-0 items-center gap-2 border-b-[1.5px] border-line-strong px-3">
          <p className="min-w-0 flex-1 truncate text-label-m text-ink">
            {pilih?.jenis === "proyek" ? (proyek?.nama_fiktif ?? "Proyek") : pilih ? "Titik pilihan" : "Peta audit"}
          </p>
          <span className="shrink-0 text-label-s text-ink-3">Dataset simulasi</span>
          <div className="flex xl:hidden">
            <button type="button" aria-label="Pendekkan panel" disabled={tinggi === 0} onClick={() => setTinggi((t) => (t === 2 ? 1 : 0))} className="flex size-9 items-center justify-center disabled:opacity-30">
              <Ikon nama="chevron-down" ukuran={18} />
            </button>
            <button type="button" aria-label="Tinggikan panel" disabled={tinggi === 2} onClick={() => setTinggi((t) => (t === 0 ? 1 : 2))} className="flex size-9 items-center justify-center disabled:opacity-30">
              <Ikon nama="chevron-down" ukuran={18} className="rotate-180" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-6">
          {pilih?.jenis === "proyek" && (
            <PanelProyek proyek={proyek} detail={detail} hasil={hasilProyek} peran={peran} onTutup={tutup} />
          )}
          {pilih?.jenis === "titik" && (
            <PanelTitik
              titik={pilih.titik}
              hasil={hasilTitik}
              galatData={galatData}
              tapak={tapak}
              luasLahan={luasLahan}
              setLuasLahan={setLuasLahan}
              hapusTapak={() => setTapak(null)}
              gambar={gambar}
              onTutup={tutup}
            />
          )}
          {!pilih && <PanelAwal daftar={daftar} cariAwal={cariAwal} onCari={onCari} onPilihProyek={pilihProyek} />}
        </div>
      </aside>
    </main>
  );
}

function ContohZona({ jenis }: { jenis: string }) {
  const g = GAYA_ZONA[jenis]!;
  return (
    <svg aria-hidden width="20" height="12" className="shrink-0">
      <rect x="1" y="1" width="18" height="10" fill={g.warna} fillOpacity="0.2" stroke={g.warna} strokeWidth="1.5" strokeDasharray={g.garis} />
    </svg>
  );
}

function Legenda() {
  const zona: [string, string][] = [
    ["sawah_lindung", "Sawah lindung"],
    ["perlindungan_setempat", "Perlindungan setempat"],
    ["rawan_banjir", "Rawan banjir"],
    ["permukiman", "Permukiman"],
    ["perdagangan_jasa", "Perdagangan & jasa"],
  ];
  const status: [NadaStatus, string][] = [
    ["indikasi_pelanggaran", "Indikasi pelanggaran"],
    ["indikasi_maladministrasi", "Indikasi maladministrasi"],
    ["perlu_verifikasi", "Perlu verifikasi"],
    ["patuh", "Patuh"],
    ["selesai", "Selesai"],
  ];
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <p className="text-label-s text-ink-3">Zona RDTR (simulasi)</p>
        {zona.map(([k, l]) => (
          <p key={k} className="flex items-center gap-2 text-label-s text-ink-2">
            <ContohZona jenis={k} />
            {l}
          </p>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-2 text-label-s text-ink-2">
          <span className="h-3 w-5 rounded-sm bg-[#444]/30" />
          Koridor sempadan
        </p>
        <p className="flex items-center gap-2 text-label-s text-ink-2">
          <span className="h-0 w-5 border-t border-dashed border-[#444]" />
          Pita peringatan 1,5×
        </p>
        <p className="flex items-center gap-2 text-label-s text-ink-2">
          <span className="size-3 rounded-full border border-white" style={{ background: WARNA_LAPORAN }} />
          Laporan warga (radius klaster 250 m)
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        {status.map(([k, l]) => (
          <p key={k} className="flex items-center gap-2 text-label-s text-ink-2">
            <StatusPin status={k} className="-my-2 -ml-1.5 scale-[0.65]" />
            {l}
          </p>
        ))}
      </div>
    </>
  );
}
