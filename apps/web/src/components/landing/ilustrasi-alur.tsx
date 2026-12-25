import { cn } from "@/lib/utils";
import { Ikon } from "../ikon";

// Ilustrasi kecil per langkah roadmap di landing. CSS murni (keyframe alur-* di globals.css);
// gaya dasar = keadaan akhir, jadi saat reduced motion ilustrasi tetap terbaca.
// Angka diambil dari seed: Kasus A skor 67,5 di zona RB-1; Kasus C KDB izin 50% vs terukur 71,8%.

const pusat: React.CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };

/** peta: zona, sungai mengalir dengan koridor sempadan, pin A berdenyut, kartu hasil melayang */
export function VisualPeta() {
  const sungai = "M-10 150 C 70 118, 130 176, 210 132 S 340 58, 430 84";
  const pin: [number, number, string][] = [
    [96, 64, "var(--color-status-maladmin-fg)"],
    [300, 150, "var(--color-status-verifikasi-fg)"],
    [352, 40, "var(--color-status-patuh-fg)"],
    [52, 168, "var(--color-status-selesai-fg)"],
  ];
  return (
    <>
      <svg viewBox="0 0 420 184" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {[30, 52, 74].map((r) => (
          <ellipse key={r} cx="330" cy="150" rx={r * 1.8} ry={r} fill="none" stroke="rgb(255 255 255 / 0.05)" />
        ))}
        <path d="M40 20 L170 8 L190 80 L120 104 L30 86 Z" fill="#7fb685" fillOpacity="0.1" stroke="#7fb685" strokeOpacity="0.35" />
        <path d="M120 112 C 170 88, 250 84, 300 60 L 430 40 L 430 150 C 330 150, 260 190, 120 184 Z" fill="#ebc064" fillOpacity="0.1" stroke="#ebc064" strokeOpacity="0.45" />
        <path d="M200 10 L330 18 L318 70 L236 92 Z" fill="#9daaae" fillOpacity="0.08" stroke="#9daaae" strokeOpacity="0.3" />
        <path d={sungai} fill="none" stroke="#6ccbcf" strokeOpacity="0.13" strokeWidth="30" strokeLinecap="round" />
        <path d={sungai} fill="none" stroke="#6ccbcf" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 5" transform="translate(0 -16)" />
        <path d={sungai} fill="none" stroke="#6ccbcf" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 11" style={{ animation: "alir 1.1s linear infinite" }} />
        {pin.map(([x, y, w], i) => (
          <circle key={i} cx={x} cy={y} r="5" style={{ fill: w }} stroke="#081012" strokeWidth="2" />
        ))}
        <circle cx="214" cy="126" r="7" style={{ ...pusat, fill: "var(--color-status-pelanggaran-fg)", animation: "denyut 1.8s var(--ease-out) infinite" }} />
        <circle cx="214" cy="126" r="7" style={{ fill: "var(--color-status-pelanggaran-fg)" }} stroke="#081012" strokeWidth="2.5" />
      </svg>
      <span
        className="absolute top-[22%] left-[38%] flex flex-col sm:left-[56%] gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#0d181b]/85 px-3 py-2.5 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.8)] backdrop-blur-md"
        style={{ animation: "alur-ambang 4s ease-in-out infinite" }}
      >
        <span className="text-[11px] text-white/45">Kasus A · skor risiko</span>
        <span className="flex items-baseline gap-2">
          <span className="tabular-nums text-[20px] leading-none font-medium text-white">67,5</span>
          <span className="rounded-full bg-[var(--color-status-pelanggaran-bg)] px-2 py-0.5 text-[10px] whitespace-nowrap text-[var(--color-status-pelanggaran-fg)]">
            indikasi pelanggaran
          </span>
        </span>
      </span>
    </>
  );
}

