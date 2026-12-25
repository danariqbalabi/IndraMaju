import { Dock } from "@/components/dock";
import { BilahMenu } from "@/components/navigasi";

export default function LayoutBeranda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BilahMenu beranda />
      {children}
      {/* di layar kecil menu di atas disembunyikan, jadi navigasinya lewat dock */}
      <div className="md:hidden">
        <Dock />
      </div>
    </>
  );
}
