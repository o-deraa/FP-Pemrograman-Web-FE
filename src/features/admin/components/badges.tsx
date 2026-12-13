/** Text label plus colour, so status never depends on colour alone. */
export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
      <span aria-hidden="true">●</span> Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
      <span aria-hidden="true">○</span> Nonaktif
    </span>
  );
}
