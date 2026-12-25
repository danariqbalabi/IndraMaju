import Link from "next/link";
import { cn } from "@/lib/utils";
import { Logo } from "../logo";

// Kaki situs: panel kaca yang sama di landing (lengkap) dan layar kerja (ringkas).
// Pola kontur/grid di belakangnya ikut terlihat samar lewat kaca.

const REPO = "https://github.com/danariqbalabi/IndraMaju";

type Tautan = { href: string; label: string; luar?: boolean };

const KOLOM: { judul: string; tautan: Tautan[] }[] = [
  {
    judul: "Cek dan lapor",
    tautan: [
      { href: "/peta", label: "Peta audit" },
      { href: "/pra-cek", label: "Pra-cek PBG" },
      { href: "/simulator", label: "Simulator banjir" },
      { href: "/lapor", label: "Lapor" },
      { href: "/lacak", label: "Lacak laporan" },
    ],
  },
  {
    judul: "Keterbukaan",
    tautan: [
      { href: "/izin-janggal", label: "Izin janggal" },
      { href: "/integritas", label: "Integritas log" },
      { href: "/instansi", label: "Kinerja instansi" },
      { href: "/data", label: "Data terbuka" },
      { href: REPO, label: "Kode sumber", luar: true },
    ],
  },
];

const RINGKAS: Tautan[] = [
  { href: "/data", label: "Data terbuka" },
  { href: "/instansi", label: "Kinerja instansi" },
  { href: "/integritas", label: "Integritas log" },
  { href: REPO, label: "Kode sumber", luar: true },
];

/** Batasan wajib (README + kaki): ringkas, tapi selalu tampil */
const BATASAN =
  "Batasan: registri PBG adalah sandbox (SIMBG belum punya API publik). Status adalah indikasi yang perlu diverifikasi instansi, bukan putusan hukum. Simulator hidrologi bersifat edukatif. Log audit terlindungi anchor sampai checkpoint terakhir.";

const kaca =
  "relative overflow-hidden border border-white/[0.08] bg-[#0d181b]/45 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_30px_80px_-40px_rgb(0_0_0/0.9)] backdrop-blur-xl backdrop-saturate-150";

function TautanKaki({ t, className }: { t: Tautan; className?: string }) {
  const kelas = cn(
    "inline-block rounded text-white/65 transition-[color,translate] duration-200 ease-out hover:translate-x-0.5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6ccbcf]",
    className,
  );
  return t.luar ? (
    <a href={t.href} target="_blank" rel="noreferrer" className={kelas}>
      {t.label}
    </a>
  ) : (
    <Link href={t.href} className={kelas}>
      {t.label}
    </Link>
  );
}

/** cahaya toska samar di pojok panel, senada dengan aurora hero */
function Cahaya() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute -top-40 -left-24 h-80 w-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(108_203_207/0.16),transparent)]"
    />
  );
}

export function KakiSitus({ ringkas = false }: { ringkas?: boolean }) {
  if (ringkas)
    return (
      <footer className="px-3 pt-6 pb-28 sm:px-6 print:hidden">
        <div className={cn(kaca, "mx-auto flex max-w-[1200px] flex-col gap-4 rounded-[22px] px-5 py-4 sm:flex-row sm:items-center sm:justify-between")}>
          <Cahaya />
          <Link href="/" aria-label="IndraMaju, ke beranda" className="relative w-fit rounded">
            <Logo tinggi={30} />
          </Link>
          <nav aria-label="Tautan kaki" className="relative">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-label-m">
              {RINGKAS.map((t) => (
                <li key={t.href}>
                  <TautanKaki t={t} />
                </li>
              ))}
            </ul>
          </nav>
          <p className="relative text-[11px] leading-snug text-white/45 sm:hidden">{BATASAN}</p>
        </div>
        <p className="mx-auto mt-2 hidden max-w-[1200px] px-5 text-[11px] leading-snug text-white/45 sm:block">{BATASAN}</p>
      </footer>
    );

  return (
    <footer className="relative px-3 pt-10 pb-3 sm:px-5">
      <div className={cn(kaca, "mx-auto max-w-[1280px] rounded-[32px] px-6 pt-12 sm:px-10")}>
        <Cahaya />
        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="max-w-[360px]">
            <Logo tinggi={52} />
            <p className="mt-4 text-body-s text-white/55">Audit publik perizinan bangunan dan tata ruang Kabupaten Indramayu.</p>
            <p className="mt-5 inline-flex rounded-full bg-[var(--color-status-verifikasi-bg)] px-2.5 py-1 text-[12px] text-[var(--color-status-verifikasi-fg)]">
              Dataset simulasi
            </p>
          </div>
          {KOLOM.map((k) => (
            <nav key={k.judul} aria-label={k.judul}>
              <p className="text-label-s text-white/40">{k.judul}</p>
              <ul className="mt-4 flex flex-col gap-2.5 text-body-s">
                {k.tautan.map((t) => (
                  <li key={t.href}>
                    <TautanKaki t={t} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="relative mt-10 max-w-[760px] border-t border-white/[0.08] pt-5 text-[12px] leading-relaxed text-white/45">{BATASAN}</p>

        {/* wordmark besar yang tenggelam ke dasar panel */}
        <div
          aria-hidden
          className="pointer-events-none relative mt-12 -mb-[5%] flex justify-center opacity-[0.1] [mask-image:linear-gradient(to_bottom,black_15%,transparent_80%)] select-none"
        >
          <Logo tinggi="auto" className="w-full max-w-[1180px] grayscale" />
        </div>
      </div>
    </footer>
  );
}
