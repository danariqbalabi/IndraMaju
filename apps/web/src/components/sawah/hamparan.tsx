import { petakAtap } from "@indramaju/engine";
import { cn } from "@/lib/utils";

// Hamparan sawah: petak yang berubah jadi atap. Dipakai beranda (adegan 2 dan 6) dan simulator,
// jadi gambarnya cukup diganti di satu tempat (K3). Urutan petak yang berubah selalu sama untuk
// benih yang sama, supaya tampilan server dan browser cocok.

const KOLOM = 12;
const BARIS = 5;
const TOTAL = KOLOM * BARIS;
const L = 40;
const T = 28;

function urutan(benih: number) {
  const petak = Array.from({ length: TOTAL }, (_, i) => i);
  let s = benih || 1;
  for (let i = TOTAL - 1; i > 0; i--) {
    s = (s * 48271) % 2147483647;
    const j = s % (i + 1);
    [petak[i], petak[j]] = [petak[j]!, petak[i]!];
  }
  return petak;
}

export function Hamparan({
  bagianAtap,
  benih = 7,
  className,
}: {
  /** 0 = semua sawah, 1 = semua atap */
  bagianAtap: number;
  benih?: number;
  className?: string;
}) {
  const jumlah = petakAtap(bagianAtap, TOTAL);
  const atap = new Set(urutan(benih).slice(0, jumlah));
  return (
    <svg
      viewBox={`0 0 ${KOLOM * L} ${BARIS * T}`}
      role="img"
      aria-label={`Hamparan ${TOTAL} petak: ${TOTAL - jumlah} sawah, ${jumlah} sudah jadi atap`}
      className={cn("block h-auto w-full border-[1.5px] border-line-strong bg-surface text-ink-2", className)}
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: TOTAL }, (_, i) => {
        const x = (i % KOLOM) * L;
        const y = Math.floor(i / KOLOM) * T;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width={L} height={T} strokeWidth={0.5} fill={atap.has(i) ? "var(--color-border-default)" : "none"} />
            {atap.has(i) ? (
              <path d="M9 15 20 7l11 8M12 14v8h16v-8" strokeWidth={1.4} />
            ) : (
              <path d="M7 21v-6M12 21v-6M17 21v-6M22 21v-6M27 21v-6M32 21v-6" strokeWidth={0.8} opacity={0.6} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
