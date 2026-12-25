import type { Metadata } from "next";
import { Suspense } from "react";
import { PetaAudit } from "@/components/peta/peta-audit";

export const metadata: Metadata = { title: "Peta audit · SEMARuANG" };

export default function Peta() {
  return (
    <Suspense>
      <PetaAudit />
    </Suspense>
  );
}
