import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { GerakGulir, SKRIP_GULIR } from "@/components/app/gerak-gulir";
import { PeranProvider } from "@/components/peran";
import "./globals.css";

const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SEMARuANG — audit tata ruang dan PBG Kota Semarang",
  description:
    "Cek indikasi kesesuaian bangunan dengan aturan tata ruang Kota Semarang. Dataset simulasi; status adalah indikasi, bukan putusan hukum.",
};

export const viewport: Viewport = {
  themeColor: "#0f1a1e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${sans.variable} ${serif.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* sebelum tergambar: tandai browser yang butuh animasi scroll versi JS (Safari iPhone) */}
        <script dangerouslySetInnerHTML={{ __html: SKRIP_GULIR }} />
      </head>
      <body>
        <PeranProvider>{children}</PeranProvider>
        <GerakGulir />
      </body>
    </html>
  );
}
