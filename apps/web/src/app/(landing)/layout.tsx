import { Dock } from "@/components/dock";
import { HeaderLanding } from "@/components/landing/header";
import { SimBanner } from "@/components/navigasi";
import { FilterKacaCair } from "@/components/ui/liquid-glass-button";

// Landing selalu gelap (latar malam + aurora), lepas dari pilihan tema di layar kerja.
export default function LayoutLanding({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="dark" className="min-h-dvh bg-[#0a1215] text-ink max-lg:pb-24">
      <SimBanner />
      <HeaderLanding />
      {children}
      {/* di layar kecil menu header disembunyikan; navigasinya pakai dock yang sama dengan aplikasi */}
      <div className="lg:hidden">
        <Dock />
      </div>
      <FilterKacaCair />
    </div>
  );
}
