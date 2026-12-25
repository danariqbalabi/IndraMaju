import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Field } from "@/components/field";
import { Ikon, type NamaIkon } from "@/components/ikon";
import { Logo } from "@/components/logo";
import { StatusBadge, StatusPin, type NadaStatus } from "@/components/status";
import { Tombol } from "@/components/tombol";

// Halaman cek visual komponen vs Figma "Fondasi & Komponen". Bukan untuk pengguna.
export const metadata: Metadata = { title: "Komponen · IndraMaju", robots: { index: false } };

const ikon: NamaIkon[] = [
  "check-circle", "clock", "alert", "file-alert", "not-equal", "check", "search", "layers",
  "arrow-right", "arrow-left", "download", "upload", "shield-check", "chevron-down",
  "chevron-right", "camera", "map-pin", "user", "moon", "info", "hash", "x", "plus", "minus",
  "copy", "commit", "printer", "filter", "menu", "satellite", "waves", "calc", "sawah",
];

const status: NadaStatus[] = [
  "patuh", "perlu_verifikasi", "indikasi_pelanggaran", "indikasi_maladministrasi",
  "ketidaksesuaian_izin", "selesai",
];

function Judul({ children }: { children: string }) {
  return <p className="font-mono text-overline uppercase text-ink-3">{children}</p>;
}

export default function Komponen() {
  // hanya untuk pengembangan; di build produksi halaman ini tidak ada
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="flex flex-col items-start gap-7 p-16">
      <Judul>Ikon · 24 px · stroke 1.75</Judul>
      <div className="flex max-w-[1200px] flex-wrap gap-5">
        {ikon.map((n) => <Ikon key={n} nama={n} label={n} />)}
      </div>
      <Judul>Status · selalu ikon + teks</Judul>
      <div className="flex flex-wrap gap-3">
        {status.map((s) => <StatusBadge key={s} status={s} />)}
      </div>
      <Judul>Pin peta</Judul>
      <div className="flex gap-4 p-1">
        {status.map((s) => <StatusPin key={s} status={s} />)}
      </div>
      <Judul>Tombol · tinggi 44 px</Judul>
      <div className="flex gap-4">
        <Tombol>Coba kasus sampel</Tombol>
        <Tombol varian="secondary">Coba kasus sampel</Tombol>
        <Tombol varian="ghost">Coba kasus sampel</Tombol>
      </div>
      <Judul>Logo · wordmark</Judul>
      <Logo />
      <Judul>Field</Judul>
      <Field label="Luas lahan" satuan="m²" defaultValue="480" inputMode="decimal" className="w-80" />
    </main>
  );
}
