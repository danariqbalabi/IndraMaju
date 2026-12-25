// Latar landing: berkas cahaya dari atas (warna token status), grid koordinat samar, grain.

const pudarBawah = "linear-gradient(to bottom, #000 55%, transparent)";
const pudarGrid = "radial-gradient(70% 60% at 50% 25%, #000 20%, transparent 75%)";

export function LatarAurora() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1100px] overflow-hidden"
      style={{ maskImage: pudarBawah, WebkitMaskImage: pudarBawah }}
    >
      {/* grid koordinat */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgb(238 240 234 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(238 240 234 / 0.045) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          backgroundPosition: "center top",
          maskImage: pudarGrid,
          WebkitMaskImage: pudarGrid,
        }}
      />
      {/* berkas cahaya */}
      <div
        className="absolute top-[-140px] left-1/2 h-[1000px] w-[1500px] origin-top -translate-x-1/2 animate-[ayun_14s_ease-in-out_infinite_alternate] blur-[48px]"
        style={{
          background:
            "conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgb(157 176 245 / 0.0) 10deg, rgb(157 176 245 / 0.75) 22deg, rgb(108 203 207 / 0.9) 32deg, rgb(163 208 168 / 0.9) 40deg, rgb(127 182 133 / 0.0) 56deg, transparent 360deg)",
          maskImage: "radial-gradient(70% 95% at 50% 0%, #000 35%, transparent 90%)",
          WebkitMaskImage: "radial-gradient(70% 95% at 50% 0%, #000 35%, transparent 90%)",
        }}
      />
      {/* inti terang di puncak berkas */}
      <div className="absolute top-[-140px] left-1/2 h-[260px] w-[520px] -translate-x-1/2 rounded-full bg-[#dff3e2] opacity-45 blur-[80px]" />
      <div className="grain absolute inset-0" />
    </div>
  );
}
