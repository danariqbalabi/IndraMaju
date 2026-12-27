import type { Metadata, Viewport } from "next";
import { Cahaya } from "@/components/cahaya";
import { PeranProvider } from "@/components/peran";
import { Poppins } from "next/font/google";
import "./globals.css";

// satu keluarga huruf untuk semua teks
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://indramaju.vercel.app"),
  openGraph: { siteName: "IndraMaju", locale: "id_ID", type: "website" },
  twitter: { card: "summary_large_image" },
  title: "IndraMaju: aplikasi cek tanah dan izin bangunan di Indramayu",
  description:
    "Cek apakah tanah di Indramayu sawah lindung atau terlalu dekat sungai, lihat syarat izinnya, dan laporkan bangunan yang mencurigakan. Dataset simulasi; hasilnya dugaan, bukan putusan hukum.",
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
