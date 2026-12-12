import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import { SelectField } from "../../components/fields";
import { buttonClass, focusRing } from "../../components/ui";
import { useMediaQuery } from "../../hooks/useMediaQuery";

interface Option {
  value: string;
  label: string;
}

interface MapFiltersProps {
  statuses: readonly ReportStatus[];
  onStatusesChange: (statuses: ReportStatus[]) => void;
  categoryId: string;
  onCategoryChange: (id: string) => void;
  categoryOptions: readonly Option[];
  locationId: string;
  onLocationChange: (id: string) => void;
  locationOptions: readonly Option[];
  locationHint?: string;
  onReset: () => void;
}

export function MapFilters({
  statuses, onStatusesChange, categoryId, onCategoryChange, categoryOptions,
  locationId, onLocationChange, locationOptions, locationHint, onReset,
}: MapFiltersProps) {
  // Folded on phones, so the map is not pushed off the first screen.
  const wide = useMediaQuery("(min-width: 640px)");
  return (
    <details open={wide} className="mb-4 rounded-xl border border-slate-200 bg-white">
      <summary className={`cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 ${focusRing}`}>
        Filter ({statuses.length} status dipilih)
      </summary>
      <form aria-label="Filter peta" className="space-y-3 px-4 pb-4" onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend className="text-sm font-medium text-slate-800">Status</legend>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
            {REPORT_STATUSES.map((status) => {
              const checked = statuses.includes(status);
              return (
                <label key={status} className="flex items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    className={`h-4 w-4 accent-teal-700 ${focusRing}`}
                    checked={checked}
                    // At least one status: the contract does not accept an empty list.
                    disabled={checked && statuses.length === 1}
                    onChange={() => onStatusesChange(checked ? statuses.filter((s) => s !== status) : [...statuses, status])}
                  />
                  {REPORT_LABELS[status]}
                </label>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-slate-600">Minimal satu status harus dipilih.</p>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-start">
          <SelectField label="Kategori" value={categoryId} onChange={onCategoryChange} options={categoryOptions} />
          <SelectField label="Lokasi parkir" value={locationId} onChange={onLocationChange} options={locationOptions} hint={locationHint} />
          <button type="button" className={`${buttonClass.secondary} lg:mt-6`} onClick={onReset}>Atur ulang filter</button>
        </div>
      </form>
    </details>
  );
}
