"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { VIDEO } from "@/lib/video";

/** Pemutar YouTube dengan tombol per bagian. Tidak tampil selama id videonya belum diisi di lib/video.ts. */
export function VideoPanduan() {
  const [bab, setBab] = useState<number | null>(null);
  if (!VIDEO.youtube) return null;
  const mulai = bab === null ? "" : `&start=${VIDEO.bab[bab]!.detik}&autoplay=1`;
  return (
    <section aria-label="Video cara pakai" className="mb-12 flex flex-col gap-4">
      <iframe
        key={bab}
        src={`https://www.youtube-nocookie.com/embed/${VIDEO.youtube}?rel=0&hl=id&cc_lang_pref=id${mulai}`}
        title="Video cara pakai IndraMaju"
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        className="aspect-video w-full rounded-md border border-line bg-inset"
      />
      <div role="group" aria-label="Lompat ke bagian" className="flex flex-wrap gap-2">
        {VIDEO.bab.map((b, i) => (
          <button
            key={b.nama}
            type="button"
            aria-pressed={bab === i}
            onClick={() => setBab(i)}
            className={cn("h-10 rounded-full border px-4 text-label-m transition-colors", bab === i ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink hover:border-ink-3")}
          >
            {b.nama}
          </button>
        ))}
      </div>
    </section>
  );
}
