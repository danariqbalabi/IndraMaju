// Siluet padi paling depan, di perbatasan sawah dan kaki halaman. Digambar sekali sebagai motif berulang, lalu bergoyang pelan.

const LEBAR = 520;
const TINGGI = 150;

function rumpun(benih: number, n: number, tinggi: number) {
  let s = benih;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  let daun = "";
  let malai = "";
  for (let i = 0; i < n; i++) {
    const x = ((i + r() * 0.8) / n) * LEBAR;
    const t = tinggi * (0.6 + r() * 0.4);
    const c = (r() - 0.35) * t * 0.55;
    // digambar juga di seberang tepi, supaya sambungan motifnya tidak kelihatan
    for (const g of [-LEBAR, 0, LEBAR]) {
      const a = x + g;
      daun += `M${(a - 2.2).toFixed(1)} ${TINGGI}Q${(a + c * 0.1).toFixed(1)} ${(TINGGI - t * 0.6).toFixed(1)} ${(a + c).toFixed(1)} ${(TINGGI - t).toFixed(1)}Q${(a + c * 0.2 + 3).toFixed(1)} ${(TINGGI - t * 0.55).toFixed(1)} ${(a + 2.2).toFixed(1)} ${TINGGI}Z`;
      if (i % 4 === 0) malai += `M${a.toFixed(1)} ${TINGGI}Q${a.toFixed(1)} ${(TINGGI - t).toFixed(1)} ${(a + 14).toFixed(1)} ${(TINGGI - t * 1.02).toFixed(1)}T${(a + 34).toFixed(1)} ${(TINGGI - t * 0.8).toFixed(1)}`;
    }
  }
  return { daun, malai };
}
const LAPIS = [
  { id: "padi-jauh", ...rumpun(77, 46, 128), daunWarna: "#17324a", malaiWarna: "#24434f", kelas: "goyang [mask-image:linear-gradient(#000_35%,transparent_92%)]" },
  { id: "padi-dekat", ...rumpun(311, 84, 84), daunWarna: "var(--color-bg-canvas)", malaiWarna: "var(--color-bg-canvas)", kelas: "goyang goyang-2" },
];

export function PadiMalam({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      {LAPIS.map((l) => (
        <svg key={l.id} className={`absolute inset-0 size-full overflow-visible ${l.kelas}`}>
          <defs>
            <pattern id={l.id} width={LEBAR} height={TINGGI} patternUnits="userSpaceOnUse">
              <path d={l.daun} fill={l.daunWarna} />
              <path d={l.malai} fill="none" stroke={l.malaiWarna} strokeWidth="3.4" strokeDasharray="2.500 3.500" strokeLinecap="round" />
            </pattern>
          </defs>
          <rect x="-40" width="calc(100% + 80px)" height={TINGGI} fill={`url(#${l.id})`} />
        </svg>
      ))}
      {/* pangkal rumpunnya menyatu dengan latar kaki halaman */}
      <span className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-canvas to-transparent" />
    </div>
  );
}