/** izin janggal: KDB di izin vs terukur tumbuh, lalu tanda ≠ meletup */
export function VisualIzin() {
  const baris = [
    { label: "KDB di izin", nilai: 50, warna: "#9daaae" },
    { label: "KDB terukur", nilai: 71.8, warna: "var(--color-status-ketidaksesuaian-fg)" },
  ];
  return (
    <span className="absolute inset-0 flex flex-col justify-center gap-4 px-5 pt-5">
      {baris.map((b, i) => (
        <span key={b.label} className="flex flex-col gap-1.5">
          <span className="flex justify-between text-[11px] text-white/50">
            {b.label}
            <span className="tabular-nums text-white/80">{String(b.nilai).replace(".", ",")}%</span>
          </span>
          <span className="h-2 rounded-full bg-white/[0.06]">
            <span
              className="block h-full origin-left rounded-full"
              style={{ width: `${b.nilai}%`, background: b.warna, animation: `alur-isi 5s var(--ease-out) ${i * 0.35}s infinite` }}
            />
          </span>
        </span>
      ))}
      <span
        className="absolute top-[18%] right-4 flex size-9 items-center justify-center rounded-full bg-[var(--color-status-ketidaksesuaian-bg)] text-[var(--color-status-ketidaksesuaian-fg)] shadow-[0_0_0_6px_rgb(8_16_18)]"
        style={{ animation: "alur-pop 5s var(--ease-out) infinite" }}
      >
        <Ikon nama="not-equal" ukuran={18} />
      </span>
      <span className="text-[11px] text-white/40">selisih 21,8 poin, toleransi 10</span>
    </span>
  );
}

/** pra-cek: dokumen tercentang satu per satu */
export function VisualPraCek() {
  const dok = ["Gambar arsitektur", "Rencana teknis struktur", "Dokumen lingkungan"];
  return (
    <span className="absolute inset-0 flex flex-col justify-end gap-2.5 px-5 pt-10 pb-3.5">
      {dok.map((d, i) => (
        <span key={d} className="flex items-center gap-2.5 text-[12px] text-white/65">
          <span
            className="flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-[#6ccbcf] bg-[#6ccbcf] text-[#081012]"
            style={{ animation: `alur-cek 5s ease-out ${i * 0.45}s infinite` }}
          >
            <Ikon nama="check" ukuran={11} />
          </span>
          {d}
        </span>
      ))}
      <span className="mt-1.5 flex items-center justify-between gap-3 rounded-[10px] border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-[11px] text-white/45">
        Retribusi resmi
        <span className="text-white/75">rumus Perda 4/2025</span>
      </span>
    </span>
  );
}

/** simulator: KDB digeser, batang debit naik melewati garis kapasitas 100% */
export function VisualSimulator() {
  const tinggi = [22, 30, 42, 58, 76, 94, 104, 98, 84, 66, 50, 38, 28, 22, 18];
  const TINGGI_GRAFIK = 116;
  const GARIS = 80; // px dari bawah = kapasitas 100%
  return (
    <span className="absolute inset-0 flex flex-col justify-end gap-3 px-5 pb-4">
      <span className="relative flex items-end gap-[5px]" style={{ height: TINGGI_GRAFIK }}>
        {tinggi.map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-t-[4px]"
            style={
              {
                "--h0": `${Math.round(h * 0.5)}px`,
                "--h1": `${h}px`,
                height: `${h}px`,
                backgroundImage: `linear-gradient(to top, rgb(108 203 207 / 0.75) 0 ${GARIS}px, var(--color-status-pelanggaran-fg) ${GARIS}px)`,
                backgroundSize: `100% ${TINGGI_GRAFIK}px`,
                backgroundPosition: "bottom",
                animation: `alur-debit 2.8s ease-in-out ${i * 0.04}s infinite alternate`,
              } as React.CSSProperties
            }
          />
        ))}
        <span className="absolute inset-x-0 border-t border-dashed border-white/50" style={{ bottom: GARIS }}>
          <span className="absolute -top-5 right-0 text-[10px] text-white/55">kapasitas saluran 100%</span>
        </span>
      </span>
      <span className="flex items-center gap-3 text-[11px] text-white/45">
        KDB
        <span className="relative h-1 flex-1 rounded-full bg-white/[0.1]">
          <span
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_4px_rgb(108_203_207/0.25)]"
            style={{ left: "86%", animation: "alur-kenop 2.8s ease-in-out infinite alternate" }}
          />
        </span>
      </span>
    </span>
  );
}

