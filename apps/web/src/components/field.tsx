import { useId, type ComponentProps } from "react";

// Field (Figma: label 12 px di atas, input 16 px, satuan mono di kanan)

type FieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  /** satuan di ujung kanan, mis. "m²" */
  satuan?: string;
  /** teks bantuan / error di bawah input */
  catatan?: string;
  galat?: boolean;
};

export function Field({ label, satuan, catatan, galat, className = "", ...rest }: FieldProps) {
  const id = useId();
  const idCatatan = catatan ? `${id}-catatan` : undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-label-s text-ink-2">
        {label}
      </label>
      <div
        className={`flex items-center gap-2 rounded-md border bg-surface px-3.5 py-[11px] transition-colors duration-fast ease-out focus-within:border-focus focus-within:ring-1 focus-within:ring-focus ${
          galat ? "border-[var(--color-status-pelanggaran-fg)]" : "border-line-strong"
        }`}
      >
        <input
          id={id}
          aria-describedby={idCatatan}
          aria-invalid={galat || undefined}
          className="min-w-0 flex-1 bg-transparent text-body-m text-ink outline-none placeholder:text-ink-3"
          {...rest}
        />
        {satuan && <span className="tabular-nums text-data-m text-ink-3">{satuan}</span>}
      </div>
      {catatan && (
        <p
          id={idCatatan}
          className={`text-label-s ${galat ? "text-[var(--color-status-pelanggaran-fg)]" : "text-ink-3"}`}
        >
          {catatan}
        </p>
      )}
    </div>
  );
}
