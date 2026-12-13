import { MARK_CLASS } from "./markers";

export interface LegendItem {
  /** Dua huruf di dalam marker, huruf yang sama seperti pada peta. */
  code: string;
  label: string;
  /** Kelas latar Tailwind, ditulis lengkap agar tidak hilang saat build. */
  className: string;
}

/** Legenda marker. Warna selalu disertai huruf, jadi tidak hanya bergantung pada warna. */
export function MapLegend({ items, label = "Legenda peta" }: { items: readonly LegendItem[]; label?: string }) {
  return (
    <ul aria-label={label} className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700">
      {items.map((item) => (
        <li key={item.code} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`${MARK_CLASS} ${item.className}`}>{item.code}</span>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
