import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import { SelectField } from "../../components/fields";
import { Icon } from "../../components/icons";
import { buttonClass, focusRing } from "../../components/ui";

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
  /** `panel` is the 280 px desktop column; `disclosure` folds on small screens. */
  variant: "panel" | "disclosure";
}

export function MapFilters({
  statuses, onStatusesChange, categoryId, onCategoryChange, categoryOptions,
  locationId, onLocationChange, locationOptions, locationHint, onReset, variant,
}: MapFiltersProps) {
  const form = (
    <form aria-label="Filter peta" className="space-y-4" onSubmit={(event) => event.preventDefault()}>
      <fieldset>
        <legend className="text-sm font-medium text-kapur-900">Status</legend>
        <div className="mt-2 space-y-2">
          {REPORT_STATUSES.map((status) => {
            const checked = statuses.includes(status);
            return (
              <label key={status} className="flex items-center gap-2 text-sm text-kapur-700">
                <input
                  type="checkbox"
                  className={`h-4 w-4 accent-laut-600 ${focusRing}`}
                  checked={checked}
                  disabled={checked && statuses.length === 1}
                  onChange={() => onStatusesChange(checked ? statuses.filter((s) => s !== status) : [...statuses, status])}
                />
                {REPORT_LABELS[status]}
              </label>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-kapur-500">Minimal satu status harus dipilih.</p>
      </fieldset>

      <SelectField label="Kategori" value={categoryId} onChange={onCategoryChange} options={categoryOptions} />
      <SelectField label="Lokasi parkir" value={locationId} onChange={onLocationChange} options={locationOptions} hint={locationHint} />

      <button type="button" className={`${buttonClass.secondary} w-full`} onClick={onReset}>
        <Icon name="refresh" />
        Atur ulang filter
      </button>
    </form>
  );

  if (variant === "panel") {
    return (
      <div className="rounded-card border border-kapur-200 bg-kapur-0 p-4">
        <h2 className="mb-3 font-display text-sm font-semibold text-kapur-900">Filter</h2>
        {form}
      </div>
    );
  }

  return (
    <details className="mb-4 rounded-card border border-kapur-200 bg-kapur-0">
      <summary className={`flex cursor-pointer list-none items-center justify-between rounded-card px-4 py-3 text-sm font-semibold text-kapur-900 [&::-webkit-details-marker]:hidden ${focusRing}`}>
        <span>Filter ({statuses.length} status dipilih)</span>
        <Icon name="filter" />
      </summary>
      <div className="px-4 pb-4">{form}</div>
    </details>
  );
}
