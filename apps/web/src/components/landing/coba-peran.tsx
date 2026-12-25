"use client";

import type { Peran } from "@semaruang/engine/types";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Ikon, type NamaIkon } from "../ikon";
import { usePeran } from "../peran";
import { SaatTerlihat } from "./saat-terlihat";

// Peran demo langsung dari beranda: satu klik mengganti peran (localStorage, sama dengan
// pemilih di header aplikasi) lalu membuka halaman yang paling relevan untuk peran itu.

const PERAN: {
  peran: Peran;
  judul: string;
  sub: string;
  ikon: NamaIkon;
  bisa: string[];
  ke: string;
  warna: string;
}[] = [
  {
    peran: "warga",
    judul: "Warga",
    sub: "termasuk calon pemohon PBG",
    ikon: "user",
    bisa: ["Cek lokasi dan proyek di peta", "Pra-cek syarat dan retribusi PBG", "Lapor tanpa login, lacak dengan kode"],
    ke: "/peta?proyek=a",
    warna: "#6ccbcf",
  },
  {
    peran: "dinas",
    judul: "Dinas",
    sub: "instansi penata ruang",
    ikon: "check-circle",
    bisa: ["Ambil laporan dari antrean, SLA 5 hari kerja", "Periksa dan setujui foto bukti", "Putuskan kasus: selesai atau ditindaklanjuti"],
    ke: "/portal",
    warna: "#9db0f5",
  },
  {
    peran: "pengembang",
    judul: "Pengembang",
    sub: "pemilik proyek yang dilaporkan",
    ikon: "pena",
    bisa: ["Lihat proyek yang ditandai", "Kirim hak jawab: PBG sah atau kajian drainase", "Jawaban tampil publik di kasus"],
    ke: "/portal",
    warna: "#ea8fc2",
  },
];

export function CobaPeran() {
  const router = useRouter();
  const { peran: sekarang, setPeran } = usePeran();

  return (
    <section id="coba" aria-labelledby="judul-coba" className="scroll-mt-24 px-5 pt-24 pb-8">
      <SaatTerlihat className="mx-auto flex max-w-[1180px] flex-col gap-10">
        <div className="flex flex-col items-center text-center" style={{ animation: "naik 700ms var(--ease-out) both" }}>
          <p className="text-label-s tracking-[0.08em] text-[#6ccbcf] uppercase">Demo tanpa login</p>
          <h2 id="judul-coba" className="mt-3 text-[34px] leading-[1.08] font-medium tracking-[-0.03em] text-balance md:text-[46px]">
            Coba dari sisi mana saja
          </h2>
          <p className="mt-4 max-w-[540px] text-[17px] leading-relaxed text-white/55">
            Pilih peran, langsung masuk. Ganti kapan saja lewat tombol <span className="text-white/80">Peran demo</span> di kanan atas. Setiap aksi Dinas dan Pengembang tercatat di log audit.
          </p>
        </div>

        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
          {PERAN.map((p, i) => {
            const aktif = sekarang === p.peran;
            return (
              <li key={p.peran} className="flex" style={{ animation: `masuk-kabur 800ms var(--ease-out) ${120 + i * 90}ms both` }}>
                <button
                  type="button"
                  onClick={() => {
                    setPeran(p.peran);
                    router.push(p.ke);
                  }}
                  style={{ "--warna": p.warna } as React.CSSProperties}
                  className="group relative flex w-full flex-col gap-6 overflow-hidden rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6 text-left transition-[border-color,background-color,translate] duration-300 ease-out hover:-translate-y-1 hover:border-[color-mix(in_oklab,var(--warna)_45%,transparent)] hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6ccbcf] sm:p-7"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--warna)_22%,transparent),transparent)] opacity-50 transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <span className="relative flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-[15px] bg-[color-mix(in_oklab,var(--warna)_16%,transparent)] text-[var(--warna)] transition-[scale] duration-300 group-hover:scale-110">
                      <Ikon nama={p.ikon} ukuran={22} />
                    </span>
                    {aktif && <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-[11px] text-white/60">peran aktif</span>}
                  </span>
                  <span className="relative flex flex-col gap-1">
                    <span className="text-[24px] leading-tight font-medium text-white">{p.judul}</span>
                    <span className="text-[14px] text-white/45">{p.sub}</span>
                  </span>
                  <ul className="relative flex flex-col gap-2.5">
                    {p.bisa.map((b) => (
                      <li key={b} className="flex gap-2.5 text-[14.5px] leading-snug text-white/65">
                        <Ikon nama="check" ukuran={15} className="mt-0.5 shrink-0 text-[var(--warna)]" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <span
                    className={cn(
                      "relative mt-auto inline-flex h-11 w-fit items-center gap-2 rounded-full px-5 text-label-m transition-[background-color,color] duration-300",
                      "bg-white/[0.07] text-white group-hover:bg-[var(--warna)] group-hover:text-[#0a1215]",
                    )}
                  >
                    Masuk sebagai {p.judul}
                    <Ikon nama="arrow-right" ukuran={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </SaatTerlihat>
    </section>
  );
}
