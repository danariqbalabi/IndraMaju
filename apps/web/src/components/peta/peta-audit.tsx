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
import { NAMA_KEPATUHAN } from "@/lib/bahasa";
import { muatDataEngine } from "@/lib/data-peta";
import { usePermintaan } from "@/lib/klien";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { usePeran } from "../peran";
import { StatusPin, type NadaStatus } from "../status";
import { cariTempat, type HasilTempat } from "@/lib/cari-tempat";
import { CARI_GANGGUAN, POLA_KODE, POLA_KOORD, TIDAK_KETEMU } from "./cari-tempat";
import { PanelAwal, PanelProyek, PanelTitik, type KeadaanGambar } from "./panel-peta";
import { GAYA_ZONA, WARNA_LAPORAN, type AksiPeta, type Basemap, type Lapisan } from "./peta-tipe";

/** hasil berupa nama desa: cukup jauh supaya jalan dan nama di sekitarnya kelihatan */
const ZOOM_DESA = 14;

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
  /** tinggi lembar di HP: 0 = kepala saja, 1 = setengah, 2 = hampir penuh */
  const [tinggi, setTinggi] = useState<0 | 1 | 2>(1);
  const tarik = useRef<{ y: number; geser: boolean } | null>(null);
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
  const [pesanCari, setPesanCari] = useState<string | null>(null);
  const [namaTitik, setNamaTitik] = useState<string | null>(null);
  useEffect(() => {
    if (!cariAwal || sudahCari.current || pilih) return;
    sudahCari.current = true;
    if (POLA_KODE.test(cariAwal.trim())) return router.replace(`/lacak/${cariAwal.trim().toUpperCase()}`);
    const k = POLA_KOORD.exec(cariAwal);
    const cari = k ? Promise.resolve<HasilTempat[]>([{ nama: "", detail: "", titik: [Number(k[2]), Number(k[1])] }]) : cariTempat(cariAwal, { cepat: true });
    cari
      .then((h) => {
        if (!h[0]) return setPesanCari(TIDAK_KETEMU);
        setPilih({ jenis: "titik", titik: h[0].titik });
        // kalau yang ketemu cuma mirip, bilang begitu
        const { nama, daftar } = h[0];
        setNamaTitik(!nama || daftar || nama.toLowerCase().includes(cariAwal.trim().toLowerCase()) ? nama || null : `Hasil terdekat untuk “${cariAwal.trim()}”: ${nama}`);
        terbang(h[0].titik, daftar ? ZOOM_DESA : 17);
      })
      .catch(() => setPesanCari(CARI_GANGGUAN));
  }, [cariAwal, pilih, router, terbang]);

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
      setNamaTitik(null);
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
    (t: LngLat, nama: string | null = null) => {
      setPilih({ jenis: "titik", titik: t });
      setNamaTitik(nama);
      setPesanCari(null);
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
      pilihTitik(h.titik, h.nama === "Koordinat" ? null : h.nama);
      terbang(h.titik, h.daftar ? ZOOM_DESA : 17);
    },
    [pilihTitik, terbang],
  );

  const tutup = useCallback(() => {
    setPilih(null);
    setSimpul(null);
    setTapak(null);
    setPesanCari(null);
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
      <h1 className="sr-only">Cek tanah di Kabupaten Indramayu</h1>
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
          hindariPanel
        />
      </div>

      {/* kontrol kanan atas */}
      <div className="absolute top-[72px] right-3 z-[500] flex flex-col items-end gap-2 lg:top-[88px] lg:right-6">
        <div className="kotak melayang flex rounded-sm p-1 text-label-s">
          {(["jalan", "satelit"] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBasemap(b)}
              aria-pressed={basemap === b}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-[9px] px-3 transition-colors",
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
            onClick={() => {
              setBukaLapisan(!bukaLapisan);
              // di HP lembarnya turun dulu, supaya daftar warnanya kelihatan utuh
              setTinggi(bukaLapisan ? 1 : 0);
            }}
            aria-expanded={bukaLapisan}
            className="kotak melayang flex h-11 items-center gap-2 rounded-sm px-3.5 text-label-s text-ink"
          >
            <Ikon nama={bukaLapisan ? "x" : "layers"} ukuran={17} />
            Arti warna
          </button>
          {bukaLapisan && <ArtiWarna lapisan={lapisan} onUbah={(k, v) => setLapisan((l) => ({ ...l, [k]: v }))} />}
        </div>
        <div className="kotak melayang hidden flex-col overflow-hidden rounded-sm sm:flex">
          <button type="button" aria-label="Perbesar" onClick={() => zoomRef.current?.masuk()} className="flex size-10 items-center justify-center text-ink-2 hover:text-ink">
            <Ikon nama="plus" ukuran={18} />
          </button>
          <span className="mx-2.5 h-px bg-line" />
          <button type="button" aria-label="Perkecil" onClick={() => zoomRef.current?.keluar()} className="flex size-10 items-center justify-center text-ink-2 hover:text-ink">
            <Ikon nama="minus" ukuran={18} />
          </button>
        </div>
      </div>

      {/* panel kiri (desktop) / lembar bawah (mobile) */}
      <aside
        aria-label="Hasil cek"
        className={cn(
          "kotak melayang absolute z-[600] flex flex-col overflow-hidden rounded-md shadow-[var(--bayang-jendela)]",
          "inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] rounded-b-none transition-[max-height] duration-base ease-out lg:inset-x-auto lg:top-[88px] lg:bottom-6 lg:left-6 lg:max-h-none lg:w-[400px] lg:rounded-b-md",
          ["max-h-14", "max-h-[46dvh]", "max-h-[calc(100dvh-140px)]"][tinggi],
        )}
      >
        {/* di HP kepalanya bisa ditarik naik turun, atau diketuk */}
        <div
          className={cn("relative flex shrink-0 touch-none items-center px-3 pt-3 lg:touch-auto lg:pt-2", pilih ? "h-14" : "h-8 lg:hidden")}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button")) return;
            tarik.current = { y: e.clientY, geser: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const s = tarik.current;
            if (!s) return;
            const dy = e.clientY - s.y;
            if (Math.abs(dy) < 44) return;
            setTinggi((k) => Math.min(2, Math.max(0, k + (dy < 0 ? 1 : -1))) as 0 | 1 | 2);
            tarik.current = { y: e.clientY, geser: true };
          }}
          onPointerUp={() => {
            if (tarik.current && !tarik.current.geser) setTinggi((k) => (k === 1 ? 2 : 1));
            tarik.current = null;
          }}
          onPointerCancel={() => (tarik.current = null)}
        >
          <button type="button" aria-label={tinggi === 2 ? "Pendekkan panel" : "Tinggikan panel"} onClick={() => setTinggi((k) => (k === 2 ? 1 : 2))} className="absolute top-0 left-1/2 flex h-6 w-20 -translate-x-1/2 items-center justify-center lg:hidden">
            <span className="h-1 w-10 rounded-full bg-white/30" />
          </button>
          {pilih && (
            <button type="button" onClick={tutup} className="flex h-10 items-center gap-2 rounded-full px-2 text-label-m text-ink-2 transition-colors hover:text-ink">
              <Ikon nama="arrow-left" ukuran={18} />
              Cek tempat lain
            </button>
          )}
        </div>
        <div className={cn("flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-6", pilih ? "lg:pt-2" : "lg:pt-6")}>
          {pilih?.jenis === "proyek" && (
            <PanelProyek proyek={proyek} detail={detail} hasil={hasilProyek} peran={peran} />
          )}
          {pilih?.jenis === "titik" && (
            <PanelTitik
              titik={pilih.titik}
              nama={namaTitik}
              pantai={data?.pantai ?? null}
              contoh={daftar.data ?? []}
              onContoh={pilihProyek}
              hasil={hasilTitik}
              galatData={galatData}
              tapak={tapak}
              luasLahan={luasLahan}
              setLuasLahan={setLuasLahan}
              hapusTapak={() => setTapak(null)}
              gambar={gambar}
            />
          )}
          {!pilih && <PanelAwal daftar={daftar} cariAwal={cariAwal} pesanCari={pesanCari} onCari={onCari} onPilihProyek={pilihProyek} />}
        </div>
      </aside>
    </main>
  );
}

