"use client";

import { useEffect, useId, useRef } from "react";
import { Tombol } from "../tombol";

// Lembar konfirmasi untuk keputusan penting; menempel di bawah bilah menu.
// Memakai <dialog> bawaan supaya fokus terkunci dan Esc jalan.

export function Lembar({
  buka,
  onTutup,
  judul,
  children,
  batal,
  lanjut,
  onLanjut,
}: {
  buka: boolean;
  onTutup: () => void;
  judul: string;
  children: React.ReactNode;
  batal: string;
  lanjut: string;
  onLanjut: () => void;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (buka && !d.open) d.showModal();
    if (!buka && d.open) d.close();
  }, [buka]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onTutup}
      className="lembar kotak melayang mx-auto mt-14 mb-auto w-[calc(100%-24px)] max-w-[440px] rounded-b-md border-t-0 p-6 text-ink shadow-[var(--bayang-jendela)]"
    >
      <p id={id} className="text-h3">
        {judul}
      </p>
      <div className="mt-2 text-body-s text-ink-2">{children}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Tombol varian="secondary" ikon={null} onClick={onTutup}>
          {batal}
        </Tombol>
        <Tombol
          ikon={null}
          onClick={() => {
            onTutup();
            onLanjut();
          }}
        >
          {lanjut}
        </Tombol>
      </div>
    </dialog>
  );
}
