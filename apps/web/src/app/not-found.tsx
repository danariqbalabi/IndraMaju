import { TautanTombol } from "@/components/tombol";

export default function TidakAda() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="judul text-h1">Halamannya tidak ketemu.</h1>
      <p className="text-body-m text-ink-2">Mungkin alamatnya salah ketik.</p>
      <TautanTombol href="/" varian="secondary">
        Ke halaman depan
      </TautanTombol>
    </main>
  );
}
