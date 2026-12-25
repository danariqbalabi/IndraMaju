import { cn } from "@/lib/utils";
import { KakiSitus } from "./kaki";

// Kerangka halaman layar kerja (selain peta yang layar penuh): nama fitur + penjelasan singkat,
// isi, lalu kaki situs versi ringkas.

export function Halaman({
  children,
  className,
  lebar = "max-w-[1200px]",
}: {
  children: React.ReactNode;
  className?: string;
  lebar?: string;
}) {
  return (
    <>
      <main id="isi" className={cn("mx-auto w-full px-4 pt-10 pb-16 sm:px-6 lg:pt-14", lebar, className)}>
        {children}
      </main>
      <KakiAplikasi />
    </>
  );
}

export function KepalaHalaman({
  judul,
  deskripsi,
  aksi,
  children,
}: {
  /** nama fitur, sama dengan label di dock */
  judul: string;
  /** satu-dua kalimat: halaman ini untuk apa */
  deskripsi?: string;
  aksi?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-col gap-6 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-[720px]">
        <h1 aria-label={judul} className="text-[38px] leading-[1.05] font-medium tracking-[-0.03em] text-balance text-ink md:text-[52px]">
          <KataBerurut teks={judul} />
        </h1>
        {deskripsi && (
          <p className="mt-4 max-w-[600px] animate-[naik_600ms_200ms_var(--ease-out)_both] text-body-l text-pretty text-ink-2">{deskripsi}</p>
        )}
        {children && <div className="animate-[naik_600ms_300ms_var(--ease-out)_both]">{children}</div>}
      </div>
      {aksi && <div className="flex shrink-0 animate-[naik_600ms_250ms_var(--ease-out)_both] flex-wrap items-center gap-2">{aksi}</div>}
    </div>
  );
}

/** Judul dipecah per kata; tiap kata muncul berurutan (CSS .kata-judul) */
function KataBerurut({ teks }: { teks: string }) {
  const kata = teks.split(" ");
  return (
    <span aria-hidden>
      {kata.map((k, i) => (
        <span key={i}>
          <span className="kata-judul" style={{ "--i": i } as React.CSSProperties}>
            {k}
          </span>
          {i < kata.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

export function KakiAplikasi() {
  return <KakiSitus ringkas />;
}

/** Kotak kaca standar untuk satu kelompok isi */
export function Panel({
  children,
  className,
  as: Tag = "section",
  ...rest
}: { children: React.ReactNode; className?: string; as?: "section" | "div" | "article" | "aside" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("kaca muncul-gulir rounded-[20px]", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Label kecil di atas kelompok isi (bukan eyebrow dekoratif: menamai isi) */
export function JudulBagian({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <h2 id={id} className={cn("geser-gulir text-h3 text-ink", className)}>
      {children}
    </h2>
  );
}
