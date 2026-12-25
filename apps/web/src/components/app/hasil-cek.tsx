import {
  AMBANG_SKOR,
  BOBOT,
  KALIMAT_PENDAMPINGAN,
  LABEL_FLAG,
  type CheckItem,
  type CheckResult,
  type DasarHukum,
  type HasilCekLaporan,
  type JenisPemeriksaan,
} from "@indramaju/engine";
import { angka } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { StatusBadge } from "../status";
import { ChipCek } from "./keadaan";
import { AngkaNaik } from "./gerak";

// Tampilan hasil mesin M2. Semua angka dari engine; komponen ini hanya menyusun.
// Tiap baris bisa dibuka ("Cara menghitung") supaya setiap angka bisa ditelusuri ke rumusnya.

export const NAMA_PEMERIKSAAN: Record<JenisPemeriksaan, string> = {
  zona: "Zona RDTR",
  sempadan: "Sempadan sungai",
  pantai: "Sempadan pantai",
  kdb: "KDB",
};

const HURUF: Record<JenisPemeriksaan, "z" | "s" | "p" | "k"> = { zona: "z", sempadan: "s", pantai: "p", kdb: "k" };

function nadaItem(p: CheckItem) {
  if (!p.dihitung) return "netral";
  if (p.aturan_keras) return "keras";
  if (p.komponen > 0) return "waspada";
  return "aman";
}

const warnaNada = {
  keras: "var(--color-status-pelanggaran-fg)",
  waspada: "var(--color-status-verifikasi-fg)",
  aman: "var(--color-status-patuh-fg)",
  netral: "var(--color-text-muted)",
} as const;

export function nilaiItem(p: Pick<CheckItem, "nilai" | "satuan">) {
  if (p.nilai === null) return "–";
  return typeof p.nilai === "number" ? `${angka(p.nilai)}${p.satuan === "%" ? "%" : p.satuan ? ` ${p.satuan}` : ""}` : p.nilai;
}

function batasItem(p: CheckItem) {
  if (p.batas === null) return null;
  const b = `${angka(p.batas)}${p.satuan === "%" ? "%" : ` ${p.satuan ?? ""}`}`;
  if (p.jenis === "sempadan") return `wajib ≥ ${b}`;
  if (p.jenis === "pantai") return `wajib ≥ ${b}`;
  return `maks ${b}`;
}

