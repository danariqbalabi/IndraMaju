import type { Metadata, Viewport } from "next";
import { Cahaya } from "@/components/cahaya";
import { PeranProvider } from "@/components/peran";
import { Poppins } from "next/font/google";
import "./globals.css";

// satu keluarga huruf untuk semua teks
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: "IndraMaju: aplikasi cek tanah dan izin bangunan di Indramayu",
  description:
    "Cari tahu tanah di Indramayu boleh dibangun atau tidak, cek syarat izinnya, dan laporkan bangunan yang mencurigakan. Dataset simulasi; hasilnya dugaan, bukan putusan hukum.",
};

export const viewport: Viewport = {
  themeColor: "#0d1b2e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={poppins.variable} suppressHydrationWarning>
      <body>
        <PeranProvider>{children}</PeranProvider>
        <Cahaya />
      </body>
    </html>
  );
}
