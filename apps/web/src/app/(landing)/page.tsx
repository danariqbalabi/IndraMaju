import Link from "next/link";
import { KakiSitus } from "@/components/app/kaki";
import { CobaPeran } from "@/components/beranda/coba-peran";
import { SawahJadiAtap } from "@/components/beranda/sawah-jadi-atap";
import { Hamparan } from "@/components/sawah/hamparan";
import { Catatan, KotakGambar } from "@/components/sketsa/kotak-gambar";
import { Tombol, TautanTombol } from "@/components/tombol";

// Sketsa beranda: enam adegan dari brief desain, urutannya sudah tetap.
// Kotak berarsir = gambar atau animasi yang belum dibuat.

const PERHENTIAN = [
  { judul: "Cek lokasi", ket: "Pilih titik, lihat masuk sawah lindung atau tidak.", href: "/peta?proyek=a" },
  { judul: "Lihat pasalnya", ket: "Setiap hasil menyebut aturan dan ambangnya.", href: "/peta?proyek=e" },
  { judul: "Hitung sawahnya", ket: "Berapa orang kehilangan beras kalau dibangun.", href: "/simulator" },
  { judul: "Temukan yang janggal", ket: "Izin terbit, tapi lokasinya bertentangan.", href: "/izin-janggal" },
  { judul: "Lapor dan lacak", ket: "Tanpa akun, dipantau dengan kode lacak.", href: "/lapor" },
  { judul: "Periksa catatannya", ket: "Log berantai yang bisa dicek siapa saja.", href: "/integritas" },
];

function Adegan({ no, nama, judul, id, children }: { no: number; nama: string; judul: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`adegan-${no}`} className="border-t-[1.5px] border-line-strong px-4 py-14 sm:px-6 lg:py-20">
      <div className="mx-auto max-w-[1080px]">
        <p className="text-label-s text-ink-3">
          Adegan {no}: {nama}
        </p>
        <h2 id={`adegan-${no}`} className="mt-1 mb-7 max-w-[24ch] text-h2 font-semibold text-balance">
          {judul}
        </h2>
        {children}
      </div>
    </section>
  );
}

export default function Beranda() {
  return (
    <>
      <main id="isi">
        <section aria-labelledby="adegan-1" className="px-4 pt-10 pb-14 sm:px-6 lg:pt-16">
          <div className="mx-auto max-w-[1080px]">
            <p className="text-label-s text-ink-3">Adegan 1: pagi di sawah</p>
            <h1 id="adegan-1" className="mt-1 max-w-[18ch] text-h1 font-semibold text-balance md:text-display-l">
              Cek dulu tanahnya, sebelum sawahnya hilang.
            </h1>
            <form action="/peta" role="search" className="mt-7 flex max-w-[560px] flex-col gap-2 sm:flex-row">
              <input
                name="cari"
                type="search"
                required
                minLength={3}
                aria-label="Cari desa atau alamat"
                placeholder="Cari desa atau alamat"
                className="kotak h-12 w-full min-w-0 rounded-sm sm:flex-1 px-4 text-body-m placeholder:text-ink-3"
              />
              <Tombol type="submit" ikon={null} className="h-12">
                Cek lokasi
              </Tombol>
            </form>
            <KotakGambar className="mt-9 h-56 md:h-72">Hamparan sawah sampai cakrawala, matahari berbentuk mangga naik di belakangnya</KotakGambar>
            <Catatan tugas="K2" className="mt-4">
              Teks dan kotak cari ada di atas gambar sawah, bukan terpisah seperti di sketsa. Motif lokal paling banyak dua per layar.
            </Catatan>
          </div>
        </section>

        <Adegan no={2} nama="sawah jadi atap" judul="Yang hilang bukan cuma petaknya.">
          <SawahJadiAtap />
          <Catatan tugas="K3" className="mt-5">
            Versi jadi digerakkan gulir: 0, lalu 5 ha, lalu 12 ha. Penggeser tetap ada untuk keyboard dan gerak dikurangi.
          </Catatan>
        </Adegan>

        <Adegan no={3} id="cara-kerja" nama="perahu Cimanuk" judul="Enam perhentian, dari cek sampai tuntas.">
          <KotakGambar className="h-20">Sungai Cimanuk mengalir melewati keenam perhentian, perahu ikut maju saat digulir</KotakGambar>
          <ol className="mt-3 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-6">
            {PERHENTIAN.map((p, i) => (
              <li key={p.href} className="border-l-[1.5px] border-line-strong pl-3">
                <span className="text-label-s text-ink-3">Perhentian {i + 1}</span>
                <Link href={p.href} className="block text-label-m text-ink underline underline-offset-4">
                  {p.judul}
                </Link>
                <span className="mt-1 block text-body-s text-ink-2">{p.ket}</span>
              </li>
            ))}
          </ol>
          <Catatan tugas="K4" className="mt-7">
            Di HP sungainya tegak lurus dan perhentian berurutan ke bawah. Tiap perhentian membuka kasus contoh.
          </Catatan>
        </Adegan>

        <Adegan no={4} id="fitur" nama="satu aplikasi, dua layar" judul="Di laptop dan HP, datanya sama.">
          <div className="flex items-end gap-4 sm:gap-8">
            <KotakGambar className="aspect-[16/10] flex-1">Laptop: peta dan jendela hasil Kasus A</KotakGambar>
            <KotakGambar className="aspect-[9/18] w-[26%] max-w-[190px] p-2">HP: hasil yang sama sebagai lembar bawah</KotakGambar>
          </div>
          <Catatan tugas="K2" className="mt-5">
            Isi layarnya tangkapan aplikasi yang sudah jadi, diambil terakhir.
          </Catatan>
        </Adegan>

        <Adegan no={5} nama="coba tiga peran" judul="Satu kasus, tiga sudut pandang.">
          <CobaPeran />
        </Adegan>

        <Adegan no={6} nama="sawah kembali" judul="Mulai dari satu titik.">
          <Hamparan bagianAtap={0} />
          <TautanTombol href="/peta" className="mt-6 h-12">
            Cek lokasi
          </TautanTombol>
        </Adegan>
      </main>
      <KakiSitus />
    </>
  );
}
