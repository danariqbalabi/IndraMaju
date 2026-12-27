import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman } from "@/components/app/halaman";
import { Portal } from "@/components/portal/portal";

export const metadata: Metadata = { title: "Tanggapi laporan | IndraMaju" };

export default function HalamanPortal() {
  return (
    <Halaman>
      <Suspense>
        <Portal />
      </Suspense>
    </Halaman>
  );
}
