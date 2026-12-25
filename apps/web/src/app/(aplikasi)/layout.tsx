import { Dock } from "@/components/dock";
import { BilahMenu } from "@/components/navigasi";

// Shell layar kerja: bilah menu di atas, dock di bawah, isi di tengah.
export default function ShellAplikasi({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a href="#isi" className="sr-only z-[800] bg-inverse px-4 py-2 text-ink-inverse focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Lompat ke isi
      </a>
      <BilahMenu />
      {children}
      <Dock />
    </div>
  );
}
