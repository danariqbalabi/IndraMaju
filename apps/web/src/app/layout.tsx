import type { Metadata, Viewport } from "next";
import { PeranProvider } from "@/components/peran";
import "./globals.css";

export const metadata: Metadata = {
  title: "IndraMaju: cek lokasi, sawah lindung, dan izin bangunan di Indramayu",
  description:
    "Cek indikasi kesesuaian bangunan dengan aturan tata ruang Kabupaten Indramayu. Dataset simulasi; status adalah indikasi, bukan putusan hukum.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <PeranProvider>{children}</PeranProvider>
      </body>
    </html>
  );
}
