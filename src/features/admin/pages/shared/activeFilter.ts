/** Status filter for master data with an `isActive` flag (categories, teams). */
export type ActiveFilter = "semua" | "aktif" | "nonaktif";

export const ACTIVE_FILTERS = ["semua", "aktif", "nonaktif"] as const satisfies readonly ActiveFilter[];

export const ACTIVE_FILTER_OPTIONS = [
  { value: "semua", label: "Semua status" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
] as const satisfies readonly { value: ActiveFilter; label: string }[];

export function matchesActiveFilter(isActive: boolean, filter: ActiveFilter): boolean {
  return filter === "semua" || isActive === (filter === "aktif");
}

export const activeLabel = (isActive: boolean) => (isActive ? "Aktif" : "Nonaktif");

/** Radio value used by edit forms. */
export type ActiveValue = "aktif" | "nonaktif";
export const ACTIVE_RADIO_OPTIONS = [
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
] as const satisfies readonly { value: ActiveValue; label: string }[];

/** Note shown under list toolbars whose filtering runs on the full list in the browser. */
export const CLIENT_FILTER_NOTE =
  "Server mengirim daftar lengkap tanpa pencarian dan halaman. Pencarian, filter, dan pembagian halaman dilakukan di browser. Urutan mengikuti server.";