/** lapor: kode lacak, titik berjalan melewati status sampai selesai */
export function VisualLapor() {
  // label pendek dipakai di layar sempit supaya tidak saling tumpuk
  const tahap = [
    ["Terpantau", "Terpantau"],
    ["Sinyal anomali", "Anomali"],
    ["Verifikasi Dinas", "Verifikasi"],
    ["Selesai", "Selesai"],
  ];
  return (
    <span className="absolute inset-0 flex flex-col justify-center gap-7 px-6 pt-4">
      <span className="flex items-center gap-2 self-start rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 py-2 tabular-nums text-[15px] tracking-[0.06em] text-white">
        SR-TEMB-2A7K
        <span className="h-4 w-px bg-[#6ccbcf]" style={{ animation: "kedip 1s steps(1) infinite" }} />
      </span>
      <span className="relative mx-2">
        <span className="block h-[3px] rounded-full bg-white/[0.08]" />
        <span
          className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[linear-gradient(90deg,#a3d0a8,#6ccbcf,#9db0f5)]"
          style={{ animation: "alur-isi-jalur 6s ease-in-out infinite" }}
        />
        {tahap.map(([t, pendek], i) => (
          <span key={t} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${(i / (tahap.length - 1)) * 100}%` }}>
            <span className="block size-2.5 rounded-full border-2 border-[#081012] bg-white/40" />
            <span className={cn("absolute top-4 text-[10px] whitespace-nowrap text-white/45", i === 0 ? "left-0" : i === tahap.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2")}>
              <span className="sm:hidden">{pendek}</span>
              <span className="hidden sm:inline">{t}</span>
            </span>
          </span>
        ))}
        <span
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_5px_rgb(108_203_207/0.3),0_0_18px_rgb(108_203_207/0.8)]"
          style={{ left: "100%", animation: "alur-jalan 6s ease-in-out infinite" }}
        />
      </span>
    </span>
  );
}

/** log audit: pemindai menyusuri rantai; satu entri dipalsukan, rantai putus, lalu pulih */
export function VisualLog() {
  const blok = [19, 20, 21, 22, 23];
  return (
    <span className="absolute inset-0 flex flex-col justify-center gap-5 px-5 pt-4">
      <span className="relative flex items-center">
        {blok.map((b, i) => (
          <span key={b} className="flex flex-1 items-center last:flex-none">
            <span
              className="flex h-12 w-full max-w-[64px] min-w-[44px] flex-col items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.03] tabular-nums"
              style={b === 21 ? { animation: "alur-rusak 7s ease-in-out infinite" } : undefined}
            >
              <span className="text-[11px] text-white/75">#{b}</span>
              <span className="text-[9px] text-white/35">{["9f2c", "41ab", "c07e", "5d19", "9466"][i]}…</span>
            </span>
            {i < blok.length - 1 && (
              <span className="relative mx-1 h-px flex-1 bg-white/20">
                {(b === 21 || b === 20) && (
                  <span
                    className="absolute inset-0 bg-[var(--color-status-pelanggaran-fg)] opacity-0"
                    style={{ animation: "alur-putus 7s ease-in-out infinite" }}
                  />
                )}
              </span>
            )}
          </span>
        ))}
        <span
          className="pointer-events-none absolute inset-y-[-8px] w-14 bg-[linear-gradient(90deg,transparent,rgb(108_203_207/0.22),transparent)]"
          style={{ left: "-40%", animation: "alur-pindai 3.5s linear infinite" }}
        />
      </span>
      <span className="relative h-6 text-[12px]">
        <span className="absolute inset-0 flex items-center gap-2 text-[var(--color-status-patuh-fg)]" style={{ animation: "alur-utuh 7s ease-in-out infinite" }}>
          <Ikon nama="shield-check" ukuran={15} />
          Rantai utuh · tanda tangan Ed25519 sah
        </span>
        <span className="absolute inset-0 flex items-center gap-2 text-[var(--color-status-pelanggaran-fg)] opacity-0" style={{ animation: "alur-putus 7s ease-in-out infinite" }}>
          <Ikon nama="alert" ukuran={15} />
          Entri #21 diubah · rantai putus
        </span>
      </span>
    </span>
  );
}