function ContohZona({ jenis }: { jenis: string }) {
  const g = GAYA_ZONA[jenis]!;
  return (
    <svg aria-hidden width="20" height="12" className="shrink-0">
      <rect x="1" y="1" width="18" height="10" fill={g.warna} fillOpacity={jenis === "sawah_lindung" ? 0.45 : 0.2} stroke={g.warna} strokeWidth="1.5" strokeDasharray={g.garis} />
    </svg>
  );
}

const ZONA: [string, string][] = [
  ["sawah_lindung", "Sawah lindung, tidak boleh dibangun"],
  ["perlindungan_setempat", "Pinggir sungai dan pantai"],
  ["rawan_banjir", "Rawan banjir"],
  ["permukiman", "Kawasan rumah"],
  ["perdagangan_jasa", "Kawasan toko dan usaha"],
];
const PIN: [NadaStatus, string][] = [
  ["indikasi_pelanggaran", NAMA_KEPATUHAN.indikasi_pelanggaran],
  ["indikasi_maladministrasi", NAMA_KEPATUHAN.indikasi_maladministrasi],
  ["perlu_verifikasi", NAMA_KEPATUHAN.perlu_verifikasi],
  ["patuh", NAMA_KEPATUHAN.patuh],
  ["selesai", "Kasusnya selesai"],
];

