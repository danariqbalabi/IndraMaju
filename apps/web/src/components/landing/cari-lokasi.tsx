"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Ikon } from "../ikon";
import { PilButton } from "../ui/liquid-glass-button";

// Satu pertanyaan, satu isian besar. Enter = lanjut ke peta.
export function CariLokasi() {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [galat, setGalat] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const isi = q.trim();
        if (!isi) {
          setGalat(true);
          return;
        }
        router.push(`/peta?cari=${encodeURIComponent(isi)}`);
      }}
      className="w-full max-w-[620px]"
      noValidate
    >
      <label htmlFor={id} className="sr-only">
        Alamat atau nama kelurahan di Semarang
      </label>
      <div
        className={`kaca flex items-center gap-3 rounded-full py-2 pr-2 pl-5 transition-[border-color] duration-fast ease-out focus-within:border-accent/60 ${
          galat ? "border-[var(--color-status-pelanggaran-fg)]/60" : ""
        }`}
      >
        <Ikon nama="map-pin" ukuran={22} className="shrink-0 text-ink-3" />
        <input
          id={id}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (galat) setGalat(false);
          }}
          placeholder="Alamat atau kelurahan"
          autoComplete="street-address"
          aria-invalid={galat || undefined}
          aria-describedby={galat ? `${id}-galat` : undefined}
          className="min-w-0 flex-1 bg-transparent text-[18px] leading-7 text-ink caret-accent outline-none placeholder:text-ink-3 sm:text-[20px]"
        />
        <PilButton type="submit" className="h-11 px-5 sm:px-6">
          <span className="hidden sm:inline">Cek lokasi</span>
          <Ikon nama="arrow-right" ukuran={18} className="sm:hidden" label="Cek lokasi" />
        </PilButton>
      </div>
      {galat && (
        <p id={`${id}-galat`} role="alert" className="mt-2 pl-5 text-body-s text-[var(--color-status-pelanggaran-fg)]">
          Isi alamat atau nama kelurahan dulu.
        </p>
      )}
    </form>
  );
}
