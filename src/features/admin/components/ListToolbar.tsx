import { useId, useState, type ReactNode } from "react";
import { SelectField } from "./fields";
import { buttonClass, focusRing } from "./ui";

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
  searchLabel, searchPlaceholder, searchMaxLength, query, onSearch, filterLabel, filter, filterOptions, onFilterChange, note,
}: ListToolbarProps<F>) {
  const [draft, setDraft] = useState(query);
  const searchId = useId();
  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4">
      <form
        role="search"
        aria-label={searchLabel}
        className="flex flex-col gap-3 md:flex-row md:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(draft);
        }}
      >
        <div className="flex-1">
          <label htmlFor={searchId} className="block text-sm font-medium text-slate-800">{searchLabel}</label>
          <input
            id={searchId}
            type="search"
            value={draft}
            placeholder={searchPlaceholder}
            maxLength={searchMaxLength}
            onChange={(event) => setDraft(event.target.value)}
            className={`mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm ${focusRing}`}
          />
        </div>
        <SelectField className="md:w-48" label={filterLabel} value={filter} options={filterOptions} onChange={onFilterChange} />
        <div className="flex gap-2">
          <button type="submit" className={buttonClass.primary}>Cari</button>
          {query !== "" && (
            <button type="button" className={buttonClass.secondary} onClick={() => onSearch("")}>
              Hapus pencarian
            </button>
          )}
        </div>
      </form>
      {note && <p className="mt-3 text-xs text-slate-600">{note}</p>}
    </div>
  );
}
