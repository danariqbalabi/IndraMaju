"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { VIDEO } from "@/lib/video";

const ASAL = "https://www.youtube-nocookie.com";

/** Pemutar YouTube dengan tombol per bagian. Tidak tampil selama id videonya belum diisi di lib/video.ts. */
export function VideoPanduan() {
  const [bab, setBab] = useState<number | null>(null);
  const pemutar = useRef<HTMLIFrameElement>(null);
  const siap = useRef(false);
  if (!VIDEO.youtube) return null;

  // pemutarnya tidak dimuat ulang, cukup disuruh pindah detik lewat pesan (YouTube IFrame API)
  const perintah = (func: string, args: unknown[] = []) => pemutar.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), ASAL);
  function lompat(i: number) {
    setBab(i);
    if (!siap.current) return;
    perintah("seekTo", [VIDEO.bab[i]!.detik, true]);
    perintah("playVideo");
  }

  return (
    <section aria-label="Video cara pakai" className="mb-12 flex flex-col gap-4">
      <iframe
        ref={pemutar}
        src={`${ASAL}/embed/${VIDEO.youtube}?enablejsapi=1&playsinline=1&rel=0&hl=id&cc_lang_pref=id`}
        onLoad={() => {
          siap.current = true;
          // bagian yang dipilih sebelum pemutarnya selesai dimuat
          if (bab !== null) lompat(bab);
        }}
        title="Video cara pakai IndraMaju"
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
            onClick={() => lompat(i)}
            className={cn("h-10 rounded-full border px-4 text-label-m transition-colors", bab === i ? "border-transparent bg-inverse text-ink-inverse" : "border-line-strong text-ink hover:border-ink-3")}
          >
            {b.nama}
          </button>
        ))}
      </div>
    </section>
  );
}
