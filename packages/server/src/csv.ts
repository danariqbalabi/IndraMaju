/** CSV RFC 4180 sederhana; sel diawali = + - @ diberi petik tunggal untuk mencegah formula injection */
export function csv(baris: Record<string, unknown>[]): string {
  if (baris.length === 0) return "";
  const kolom = Object.keys(baris[0]!);
  const sel = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [kolom.join(","), ...baris.map((b) => kolom.map((k) => sel(b[k])).join(","))].join("\n") + "\n";
}