/** Keterangan warna sekaligus sakelar lapisannya, jadi satu tempat saja. */
function ArtiWarna({ lapisan, onUbah }: { lapisan: Lapisan; onUbah: (k: keyof Lapisan, v: boolean) => void }) {
  const bagian: { k: keyof Lapisan; judul: string; isi: React.ReactNode }[] = [
    {
      k: "zona",
      judul: "Jenis lahan",
      isi: ZONA.map(([z, l]) => (
        <li key={z} className="flex items-center gap-2.5">
          <ContohZona jenis={z} />
          {l}
        </li>
      )),
    },
    {
      k: "sempadan",
      judul: "Batas aman sungai",
      isi: (
        <li className="flex items-center gap-2.5">
          <span className="h-3 w-5 shrink-0 rounded-[3px] bg-sungai/35" />
          Terlalu dekat untuk membangun
        </li>
      ),
    },
    {
      k: "proyek",
      judul: "Yang sudah dicek",
      isi: PIN.map(([s, l]) => (
        <li key={s} className="flex items-center gap-1.5">
          <StatusPin status={s} className="-my-2.5 -ml-1.5 scale-[0.62]" />
          {l}
        </li>
      )),
    },
    {
      k: "laporan",
      judul: "Laporan warga",
      isi: (
        <li className="flex items-center gap-2.5">
          <span className="mx-1 size-3 shrink-0 rounded-full border border-white" style={{ background: WARNA_LAPORAN }} />
          Satu titik, satu laporan
        </li>
      ),
    },
  ];
  return (
    <div className="kotak absolute top-[calc(100%+8px)] right-0 flex max-h-[min(560px,calc(100dvh-270px))] w-[276px] flex-col gap-4 overflow-y-auto rounded-sm bg-surface p-4 shadow-[var(--bayang-jendela)]">
      {bagian.map((b) => (
        <div key={b.k} className="flex flex-col gap-2">
          <label className="flex cursor-pointer items-center justify-between text-label-m text-ink">
            {b.judul}
            <input type="checkbox" checked={lapisan[b.k]} onChange={(e) => onUbah(b.k, e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden
              className="relative h-5 w-9 rounded-full bg-line-strong transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-focus after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-canvas after:transition-[translate] peer-checked:after:translate-x-4"
            />
          </label>
          {lapisan[b.k] && <ul className="flex flex-col gap-1.5 text-label-s font-normal text-ink-2">{b.isi}</ul>}
        </div>
      ))}
    </div>
  );
}
