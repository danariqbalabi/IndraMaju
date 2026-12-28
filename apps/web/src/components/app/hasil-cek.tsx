import {
  AMBANG_SKOR,
  ZONA_PERLU_VERIFIKASI,
  BOBOT,
  KALIMAT_PENDAMPINGAN,
  ATURAN_KDB,
  type CheckItem,
  type CheckResult,
  type DasarHukum,
  type HasilCekLaporan,
  type JenisPemeriksaan,
} from "@indramaju/engine";
import { useId } from "react";
import { angka } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";
import { StatusBadge } from "../status";
import { ChipCek } from "./keadaan";
import { JALUR_DAUN, JALUR_MANGGA } from "../ui/mangga";
import { AngkaNaik } from "./gerak";

// Tampilan hasil mesin M2. Semua angka dari engine; komponen ini hanya menyusun.
// Urutannya: putusan dalam satu kalimat, lalu alasannya, lalu rumusnya. Tiap baris bisa dibuka supaya setiap angka bisa ditelusuri ke rumusnya.

export const NAMA_PEMERIKSAAN: Record<JenisPemeriksaan, string> = {
  zona: "Jenis lahan",
  sempadan: "Jarak ke sungai",
  pantai: "Jarak ke pantai",
  kdb: "Luas bangunan",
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

/** yang bermasalah dibaca lebih dulu */
const URUT = { keras: 0, waspada: 1, netral: 2, aman: 3 } as const;
const IKON_NADA = { keras: "alert", waspada: "clock", aman: "check-circle", netral: "minus" } as const;

const NAMA_ZONA: Record<string, string> = {
  sawah_lindung: "Sawah lindung",
  perlindungan_setempat: "Perlindungan setempat",
  rawan_banjir: "Rawan banjir",
  permukiman: "Permukiman",
  perdagangan_jasa: "Perdagangan & jasa",
  industri: "Industri",
};
const kategoriZona = (kode: CheckItem["nilai"]) => ATURAN_KDB.find((z) => z.kode_zona === kode)?.kategori;

export function nilaiItem(p: Pick<CheckItem, "nilai" | "satuan">) {
  if (p.nilai === null) return "–";
  // kode zona (P-1, R-2) ditulis dengan nama yang dimengerti; kodenya tetap ada di baris kecil
  const zona = kategoriZona(p.nilai);
  if (zona) return NAMA_ZONA[zona] ?? String(p.nilai);
  if (typeof p.nilai === "number" && p.satuan === "m" && p.nilai >= 100) return `${angka(p.nilai, 0)} m`;
  return typeof p.nilai === "number" ? `${angka(p.nilai)}${p.satuan === "%" ? "%" : p.satuan ? ` ${p.satuan}` : ""}` : p.nilai;
}

function batasItem(p: CheckItem) {
  if (p.jenis === "zona" && p.nilai !== null) return `kode zona ${p.nilai}`;
  if (p.batas === null) return null;
  const b = `${angka(p.batas)}${p.satuan === "%" ? "%" : ` ${p.satuan ?? ""}`}`;
  if (p.jenis === "kdb") return `paling luas ${b} dari lahan (KDB)`;
  return `minimal ${b}`;
}

export const WARNA_STATUS: Record<CheckResult["status"], string> = {
  patuh: "patuh",
  perlu_verifikasi: "verifikasi",
  indikasi_pelanggaran: "pelanggaran",
  indikasi_maladministrasi: "maladmin",
};

/** Skor sebagai mangga yang terisi: tinggi isi = skor, warna = status. Angkanya selalu tertulis di sebelahnya. */
function Mangga({ isi, warna }: { isi: number; warna: string }) {
  const id = useId();
  const y = 36.5 - 28.5 * Math.min(1, Math.max(0, isi));
  return (
    <svg aria-hidden width="42" height="53" viewBox="0 0 30 38" className="shrink-0">
      <clipPath id={id}>
        <path d={JALUR_MANGGA} />
      </clipPath>
      <path d={JALUR_MANGGA} fill="var(--color-border-strong)" opacity="0.55" />
      {isi > 0 && (
        <g clipPath={`url(#${id})`}>
          <path key={isi} className="isi-mangga" d={`M-20 ${y}q5 -1.8 10 0t10 0 10 0 10 0 10 0 10 0V60H-20Z`} fill={warna} />
        </g>
      )}
      <path d={JALUR_DAUN} fill="var(--daun)" />
    </svg>
  );
}

/** Peta jenis lahan baru ada di area contoh. Di luar itu risikonya tidak boleh terbaca "0 = aman". */
export const zonaDiketahui = (hasil: { pemeriksaan: Pick<CheckItem, "jenis" | "dihitung">[] }) => !!hasil.pemeriksaan.find((p) => p.jenis === "zona")?.dihitung;

/** Tidak ada yang bermasalah; statusnya "perlu dicek" hanya karena di titik ini belum ada izin yang aktif. */
function tanpaLarangan(hasil: CheckResult) {
  const zona = kategoriZona(hasil.pemeriksaan.find((p) => p.jenis === "zona")?.nilai ?? null);
  return hasil.status === "perlu_verifikasi" && hasil.flags.length === 0 && zonaDiketahui(hasil) && hasil.skor.total < AMBANG_SKOR && !ZONA_PERLU_VERIFIKASI.some((z) => z === zona);
}

/** Hasilnya dalam satu kalimat yang langsung dimengerti. Tetap menyebut keadaan lokasi, bukan menuduh orangnya. */
export function putusan(hasil: CheckResult): string {
  const keras = (j: JenisPemeriksaan) => hasil.pemeriksaan.find((p) => p.jenis === j && p.aturan_keras);
  if (hasil.pendampingan) return "Rumah lama di daerah rawan. Perlu didampingi.";
  if (hasil.status === "indikasi_maladministrasi") return "Izinnya terbit, tapi lokasinya bertentangan dengan aturan.";
  const zona = keras("zona");
  if (zona) return kategoriZona(zona.nilai) === "sawah_lindung" ? "Ini sawah lindung, bukan untuk bangunan." : "Ini lahan yang dilindungi, bukan untuk bangunan.";
  if (keras("sempadan")) return "Terlalu dekat dengan sungai.";
  if (keras("pantai")) return "Terlalu dekat dengan pantai.";
  if (keras("kdb")) return "Bangunannya terlalu besar untuk lahan ini.";
  if (hasil.status === "patuh") return "Tidak ada aturan yang dilanggar di sini.";
  if (hasil.flags.includes("ketidaksesuaian_izin")) return "Bangunannya beda dengan yang tertulis di izin.";
  if (!zonaDiketahui(hasil)) {
    const waspada = hasil.pemeriksaan.some((p) => (p.jenis === "sempadan" || p.jenis === "pantai") && p.komponen > 0);
    return waspada ? "Belum bisa dipastikan. Dekat sungai atau pantai, dan jenis lahannya belum ada di data kami." : "Belum bisa dipastikan. Cukup jauh dari sungai dan pantai, tapi jenis lahannya belum ada di data kami.";
  }
  if (tanpaLarangan(hasil)) return "Tidak ada larangan di sini, tapi izinnya tetap harus diurus.";
  return "Perlu dicek dinas dulu sebelum dibangun.";
}

/** Langkah berikutnya untuk orang yang mau membeli, membangun, atau punya bangunan di sini. */
export function saran(hasil: CheckResult): string {
  const keras = (j: JenisPemeriksaan) => hasil.pemeriksaan.find((p) => p.jenis === j && p.aturan_keras);
  if (hasil.pendampingan) return "Kalau ini rumahmu, kirim penjelasan dan bukti sudah lama tinggal. Dinas membacanya sebelum memutuskan.";
  if (hasil.status === "indikasi_maladministrasi") return "Jangan beli dulu hanya karena izinnya ada. Tanya DPUPR kenapa izin ini bisa terbit.";
  const zona = keras("zona");
  if (zona) return kategoriZona(zona.nilai) === "sawah_lindung" ? "Jangan beli atau bangun dulu. Tanya Dinas Pertanian Indramayu apakah lahan ini sawah lindung." : "Jangan beli atau bangun dulu. Tanya DPUPR Indramayu apa yang boleh di lahan ini.";
  if (keras("sempadan") || keras("pantai")) return `Jangan bangun di titik ini. Pilih titik yang lebih jauh dari ${keras("sempadan") ? "sungai" : "pantai"}, lalu cek lagi.`;
  if (keras("kdb")) return "Kecilkan luas bangunannya, lalu cek syarat izinnya.";
  if (hasil.status === "patuh") return "Tidak ada yang perlu diurus sekarang. Kalau bangunannya mau diubah, cek syarat izinnya lagi.";
  if (hasil.flags.includes("ketidaksesuaian_izin")) return "Kalau ini bangunanmu, tanya DPUPR cara menyesuaikan izinnya. Kalau mau membeli, minta lihat izin terbarunya.";
  if (!zonaDiketahui(hasil)) return "Jangan putuskan dari hasil ini saja. Tanya DPUPR Indramayu atau lihat peta resmi sebelum membeli atau membangun.";
  if (tanpaLarangan(hasil)) return "Lanjut cek syarat izinnya sebelum mulai membangun.";
  return "Tanya DPUPR Indramayu dulu sebelum membeli atau membangun.";
}

function Saran({ hasil }: { hasil: CheckResult }) {
  return (
    <section aria-label="Yang sebaiknya kamu lakukan" className="flex flex-col gap-1 rounded-sm bg-[color-mix(in_oklab,var(--color-accent)_12%,transparent)] px-4 py-3">
      <h3 className="text-label-s text-accent-ink">Yang sebaiknya kamu lakukan</h3>
      <p className="text-body-s text-ink">{saran(hasil)}</p>
    </section>
  );
}

export function SkorRisiko({ hasil, rencana = false }: { hasil: CheckResult; rencana?: boolean }) {
  const bersih = tanpaLarangan(hasil);
  const warna = `var(--color-status-${bersih ? "patuh" : WARNA_STATUS[hasil.status]}-fg)`;
  const terhitung = zonaDiketahui(hasil) || hasil.skor.total > 0;
  return (
    <div className="flex flex-col gap-4">
      <p className="judul text-[25px] leading-[1.2] tracking-[-0.02em] text-balance" style={{ color: warna }}>
        {putusan(hasil)}
      </p>
      <div className="flex items-center gap-3.5">
        <Mangga isi={hasil.skor.total / 100} warna={warna} />
        <p className="flex flex-col">
          <span className="text-label-s text-ink-3">Tingkat risiko</span>
          <span className="flex items-baseline gap-1.5">
            {terhitung ? (
              <>
                {!zonaDiketahui(hasil) && <span className="text-label-s text-ink-3">minimal</span>}
                <AngkaNaik nilai={hasil.skor.total} desimal={1} className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink" />
                <span className="text-label-s whitespace-nowrap text-ink-3">dari 100</span>
              </>
            ) : (
              <span className="text-label-m text-ink">Belum bisa dihitung</span>
            )}
          </span>
        </p>
        <div className="ml-auto flex flex-wrap justify-end gap-1.5">
          {!bersih && !(rencana && hasil.status === "perlu_verifikasi") && <StatusBadge status={hasil.status} />}
          {hasil.flags
            .filter((f) => !(f === "maladministrasi" && hasil.status === "indikasi_maladministrasi"))
            .map((f) => (
              <StatusBadge key={f} status={f} />
            ))}
        </div>
      </div>
    </div>
  );
}

export function RumusSkor({ hasil }: { hasil: CheckResult }) {
  const { skor } = hasil;
  return (
    <details className="group text-ink-2">
      <summary className="flex w-fit list-none items-center gap-1.5 text-label-m text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
        Dari mana angka risikonya?
        <Ikon nama="chevron-down" ukuran={14} className="transition-transform duration-fast group-open:rotate-180" />
      </summary>
      <div className="mt-3 flex flex-col gap-1.5 rounded-sm bg-inset/60 px-4 py-3 tabular-nums text-data-s">
      <span>R = 35z + 30s + 20p + 15k</span>
      <span className="text-ink">
        = 35·{angka(skor.z, 2)} + 30·{angka(skor.s, 2)} + 20·{angka(skor.p, 2)} + 15·{angka(skor.k, 2)} = {angka(skor.total)}
      </span>
      <span className="font-sans text-label-s text-ink-3">
        z jenis lahan, s sungai, p pantai, k luas bangunan. Angka ini hanya untuk mengurutkan; hasilnya ditentukan oleh aturan. Mulai {AMBANG_SKOR}, perlu dicek dinas.
      </span>
      </div>
    </details>
  );
}

/** Rujukan singkat (bagian sebelum ":"), teks lengkap di tooltip */
export function rujukanPendek(r: string) {
  const potong = r.split(/:\s/)[0]!.split(" (")[0]!.replace(/ (ayat|huruf)$/, "");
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
        <Ikon nama={IKON_NADA[nada]} ukuran={18} className="shrink-0" style={{ color: warnaNada[nada] }} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-label-m text-ink">{NAMA_PEMERIKSAAN[p.jenis]}</span>
          {batas && <span className="text-label-s text-ink-3">{batas}</span>}
        </span>
        <span className="flex flex-col items-end">
          <span className="tabular-nums text-data-m font-semibold" style={{ color: nada === "netral" ? undefined : warnaNada[nada] }}>
            {nilaiItem(p)}
          </span>
          {p.aturan_keras && <span className="text-label-s text-[var(--color-status-pelanggaran-fg)]">{kategoriZona(p.nilai) === "sawah_lindung" ? "bukan untuk bangunan" : p.jenis === "kdb" ? "kebesaran" : p.jenis === "zona" ? "dilindungi" : "terlalu dekat"}</span>}
          {!p.dihitung && <span className="text-label-s text-ink-3">belum bisa dicek</span>}
          {p.indikasi_kasar && <span className="text-label-s text-[var(--color-status-verifikasi-fg)]">perkiraan kasar</span>}
        </span>
        <Ikon nama="chevron-down" ukuran={16} className="shrink-0 text-ink-3 transition-transform duration-fast group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-2.5 pb-5 pl-[30px]">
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
    <div className="berurut flex flex-col border-y border-line">
      {[...hasil.pemeriksaan].sort((a, b) => URUT[nadaItem(a)] - URUT[nadaItem(b)]).map((p) => (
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
      <span>{KALIMAT_PENDAMPINGAN}. Penghuni berhak dapat penjelasan dan boleh menjawab. Hasil di bawah hanya dari aturan jarak dan jenis lahan.</span>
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
        Hasil cek otomatis di titik ini
        <span className="shrink-0 tabular-nums text-data-s text-ink">{zonaDiketahui(cek) || cek.skor > 0 ? `risiko ${angka(cek.skor)} dari 100` : "risiko belum bisa dihitung"}</span>
      </p>
      {cek.pendampingan && <Pendampingan />}
      {temuan.length > 0 ? (
        <ul className="flex flex-col gap-1 text-body-s text-ink">
          {temuan.map((p) => (
            <li key={p.jenis}>
              {NAMA_PEMERIKSAAN[p.jenis]}: <span className="tabular-nums">{nilaiItem(p)}</span>
              {p.batas !== null && p.satuan === "m" && ` (minimal ${angka(p.batas)} m)`}
              {p.indikasi_kasar && ", perkiraan kasar"}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-s text-ink-2">Tidak ada aturan lokasi yang dilanggar di titik ini.</p>
      )}
      {!zona?.dihitung && <p className="text-label-s text-ink-3">Belum diketahui apakah ini sawah lindung.</p>}
    </div>
  );
}

/** Ringkasan lengkap: status + flag + skor + daftar pemeriksaan + rumus */
/** rencana: bangunannya belum ada, jadi lencana "Perlu dicek lagi" tidak ditampilkan (izinnya memang belum diajukan) */
export function HasilCek({ hasil, rencana, className }: { hasil: CheckResult; rencana?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {hasil.pendampingan && <Pendampingan />}
      <SkorRisiko hasil={hasil} rencana={rencana} />
      {!rencana && <Saran hasil={hasil} />}
      {hasil.selisih_kdb && (
        <p className="text-body-s text-ink-2">
          Di izinnya, bangunan menutup <span className="tabular-nums text-ink">{angka(hasil.selisih_kdb.kdb_izin)}%</span> lahan. Hasil ukur di peta:{" "}
          <span className="tabular-nums text-ink">{angka(hasil.selisih_kdb.kdb_terukur)}%</span>.
        </p>
      )}
      <DaftarPemeriksaan hasil={hasil} />
      {(zonaDiketahui(hasil) || hasil.skor.total > 0) && <RumusSkor hasil={hasil} />}
    </div>
  );
}