/** Skor sebagai mangga yang terisi. Bentuk jadinya menyusul (K5); angkanya selalu tertulis di sebelahnya. */
function Mangga({ isi }: { isi: number }) {
  const h = 36 * Math.min(1, Math.max(0, isi));
  return (
    <svg aria-hidden width="30" height="40" viewBox="0 0 30 40" className="shrink-0 text-ink-2">
      <clipPath id="bentuk-mangga">
        <ellipse cx="15" cy="20" rx="12" ry="18" />
      </clipPath>
      <rect x="0" y={38 - h} width="30" height={h} fill="var(--color-border-strong)" clipPath="url(#bentuk-mangga)" />
      <ellipse cx="15" cy="20" rx="12" ry="18" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SkorRisiko({ hasil, ringkas = false }: { hasil: CheckResult; ringkas?: boolean }) {
  const { skor } = hasil;
  const seg: { h: "z" | "s" | "p" | "k"; label: string }[] = [
    { h: "z", label: "Zona" },
    { h: "s", label: "Sempadan" },
    { h: "p", label: "Pantai" },
    { h: "k", label: "KDB" },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Mangga isi={skor.total / 100} />
        <AngkaNaik
          nilai={skor.total}
          desimal={1}
          className={cn("tabular-nums text-ink", ringkas ? "text-data-l" : "text-data-xl")}
        />
        <span className="tabular-nums text-data-s text-ink-3">/100 skor risiko</span>
      </div>
      {/* lebar segmen = bobot; isi = nilai komponen */}
      <div className="flex gap-1" role="img" aria-label={`Skor ${angka(skor.total)} dari 100`}>
        {seg.map(({ h, label }) => (
          <div key={h} className="flex flex-col gap-1.5" style={{ flex: BOBOT[h] }}>
            <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--color-text-primary)_10%,transparent)]">
              <div
                className="h-full rounded-sm transition-[width,background-color] duration-700 ease-out"
                style={{
                  width: `${skor[h] * 100}%`,
                  background: skor[h] >= 1 ? warnaNada.keras : warnaNada.waspada,
                }}
              />
            </div>
            {!ringkas && (
              <span className="tabular-nums text-[10.5px] leading-4 text-ink-3">
                {label} {BOBOT[h]}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function RumusSkor({ hasil }: { hasil: CheckResult }) {
  const { skor } = hasil;
  return (
    <div className="flex flex-col gap-1.5 rounded-sm bg-inset/60 px-4 py-3 tabular-nums text-data-s text-ink-2">
      <span>R = 35z + 30s + 20p + 15k</span>
      <span className="text-ink">
        = 35·{angka(skor.z, 2)} + 30·{angka(skor.s, 2)} + 20·{angka(skor.p, 2)} + 15·{angka(skor.k, 2)} = {angka(skor.total)}
      </span>
      <span className="font-sans text-label-s text-ink-3">
        Skor hanya mengurutkan. Status ditentukan aturan keras dan status izin; ambang perlu verifikasi R ≥ {AMBANG_SKOR}.
      </span>
    </div>
  );
}

/** Rujukan singkat (bagian sebelum ":"), teks lengkap di tooltip */
export function rujukanPendek(r: string) {
  const potong = r.split(/:\s/)[0]!.split(" (")[0]!;
  return potong.length > 96 ? `${potong.slice(0, 94).trimEnd()}…` : potong;
}

export function Dasar({ dasar, lengkap = false }: { dasar: DasarHukum; lengkap?: boolean }) {
  const teks = lengkap ? dasar.rujukan : rujukanPendek(dasar.rujukan);
  return (
    <p className="flex items-start gap-1.5 text-label-s text-ink-3">
      <Ikon nama="file-alert" ukuran={13} className="mt-px shrink-0" />
      <span>
        {dasar.url ? (
          <a
            href={dasar.url}
            target="_blank"
            rel="noreferrer"
            title={dasar.rujukan}
            className="underline decoration-line-strong underline-offset-2 hover:text-ink"
          >
            {teks}
          </a>
        ) : (
          <span title={dasar.rujukan}>{teks}</span>
        )}
        {dasar.status_verifikasi === "cek" && <ChipCek className="ml-1.5" />}
      </span>
    </p>
  );
}

export function BarisPemeriksaan({ p }: { p: CheckItem }) {
  const nada = nadaItem(p);
  const batas = batasItem(p);
  return (
    <details className="group border-t border-line first:border-t-0">
      <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: warnaNada[nada] }} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-label-m text-ink">{NAMA_PEMERIKSAAN[p.jenis]}</span>
          {batas && <span className="text-label-s text-ink-3">{batas}</span>}
        </span>
        <span className="flex flex-col items-end">
          <span className="tabular-nums text-data-m" style={{ color: nada === "netral" ? undefined : warnaNada[nada] }}>
            {nilaiItem(p)}
          </span>
          {p.aturan_keras && <span className="text-label-s text-[var(--color-status-pelanggaran-fg)]">aturan keras</span>}
          {!p.dihitung && <span className="text-label-s text-ink-3">belum dihitung</span>}
          {p.indikasi_kasar && <span className="text-label-s text-[var(--color-status-verifikasi-fg)]">indikasi kasar</span>}
        </span>
        <Ikon nama="chevron-down" ukuran={16} className="shrink-0 text-ink-3 transition-transform duration-fast group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-2.5 pb-4 pl-5">
        <p className="text-body-s text-ink-2">{p.penjelasan}</p>
        <p className="tabular-nums text-data-s text-ink-3">
          {HURUF[p.jenis]} = {angka(p.komponen, 3)} · bobot {BOBOT[HURUF[p.jenis]]}
        </p>
        <Dasar dasar={p.dasar_hukum} lengkap />
      </div>
    </details>
  );
}

export function DaftarPemeriksaan({ hasil }: { hasil: CheckResult }) {
  return (
    <div className="flex flex-col">
      {hasil.pemeriksaan.map((p) => (
        <BarisPemeriksaan key={p.jenis} p={p} />
      ))}
    </div>
  );
}

/** Rumah lama di area berisiko: bahasa pendampingan tampil lebih dulu daripada status teknis (PRD 6.3) */
function Pendampingan() {
  return (
    <p role="note" className="flex items-start gap-2 rounded-sm border border-line p-3.5 text-body-s text-ink">
      <Ikon nama="info" ukuran={16} className="mt-0.5 shrink-0 text-ink-3" />
      <span>{KALIMAT_PENDAMPINGAN}. Penghuni berhak atas penjelasan dan hak jawab; status di bawah hanya hasil aturan jarak dan zona.</span>
    </p>
  );
}

/** Cek otomatis yang tersimpan bersama laporan. Izin tidak ikut diperiksa, jadi hanya menyebut temuan lokasi. */
export function RingkasCek({ cek }: { cek: HasilCekLaporan }) {
  const temuan = cek.pemeriksaan.filter((p) => p.aturan_keras);
  const zona = cek.pemeriksaan.find((p) => p.jenis === "zona");
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-5">
      <p className="flex items-baseline justify-between gap-3 text-label-s text-ink-2">
        Cek otomatis di titik laporan
        <span className="tabular-nums text-data-s text-ink">skor {angka(cek.skor)}</span>
      </p>
      {cek.pendampingan && <Pendampingan />}
      {temuan.length > 0 ? (
        <ul className="flex flex-col gap-1 text-body-s text-ink">
          {temuan.map((p) => (
            <li key={p.jenis}>
              {NAMA_PEMERIKSAAN[p.jenis]}: <span className="tabular-nums">{nilaiItem(p)}</span>
              {p.batas !== null && p.satuan === "m" && ` (minimal ${angka(p.batas)} m)`}
              {p.indikasi_kasar && ", indikasi kasar"}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-s text-ink-2">Tidak ada aturan lokasi yang terlanggar di titik ini.</p>
      )}
      {!zona?.dihitung && <p className="text-label-s text-ink-3">Status sawah lindung di titik ini belum terpetakan.</p>}
    </div>
  );
}

/** Ringkasan lengkap: status + flag + skor + daftar pemeriksaan + rumus */
export function HasilCek({ hasil, className }: { hasil: CheckResult; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {hasil.pendampingan && <Pendampingan />}
      <div className="flex flex-wrap gap-2">
        <StatusBadge status={hasil.status} />
        {hasil.flags
          .filter((f) => !(f === "maladministrasi" && hasil.status === "indikasi_maladministrasi"))
          .map((f) => (
            <StatusBadge key={f} status={f} />
          ))}
      </div>
      <SkorRisiko hasil={hasil} />
      {hasil.selisih_kdb && (
        <p className="text-body-s text-ink-2">
          KDB di PBG <span className="tabular-nums text-ink">{angka(hasil.selisih_kdb.kdb_izin)}%</span>, terukur{" "}
          <span className="tabular-nums text-ink">{angka(hasil.selisih_kdb.kdb_terukur)}%</span> (selisih{" "}
          {angka(hasil.selisih_kdb.selisih)} poin).
          {hasil.flags.includes("ketidaksesuaian_izin") && ` ${LABEL_FLAG.ketidaksesuaian_izin}.`}
        </p>
      )}
      <div>
        <p className="mb-1 text-label-s text-ink-3">Buka tiap baris untuk cara menghitungnya</p>
        <DaftarPemeriksaan hasil={hasil} />
      </div>
      <RumusSkor hasil={hasil} />
    </div>
  );
}
