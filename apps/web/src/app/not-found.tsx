import { TautanTombol } from "@/components/tombol";

export default function TidakAda() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-start justify-center gap-4 px-6 py-16">
      <p className="tabular-nums text-overline uppercase text-ink-3">404</p>
      <h1 className="text-h1 font-medium">Halaman ini belum ada.</h1>
      <TautanTombol href="/" varian="secondary">
        Kembali ke peta audit
      </TautanTombol>
    </main>
  );
}
