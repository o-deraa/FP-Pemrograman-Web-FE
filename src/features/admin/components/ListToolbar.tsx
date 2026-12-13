import { useEffect, useId, useState, type ReactNode } from "react";
import { SelectField } from "./fields";
import { buttonClass, focusRing, surfaceClass } from "./ui";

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
  /** Short explanation under the controls; keep it under ten words. */
  note?: ReactNode;
}

/** Live search: waits for a pause in typing so the list filters as you type. */
const SEARCH_DEBOUNCE_MS = 250;

/**
 * Search and one filter. Typing commits after a short pause, so there is no separate
 * "Cari" button. The draft resets when the committed query changes (back/forward).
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

  useEffect(() => {
    if (draft === query) return;
    const timer = setTimeout(() => onSearch(draft), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, query, onSearch]);

  return (
    <div className={`${surfaceClass} p-4`}>
      <form
        role="search"
        aria-label={searchLabel}
        className={extraFilters?.length
          ? "grid gap-3 md:grid-cols-2 lg:grid-cols-5 lg:items-end"
          : "flex flex-col gap-3 md:flex-row md:items-end"}
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(draft);
        }}
      >
        <div className={extraFilters?.length ? "md:col-span-2" : "flex-1"}>
          <label htmlFor={searchId} className="mb-1.5 block text-xs font-semibold text-ink">{searchLabel}</label>
          <input
            id={searchId}
            type="search"
            value={draft}
            placeholder={searchPlaceholder}
            maxLength={searchMaxLength}
            onChange={(event) => setDraft(event.target.value)}
            className={`block w-full rounded-control border border-concrete bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15 ${focusRing}`}
          />
        </div>
        <SelectField className={extraFilters?.length ? undefined : "md:w-48"} label={filterLabel} value={filter} options={filterOptions} onChange={onFilterChange} />
        {extraFilters?.map((extra) => (
          <SelectField key={extra.label} label={extra.label} value={extra.value} options={extra.options} onChange={extra.onChange} hint={extra.hint} />
        ))}
        {draft !== "" && (
          <button type="button" className={buttonClass.ghost} onClick={() => { setDraft(""); onSearch(""); }}>
            Hapus<span className="sr-only"> pencarian</span>
          </button>
        )}
      </form>
      {note && <p className="mt-3 text-xs text-ink-muted">{note}</p>}
    </div>
  );
}
