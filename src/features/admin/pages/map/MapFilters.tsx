import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import { SelectField } from "../../components/fields";
import { Icon } from "../../components/icons";
import { buttonClass, focusRing } from "../../components/ui";
import { STATUS_MARKS } from "./statusMarker";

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

/**
 * One compact row above the map. Status is a row of toggle chips rather than checkboxes,
 * so the whole filter set stays on a single line. The last active chip cannot be turned
 * off, and it looks unavailable instead of showing a warning sentence.
 */
export function MapFilters({
  statuses, onStatusesChange, categoryId, onCategoryChange, categoryOptions,
  locationId, onLocationChange, locationOptions, locationHint, onReset,
}: MapFiltersProps) {
  return (
    <form
      aria-label="Filter peta"
      onSubmit={(event) => event.preventDefault()}
      className="grid gap-3 border-t border-rule px-4 py-3 lg:grid-cols-[minmax(0,1fr)_13rem_13rem_auto] lg:items-end"
    >
      <fieldset className="min-w-0">
        <legend className="mb-1.5 block text-xs font-semibold text-ink">Status</legend>
        <div className="flex flex-wrap gap-1.5">
          {REPORT_STATUSES.map((status) => {
            const checked = statuses.includes(status);
            const locked = checked && statuses.length === 1;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={checked}
                disabled={locked}
                title={locked ? "Minimal satu status harus dipilih" : undefined}
                onClick={() => onStatusesChange(checked ? statuses.filter((s) => s !== status) : [...statuses, status])}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed ${focusRing} ${
                  checked
                    ? "border-asphalt bg-asphalt text-road-white"
                    : "border-rule bg-surface text-ink-muted hover:border-concrete hover:text-ink"}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${checked ? "bg-marka" : STATUS_MARKS[status].className.split(" ").filter((c) => c.startsWith("bg-")).join(" ") || "bg-concrete"}`}
                />
                {REPORT_LABELS[status]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <SelectField label="Kategori" value={categoryId} onChange={onCategoryChange} options={categoryOptions} />
      <SelectField label="Lokasi parkir" value={locationId} onChange={onLocationChange} options={locationOptions} hint={locationHint} />

      <button type="button" className={buttonClass.secondary} onClick={onReset}>
        <Icon name="refresh" size={14} />
        Atur ulang
      </button>
    </form>
  );
}
