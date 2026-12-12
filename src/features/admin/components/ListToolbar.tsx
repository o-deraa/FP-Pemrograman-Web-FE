import { useId, useState, type ReactNode } from "react";
import { SelectField } from "./fields";
import { buttonClass, focusRing } from "./ui";

export interface ExtraFilter {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
  /** Shown under the select, e.g. why its options are missing. */
  hint?: ReactNode;
}

interface ListToolbarProps<F extends string> {
  searchLabel: string;
  searchPlaceholder?: string;
  searchMaxLength?: number;
  query: string;
  onSearch: (query: string) => void;
  filterLabel: string;
  filter: F;
  filterOptions: readonly { value: F; label: string }[];
  onFilterChange: (filter: F) => void;
  /** More filters after the main one; leave out to keep the single-filter layout. */
  extraFilters?: readonly ExtraFilter[];
  /** Short explanation under the controls, e.g. where filtering happens. */
  note?: ReactNode;
}

/**
 * Search (applied on submit, not per keystroke) plus one filter. The draft input
 * resets whenever the committed query changes, e.g. via back/forward.
 */
export function ListToolbar<F extends string>(props: ListToolbarProps<F>) {
  return <ListToolbarInner key={props.query} {...props} />;
}

function ListToolbarInner<F extends string>({
  searchLabel, searchPlaceholder, searchMaxLength, query, onSearch, filterLabel, filter, filterOptions, onFilterChange,
  extraFilters, note,
}: ListToolbarProps<F>) {
  const [draft, setDraft] = useState(query);
  const searchId = useId();
  return (
    <div className="mb-4 rounded-card border border-kapur-200 bg-kapur-0 p-4">
      <form
        role="search"
        aria-label={searchLabel}
        className={extraFilters?.length
          ? "grid gap-3 md:grid-cols-2 lg:grid-cols-4 lg:items-end"
          : "flex flex-col gap-3 md:flex-row md:items-end"}
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(draft);
        }}
      >
        <div className={extraFilters?.length ? "md:col-span-2 lg:col-span-4" : "flex-1"}>
          <label htmlFor={searchId} className="block text-sm font-medium text-kapur-900">{searchLabel}</label>
          <input
            id={searchId}
            type="search"
            value={draft}
            placeholder={searchPlaceholder}
            maxLength={searchMaxLength}
            onChange={(event) => setDraft(event.target.value)}
            className={`mt-1 block w-full rounded-control border border-kapur-300 bg-kapur-0 px-3 py-2 text-sm ${focusRing}`}
          />
        </div>
        <SelectField className={extraFilters?.length ? undefined : "md:w-48"} label={filterLabel} value={filter} options={filterOptions} onChange={onFilterChange} />
        {extraFilters?.map((extra) => (
          <SelectField key={extra.label} label={extra.label} value={extra.value} options={extra.options} onChange={extra.onChange} hint={extra.hint} />
        ))}
        <div className="flex gap-2">
          <button type="submit" className={buttonClass.primary}>Cari</button>
          {query !== "" && (
            <button type="button" className={buttonClass.secondary} onClick={() => onSearch("")}>
              Hapus pencarian
            </button>
          )}
        </div>
      </form>
      {note && <p className="mt-3 text-xs text-kapur-500">{note}</p>}
    </div>
  );
}
