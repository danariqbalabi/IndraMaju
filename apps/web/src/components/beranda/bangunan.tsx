// Lima bangunan contoh di adegan penutup. Bentuk dan warnanya mengikuti rumah di hamparan (sawah/lukis.ts).
// Tiap bangunan digambar dua kali: warna siang, lalu bayangan malam di atasnya. Jendelanya menyala belakangan.
// Seberapa malam diambil dari --malam (0-1) milik pembungkusnya.

export type JenisBangunan = "klaster" | "gudang" | "ruko" | "rumah" | "tepi";

type Bidang = [d: string, warna: string];
const kotak = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;

/** rumah limas; (x, y) = tengah kaki rumah, l = lebar */
function rumah(x: number, y: number, l: number, atap: string): { badan: Bidang[]; jendela: string[] } {
  const k = x - l / 2;
  const d = l * 0.42;
  const a = l * 0.36;
  return {
    badan: [
      [kotak(k + l * 0.07, y - d, l * 0.86, d), "#f1e6cf"],
      [kotak(k + l * 0.07, y - d, l * 0.86, d * 0.16), "#d3c3a6"],
      [kotak(x - l * 0.08, y - d * 0.68, l * 0.16, d * 0.68), "#54392b"],
      [`M${k - l * 0.05} ${y - d}L${k + l * 0.2} ${y - d - a}H${k + l * 0.8}L${k + l * 1.05} ${y - d}Z`, atap],
      [kotak(k + l * 0.2, y - d - a, l * 0.6, 1.4), "#eba27f"],
    ],
    jendela: [kotak(k + l * 0.16, y - d * 0.64, l * 0.16, d * 0.32), kotak(k + l * 0.68, y - d * 0.64, l * 0.16, d * 0.32)],
  };
}
const pohon = (x: number, y: number, r: number): Bidang[] => [
  [kotak(x - r * 0.1, y - r * 1.5, r * 0.2, r * 1.5), "#5b4030"],
  [`M${x - r} ${y - r * 1.7}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r * 0.82} 0 1 1 ${-r * 2} 0Z`, "#3f7a3d"],
  [`M${x - r * 0.62} ${y - r * 2}a${r * 0.55} ${r * 0.5} 0 1 1 ${r * 1.1} 0a${r * 0.55} ${r * 0.3} 0 1 1 ${-r * 1.1} 0Z`, "#6fa544"],
];
const gabung = (...r: { badan: Bidang[]; jendela: string[] }[]) => ({ badan: r.flatMap((x) => x.badan), jendela: r.flatMap((x) => x.jendela) });

const BENTUK: Record<JenisBangunan, { badan: Bidang[]; jendela: string[] }> = {
  klaster: gabung(rumah(46, 66, 40, "#a8432e"), rumah(96, 66, 40, "#b84a31"), rumah(26, 84, 46, "#c9583a"), rumah(74, 84, 46, "#d66b48"), rumah(122, 84, 46, "#c9583a")),
  gudang: {
    badan: [
      [kotak(16, 46, 116, 38), "#cfd6d6"],
      [kotak(16, 46, 116, 5), "#a4b0b3"],
      ["M10 47L34 24H114L138 47Z", "#6f8ea1"],
      ["M34 24H114L117 27H31Z", "#a9c3d1"],
      [kotak(56, 58, 36, 26), "#5d7382"],
      ["M56 64h36M56 70h36M56 76h36", "#48606f"],
    ],
    jendela: [kotak(26, 58, 18, 8), kotak(104, 58, 18, 8)],
  },
  ruko: {
    badan: [
      [kotak(28, 26, 92, 58), "#efe3cb"],
      [kotak(24, 20, 100, 8), "#b84a31"],
      [kotak(28, 52, 92, 5), "#5db8ea"],
      ["M28 57h92l4 6H24Z", "#2f7fac"],
      [kotak(34, 65, 22, 19), "#54646e"],
      [kotak(63, 65, 22, 19), "#54646e"],
      [kotak(92, 65, 22, 19), "#54646e"],
    ],
    jendela: [kotak(36, 34, 18, 12), kotak(65, 34, 18, 12), kotak(94, 34, 18, 12)],
  },
  rumah: gabung({ badan: pohon(124, 84, 14), jendela: [] }, rumah(66, 84, 78, "#c9583a")),
  tepi: gabung(
    { badan: [...pohon(20, 80, 12), [kotak(44, 74, 3, 12), "#5b4030"], [kotak(74, 74, 3, 12), "#5b4030"], [kotak(104, 74, 3, 12), "#5b4030"], [kotak(36, 72, 80, 3), "#7a5a44"]], jendela: [] },
    rumah(76, 72, 66, "#d66b48"),
  ),
};

export function Bangunan({ jenis, className }: { jenis: JenisBangunan; className?: string }) {
  const { badan, jendela } = BENTUK[jenis];
  return (
    <svg aria-hidden viewBox="0 0 148 88" className={className}>
      <ellipse cx="74" cy="84" rx="66" ry="4" fill="#07111d" opacity="0.4" />
      {badan.map(([d, w], i) => (
        <path key={i} d={d} fill={w} stroke={d.includes("h36M") ? w : undefined} />
      ))}
      {jendela.map((d) => (
        <path key={d} d={d} fill="#46617a" />
      ))}
      <g fill="#0b1728" style={{ opacity: "calc(var(--malam) * .68)" }}>
        {badan.map(([d], i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g style={{ opacity: "var(--malam)" }}>
        {jendela.map((d) => (
          <path key={d} d={d} fill="#ffd36b" stroke="#ffb937" strokeOpacity="0.45" strokeWidth="3" />
        ))}
      </g>
    </svg>
  );
}
