import {
  PUBLIC_MARKER_STATUSES, PUBLIC_STATUS_LABELS, type PublicMarkerStatus,
} from "./publicMapQuery";

export interface FilterOption {
  value: string;
  label: string;
}

interface MapFiltersProps {
  statuses: readonly PublicMarkerStatus[];
  onToggleStatus: (status: PublicMarkerStatus) => void;
  categoryId: string;
  onCategoryChange: (id: string) => void;
  categoryOptions: readonly FilterOption[];
  locationId: string;
  onLocationChange: (id: string) => void;
  locationOptions: readonly FilterOption[];
  onReset: () => void;
}

/**
 * Filter peta publik. Hanya empat status yang boleh tampil ke publik; server menolak
 * status lain dengan 400, jadi pilihan di sini dibatasi pada daftar itu.
 */
export function MapFilters({
  statuses, onToggleStatus, categoryId, onCategoryChange, categoryOptions,
  locationId, onLocationChange, locationOptions, onReset,
}: MapFiltersProps) {
  return (
    <form
      aria-label="Filter peta publik"
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      onSubmit={(e) => e.preventDefault()}
    >
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Status laporan</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
          {PUBLIC_MARKER_STATUSES.map((status) => {
            const checked = statuses.includes(status);
            return (
              <label key={status} className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-teal-700"
                  checked={checked}
                  // Minimal satu status: kontrak tidak menerima himpunan kosong.
                  disabled={checked && statuses.length === 1}
                  onChange={() => onToggleStatus(status)}
                />
                {PUBLIC_STATUS_LABELS[status]}
              </label>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Minimal satu status harus dipilih. Laporan DIAJUKAN dan DITINJAU tidak pernah tampil di peta publik.
        </p>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <label className="space-y-1 text-sm text-slate-800">
          <span className="block font-medium">Kategori</span>
          <select
            className="w-full rounded-lg border border-slate-300 bg-white p-2"
            value={categoryId}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="">Semua kategori</option>
            {categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-800">
          <span className="block font-medium">Lokasi parkir</span>
          <select
            className="w-full rounded-lg border border-slate-300 bg-white p-2"
            value={locationId}
            onChange={(e) => onLocationChange(e.target.value)}
          >
            <option value="">Semua lokasi</option>
            {locationOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <button
          type="button"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 hover:bg-slate-50"
          onClick={onReset}
        >
          Atur ulang filter
        </button>
      </div>
    </form>
  );
}
