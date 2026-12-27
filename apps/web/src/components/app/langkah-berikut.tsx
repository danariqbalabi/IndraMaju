import Link from "next/link";
import { halamanDari } from "@/lib/halaman";
import { Ikon } from "../ikon";

// Ujung halaman: ke mana sesudah ini. Nama dan fungsinya sama dengan di menu.

export function LangkahBerikut({ tujuan }: { tujuan: string[] }) {
  return (
    <nav aria-label="Sesudah ini" className="mt-16 grid border-t border-line sm:grid-flow-col sm:auto-cols-fr sm:gap-8 print:hidden">
      {tujuan.map((t) => {
        const h = halamanDari(t)!;
        return (
          <Link key={t} href={t} className="group flex items-start gap-3.5 border-b border-line py-5 sm:border-b-0">
            <Ikon nama={h.ikon} ukuran={20} className="mt-0.5 shrink-0 text-accent-ink" />
            <span className="flex flex-col gap-0.5">
              <span className="text-label-m text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-accent">{h.label}</span>
              <span className="text-body-s text-ink-2">{h.ket}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
