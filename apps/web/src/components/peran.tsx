"use client";

import type { Peran } from "@indramaju/engine/types";
import Link from "next/link";
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

// Role switcher demo (tanpa login). Disimpan di localStorage biar tetap waktu pindah halaman.

// Warga dan pemohon PBG digabung jadi satu peran "Warga": semua fitur publik (cek lokasi, pra-cek,
// lapor, lacak) terbuka untuk siapa saja, jadi peran terpisah hanya membingungkan.
// Nilai "pemohon" lama di localStorage otomatis jatuh ke "warga".
export const DAFTAR_PERAN: { nilai: Peran; label: string }[] = [
  { nilai: "warga", label: "Warga" },
  { nilai: "dinas", label: "Dinas" },
  { nilai: "pengembang", label: "Pengembang" },
];

/** halaman kerja tiap peran, urut seperti di video cara pakai */
const TUJUAN: { peran: Peran; label: string; href: string }[] = [
  { peran: "warga", label: "Warga", href: "/peta" },
  { peran: "pengembang", label: "Pengembang", href: "/portal" },
  { peran: "dinas", label: "Dinas", href: "/portal" },
];

const KUNCI = "peran";
const pendengar = new Set<() => void>();

function baca(): Peran {
  try {
    const v = localStorage.getItem(KUNCI);
    if (DAFTAR_PERAN.some((p) => p.nilai === v)) return v as Peran;
  } catch {}
  return "warga";
}

function langganan(cb: () => void) {
  pendengar.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    pendengar.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

const KonteksPeran = createContext<{ peran: Peran; setPeran: (p: Peran) => void } | null>(null);

export function PeranProvider({ children }: { children: React.ReactNode }) {
  const peran = useSyncExternalStore(langganan, baca, () => "warga" as Peran);
  const setPeran = useCallback((p: Peran) => {
    try {
      localStorage.setItem(KUNCI, p);
    } catch {}
    pendengar.forEach((cb) => cb());
  }, []);
  return <KonteksPeran.Provider value={{ peran, setPeran }}>{children}</KonteksPeran.Provider>;
}

export function usePeran() {
  const k = useContext(KonteksPeran);
  if (!k) throw new Error("usePeran harus di dalam PeranProvider");
  return k;
}

/** Tiga tautan: memilih perannya sekaligus membuka halamannya. */
export function TautanPeran({ className, onPilih }: { className?: string; onPilih?: () => void }) {
  const { setPeran } = usePeran();
  return TUJUAN.map((t) => (
    <Link
      key={t.peran}
      href={t.href}
      onClick={() => {
        setPeran(t.peran);
        onPilih?.();
      }}
      className={className}
    >
      {t.label}
    </Link>
  ));
}

export function labelPeran(p: Peran) {
  return DAFTAR_PERAN.find((x) => x.nilai === p)?.label ?? p;
}
