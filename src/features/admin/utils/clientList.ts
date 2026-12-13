import type { Pagination } from "../../../types/api";

/**
 * Helpers for endpoints that return the complete list without query parameters
 * (GET /report-categories, GET /teams). They filter and page the FULL response in
 * the browser and keep the backend order. They never sort.
 *
 * Do not use these on a paginated server response: filtering one page would
 * look like a search over all data.
 *
 * Pending confirmation from Ode (D2 awal): client-side filtering for categories and teams.
 */
export const CLIENT_PAGE_SIZE = 10;

function normalize(text: string): string {
  return text.trim().toLocaleLowerCase("id-ID");
}

/** Case-insensitive "contains" match. An empty query matches everything. */
export function matchesSearch(fields: readonly string[], query: string): boolean {
  const q = normalize(query);
  return q === "" || fields.some((field) => normalize(field).includes(q));
}

/** Slices a full list into one page. A page past the end is clamped to the last page. */
export function paginateClient<T>(items: readonly T[], page: number, limit = CLIENT_PAGE_SIZE): { items: T[]; pagination: Pagination } {
  const total = items.length;
  const totalPages = Math.ceil(total / limit);
  const current = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const start = (current - 1) * limit;
  return { items: items.slice(start, start + limit), pagination: { page: current, limit, total, totalPages } };
}
