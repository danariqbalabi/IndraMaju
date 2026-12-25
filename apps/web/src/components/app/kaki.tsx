import Link from "next/link";

// Kaki situs: tautan keterbukaan dan batasan yang wajib selalu tampil.

const REPO = "https://github.com/danariqbalabi/IndraMaju";
const TAUTAN = [
  { href: "/data", label: "Data terbuka" },
  { href: "/instansi", label: "Kinerja instansi" },
  { href: "/integritas", label: "Integritas log" },
  { href: "/izin-janggal", label: "Izin janggal" },
];

export function KakiSitus() {
  return (
    <footer className="mx-auto max-w-[1200px] px-4 pt-6 pb-28 text-ink-2 sm:px-6 print:hidden">
      <nav aria-label="Tautan kaki" className="border-t-[1.5px] border-line-strong pt-5">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-label-m">
          {TAUTAN.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="hover:underline">
                {t.label}
              </Link>
            </li>
          ))}
          <li>
            <a href={REPO} target="_blank" rel="noreferrer" className="hover:underline">
              Kode sumber
            </a>
          </li>
        </ul>
      </nav>
      <p className="mt-4 max-w-[860px] text-label-s text-ink-3">
        Batasan: registri PBG adalah sandbox (SIMBG belum punya API publik). Status adalah indikasi yang perlu diverifikasi instansi, bukan putusan hukum.
        Angka simulator sawah adalah perkiraan dari rata-rata kabupaten 2025. Log audit terlindungi anchor sampai checkpoint terakhir.
      </p>
    </footer>
  );
}
