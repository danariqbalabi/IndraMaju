import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Skala tipe kita (text-label-m, text-data-s, ...) harus dikenalkan sebagai ukuran font,
// kalau nggak tailwind-merge ngira itu warna dan malah membuang text-ink dkk.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["display-l", "h1", "h2", "h3", "body-l", "body-m", "body-s", "label-m", "label-s", "overline"] },
        { text: ["data-s", "data-m", "data-l", "data-xl"] },
      ],
    },
  },
});

/** gabung kelas Tailwind; kelas yang bentrok, yang belakangan menang */
export function cn(...kelas: ClassValue[]) {
  return twMerge(clsx(kelas));
}
