import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { LatarAurora } from "@/components/landing/aurora";
import { KonturHero } from "@/components/landing/kontur-hero";
import { LatarPola } from "@/components/landing/latar-pola";
import { KakiSitus } from "@/components/app/kaki";
import { CariLokasi } from "@/components/landing/cari-lokasi";
import { KasusSampel } from "@/components/landing/sampel";
import { StatusPin } from "@/components/status";
import { SaatTerlihat } from "@/components/landing/saat-terlihat";
import { BagianPerangkat } from "@/components/landing/bagian-perangkat";
import { Masalah } from "@/components/landing/masalah";
import { RoadmapSungai } from "@/components/landing/roadmap-sungai";
import { CobaPeran } from "@/components/landing/coba-peran";
import { LiquidButton, PilButton } from "@/components/ui/liquid-glass-button";

// Beranda: satu cerita dari atas ke bawah.
// 1 apa ini (hero) → 2 kenapa perlu (masalah) → 3 cara kerja (roadmap sungai, 6 langkah)
// → 4 satu aplikasi di laptop dan HP → 5 coba sebagai Warga/Dinas/Pengembang → 6 penutup.
// Referensi gaya: section fitur Plasmic + komponen 21st.dev (lihat README); isi, ilustrasi,
// dan adegan 3D-nya buatan sendiri.

const SUMBER = ["UU 41/2009", "Perda 9/2024", "Perbup 50/2023", "Permen PUPR 28/2015", "Perpres 51/2016", "OpenStreetMap"];

const JUDUL = ["Cek", "dulu", "tanahnya,", "sebelum"];

/** urutan muncul hero: blur → tajam sambil naik sedikit */
function masuk(tunda: number): React.CSSProperties {
  return { animation: `masuk-kabur 800ms var(--ease-out) ${tunda}ms both` };
}

const judulBesar = "text-[38px] leading-[1.05] font-medium tracking-[-0.03em] text-balance md:text-[56px]";

export default function Beranda() {
  return (
    // -mt = tinggi header: hero (aurora + kontur) menembus ke belakang header kaca
    <main id="beranda" className="relative isolate -mt-[68px] overflow-x-clip text-white">
      <LatarAurora />
      <LatarPola />

      {/* 1. hero: apa ini, dalam satu kalimat */}
      <section className="relative flex items-center px-5 pt-[136px] pb-16 md:pt-[168px] lg:min-h-[calc(100svh-150px)] lg:pt-[124px] lg:pb-10">
        <KonturHero />
        <div className="relative z-10 mx-auto flex max-w-[920px] flex-col items-center text-center">
          <p
            style={masuk(0)}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/70 backdrop-blur-md"
          >
            <span className="size-1.5 rounded-full bg-[#6ccbcf] shadow-[0_0_10px_#6ccbcf]" />
            Cek lahan dan izin bangunan · Kabupaten Indramayu
          </p>
          <h1 className="text-[40px] leading-[1.04] font-medium tracking-[-0.035em] text-balance sm:text-[52px] md:text-[66px]">
            {JUDUL.map((k, i) => (
              <span key={i} className="inline-block" style={masuk(80 + i * 60)}>
                {k}&nbsp;
              </span>
            ))}
            <span className="teks-aurora inline-block" style={masuk(80 + JUDUL.length * 60)}>
              sawahnya
            </span>{" "}
            <span className="inline-block" style={masuk(140 + JUDUL.length * 60)}>
              hilang.
            </span>
          </h1>
          <p style={masuk(620)} className="mt-6 max-w-[600px] text-[17px] leading-relaxed text-white/60 md:text-[18px]">
            Pilih lokasi di Indramayu, lihat apakah masuk sawah lindung, sempadan sungai, atau sempadan pantai. Laporkan yang janggal, lalu pantau
            sampai instansi menindaklanjuti.
          </p>
          <div style={masuk(740)} className="mt-9 flex w-full justify-center">
            <CariLokasi />
          </div>
          {/* satu ajakan utama (kasus contoh A, paling lengkap untuk demo) + satu sekunder */}
          <div style={masuk(860)} className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <PilButton asChild className="group h-12 px-6">
              <Link href="/peta?proyek=a">
                <StatusPin status="indikasi_pelanggaran" className="-ml-1 scale-[0.85]" />
                Coba kasus contoh
                <Ikon nama="arrow-right" ukuran={17} className="transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </PilButton>
            <LiquidButton asChild>
              <a href="#alur">
                Lihat cara kerjanya
                <Ikon nama="chevron-down" ukuran={16} />
              </a>
            </LiquidButton>
          </div>
          <div style={masuk(960)} className="mt-7">
            <KasusSampel />
          </div>
        </div>
      </section>

      {/* sumber aturan & data */}
      <section aria-label="Sumber aturan dan data" className="px-5 pt-6 pb-2">
        <p className="text-center text-label-s text-white/40">Dihitung dari aturan dan data terbuka</p>
        <ul className="mx-auto mt-5 flex max-w-[980px] flex-wrap items-center justify-center gap-x-9 gap-y-3 text-white/55">
          {SUMBER.map((s, i) => (
            <li key={s} style={masuk(1000 + i * 70)} className="font-serif text-[18px] tracking-[0.01em] italic">
              {s}
            </li>
          ))}
        </ul>
      </section>

      {/* 2. kenapa perlu */}
      <Masalah />

      {/* 3. cara kerja: enam langkah di sepanjang aliran sungai */}
      <RoadmapSungai />

      {/* 4. satu aplikasi, laptop dan HP */}
      <BagianPerangkat
        judul={
          <>
            <h2 className={judulBesar}>
              Satu aplikasi, <span className="teks-aurora">di laptop dan HP</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[460px] text-[17px] leading-relaxed text-white/55">
              Tanpa unduhan, tanpa akun. Tampilannya menyesuaikan layar, kasus dan datanya tetap sama.
            </p>
          </>
        }
      />

      {/* 5. coba sebagai warga, dinas, atau pengembang */}
      <CobaPeran />

      {/* 6. penutup */}
      <section className="relative px-5 pt-20 pb-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -bottom-40 -z-10 h-[720px] bg-[radial-gradient(45%_45%_at_50%_50%,rgb(108_203_207/0.14),transparent_100%)]"
        />
        <SaatTerlihat className="mx-auto flex max-w-[760px] flex-col items-center text-center">
          <h2 className={judulBesar} style={{ animation: "naik 700ms var(--ease-out) both" }}>
            Peta dan aturannya <span className="teks-aurora">terbuka</span>.
          </h2>
          <p
            className="mt-4 max-w-[440px] text-[17px] leading-relaxed text-white/55"
            style={{ animation: "naik 700ms var(--ease-out) 100ms both" }}
          >
            Mulai dari satu alamat, atau unduh datanya dan periksa sendiri.
          </p>
          <div
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
            style={{ animation: "naik 700ms var(--ease-out) 200ms both" }}
          >
            <PilButton asChild className="h-12 px-7">
              <Link href="/peta">
                Buka peta audit
                <Ikon nama="arrow-right" ukuran={18} />
              </Link>
            </PilButton>
            <LiquidButton asChild ukuran="lg">
              <Link href="/data">Lihat data terbuka</Link>
            </LiquidButton>
          </div>
        </SaatTerlihat>
      </section>

      <KakiSitus />
    </main>
  );
}
