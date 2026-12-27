import { BilahMenu, MenuBawah } from "@/components/navigasi";
import { KisiSawah } from "@/components/sawah/kisi-sawah";

// Shell layar kerja: menu di atas, menu bawah di HP, isi di tengah.
export default function ShellAplikasi({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh">
      <div className="fixed inset-0 -z-10 opacity-45 print:hidden">
        <KisiSawah denyut={1} />
      </div>
      <a href="#isi" className="sr-only z-[800] bg-inverse px-4 py-2 text-ink-inverse focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Lompat ke isi
      </a>
      <BilahMenu />
      {children}
      <MenuBawah />
    </div>
  );
}
