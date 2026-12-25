// Latar layar kerja: versi tenang dari aurora landing. Grid koordinat samar + satu berkas cahaya
// di kiri atas + grain. Fixed di belakang konten.

const pudarGrid = "radial-gradient(80% 70% at 30% 0%, #000 15%, transparent 70%)";

export function LatarAplikasi() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas print:hidden">
      <div
        className="absolute inset-0 opacity-100 light:opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(var(--kontur-warna) 1px, transparent 1px), linear-gradient(90deg, var(--kontur-warna) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: pudarGrid,
          WebkitMaskImage: pudarGrid,
        }}
      />
      <div
        className="absolute top-[-320px] left-[8%] h-[760px] w-[1100px] origin-top -translate-x-1/3 animate-[ayun_18s_ease-in-out_infinite_alternate] opacity-40 blur-[60px] light:opacity-25"
        style={{
          background:
            "conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgb(157 176 245 / 0.7) 22deg, rgb(108 203 207 / 0.85) 32deg, rgb(163 208 168 / 0.85) 40deg, transparent 56deg, transparent 360deg)",
          maskImage: "radial-gradient(70% 95% at 50% 0%, #000 35%, transparent 90%)",
          WebkitMaskImage: "radial-gradient(70% 95% at 50% 0%, #000 35%, transparent 90%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(45% 40% at 100% 100%, var(--cahaya-2), transparent 70%)" }}
      />
      <div className="grain absolute inset-0" />
    </div>
  );
}
