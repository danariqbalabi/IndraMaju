import Link from "next/link";
import { LAINNYA, PANDUAN, UTAMA } from "@/lib/halaman";
import { cn } from "@/lib/utils";
import { Logo } from "../logo";

// Kaki situs: semua halaman dalam satu tempat dan batasan yang wajib selalu tampil.

const REPO = "https://github.com/danariqbalabi/IndraMaju";

const KELOMPOK = [
  { judul: "Untuk warga", isi: [...UTAMA, PANDUAN] },
  { judul: "Transparansi", isi: LAINNYA },
];
const tautan = "inline-block py-1.5 text-label-m text-ink transition-colors hover:text-accent-ink";

export function KakiSitus({ beranda = false }: { beranda?: boolean }) {
  return (
    <footer className={cn("mx-auto grid gap-x-16 gap-y-10 px-5 pb-28 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto] lg:pb-14 print:hidden", beranda ? "max-w-[1280px] pt-10" : "max-w-[1120px] pt-12")}>
      <div className="flex max-w-[400px] flex-col gap-4">
        <Logo className={cn("self-start", beranda ? "h-16" : "h-12")} />
        <p className="text-body-m text-ink">Aplikasi cek tanah dan izin bangunan di Indramayu.</p>
        <p className="text-body-s text-ink-3">
          Hasil di sini baru dugaan yang perlu dicek instansi, bukan putusan hukum. Nama dan lokasi proyeknya rekaan. Data izinnya contoh, bukan data resmi pemerintah.
        </p>
      </div>
      <nav aria-label="Tautan kaki" className="grid grid-cols-2 gap-x-10 sm:gap-x-20">
        {KELOMPOK.map((k) => (
          <div key={k.judul} className="flex flex-col gap-1.5">
            <p className="text-label-s text-ink-3">{k.judul}</p>
            <ul>
              {k.isi.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className={tautan}>
                    {t.label}
                  </Link>
                </li>
              ))}
              {k.isi === LAINNYA && (
                <li>
                  <a href={REPO} target="_blank" rel="noreferrer" className={tautan}>
                    Kode sumber
                  </a>
                </li>
              )}
            </ul>
          </div>
        ))}
      </nav>
    </footer>
  );
}
