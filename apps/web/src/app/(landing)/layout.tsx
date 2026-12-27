import { BilahMenu, MenuBawah } from "@/components/navigasi";

export default function LayoutBeranda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className="latar fixed inset-0 -z-20" />
      <BilahMenu beranda />
      {children}
      <MenuBawah />
    </>
  );
}
