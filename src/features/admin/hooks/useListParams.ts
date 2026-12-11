import { useCallback, useLayoutEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

/** Keeps page numbers far below the backend limit `(page - 1) * limit <= 2147483647`. */
const MAX_PAGE = 100_000;

export interface ListParams<F extends string> {
  /** Trimmed search text, "" when empty. */
  q: string;
  filter: F;
  /** 1-based. */
  page: number;
  setSearch: (q: string) => void;
  setFilter: (filter: F) => void;
  setPage: (page: number) => void;
  reset: () => void;
}

/**
 * List state (search `q`, `status` filter, `page`) stored in the URL, so reload,
 * back/forward, and shared links keep the same view. Invalid values fall back to
 * the defaults instead of reaching the API. Changing search or filter goes back to page 1.
 */
export function useListParams<F extends string>(filters: readonly F[], defaultFilter: F): ListParams<F> {
  const [params, setParams] = useSearchParams();
  // React Router runs navigations in a transition, and the `prev` it passes to a
  // functional `setSearchParams` is the last *rendered* value. Two quick changes
  // (e.g. filter, then search before the first commits) would lose the first one.
  // Build every change on the latest requested params instead.
  const latest = useRef(params);
  useLayoutEffect(() => {
    latest.current = params;
  }, [params]);

  const q = params.get("q")?.trim() ?? "";
  const rawFilter = params.get("status");
  const filter = rawFilter !== null && (filters as readonly string[]).includes(rawFilter) ? (rawFilter as F) : defaultFilter;
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= MAX_PAGE ? rawPage : 1;

  const update = useCallback((changes: { q?: string; filter?: F; page?: number }) => {
    const next = new URLSearchParams(latest.current);
    const set = (key: string, value: string | undefined, fallback: string) => {
      if (value === undefined) return;
      if (value === fallback || value === "") next.delete(key);
      else next.set(key, value);
    };
    set("q", changes.q?.trim(), "");
    set("status", changes.filter, defaultFilter);
    set("page", changes.page === undefined ? undefined : String(changes.page), "1");
    latest.current = next;
    setParams(next);
  }, [setParams, defaultFilter]);

  return {
    q,
    filter,
    page,
    setSearch: useCallback((value: string) => update({ q: value, page: 1 }), [update]),
    setFilter: useCallback((value: F) => update({ filter: value, page: 1 }), [update]),
    setPage: useCallback((value: number) => update({ page: value }), [update]),
    reset: useCallback(() => update({ q: "", filter: defaultFilter, page: 1 }), [update, defaultFilter]),
  };
}
