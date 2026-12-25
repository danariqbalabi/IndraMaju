import Link from "next/link";
import { halamanDari } from "@/lib/halaman";
import { Ikon } from "../ikon";

// "Langkah berikutnya" di ujung halaman, supaya tidak ada halaman buntu.

type Tujuan = { href: string; /** kenapa ke sana sekarang */ ket: string; label?: string };

export function LangkahBerikut({ tujuan, judul = "Langkah berikutnya" }: { tujuan: Tujuan[]; judul?: string }) {
  return (
    <nav aria-label={judul} className="mt-12 border-t-[1.5px] border-line-strong pt-5 print:hidden">
      <p className="text-label-m text-ink">{judul}</p>
      <ul className="mt-2">
        {tujuan.map((t) => (
          <li key={t.href} className="border-b border-line last:border-b-0">
            <Link href={t.href} className="flex items-center gap-3 py-3 hover:underline">
              <span className="flex flex-1 flex-col sm:flex-row sm:gap-3">
                <span className="text-label-m text-ink sm:w-40">{t.label ?? halamanDari(t.href.split("?")[0]!)?.label ?? t.href}</span>
                <span className="text-body-s text-ink-2">{t.ket}</span>
              </span>
              <Ikon nama="arrow-right" ukuran={16} className="shrink-0 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
