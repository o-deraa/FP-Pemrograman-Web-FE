import { matchPath } from "react-router-dom";
import type { IconName } from "./components/icons";
import { ADMIN_PATHS, ADMIN_PATTERNS } from "./paths";

export type AdminNavGroup = "Operasional" | "Data master";
export type AdminNavId =
  | "dashboard" | "reports" | "map"
  | "categories" | "locations" | "attendants" | "teams";

export interface AdminNavItem {
  id: AdminNavId;
  label: string;
  path: string;
  /** `null` for a top-level item, rendered above the grouped sections. */
  group: AdminNavGroup | null;
  icon: IconName;
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = ["Operasional", "Data master"];

export const ADMIN_NAV: readonly AdminNavItem[] = [
  { id: "dashboard", label: "Dashboard", path: ADMIN_PATHS.dashboard, group: null, icon: "grid" },
  { id: "reports", label: "Antrean laporan", path: ADMIN_PATHS.reports, group: "Operasional", icon: "list" },
  { id: "map", label: "Peta laporan", path: ADMIN_PATHS.map, group: "Operasional", icon: "pin" },
  { id: "categories", label: "Kategori laporan", path: ADMIN_PATHS.categories, group: "Data master", icon: "tag" },
  { id: "locations", label: "Lokasi parkir", path: ADMIN_PATHS.locations, group: "Data master", icon: "store" },
  { id: "attendants", label: "Juru parkir", path: ADMIN_PATHS.attendants, group: "Data master", icon: "users" },
  { id: "teams", label: "Tim lapangan", path: ADMIN_PATHS.teams, group: "Data master", icon: "shield" },
];

export const ADMIN_NOT_FOUND_LABEL = "Halaman tidak ditemukan";

const DETAIL_PAGES: readonly { pattern: string; parent: AdminNavId; label: string }[] = [
  { pattern: ADMIN_PATTERNS.reportDetail, parent: "reports", label: "Detail laporan" },
  { pattern: ADMIN_PATTERNS.attendantDetail, parent: "attendants", label: "Detail juru parkir" },
];

export interface AdminCrumb {
  label: string;
  /** Absent for the current page. */
  path?: string;
}

function navById(id: AdminNavId): AdminNavItem {
  const item = ADMIN_NAV.find((n) => n.id === id);
  if (!item) throw new Error(`Navigasi admin "${id}" tidak terdaftar`);
  return item;
}

/**
 * Ancestors only. The page's own name lives in the h1, so repeating it here — or
 * adding a "Konsol Admin" root — would print the same words twice on screen.
 */
export function getAdminBreadcrumbs(pathname: string): AdminCrumb[] {
  const item = ADMIN_NAV.find((n) => matchPath({ path: n.path, end: true }, pathname));
  if (item) return [];
  for (const detail of DETAIL_PAGES) {
    if (matchPath({ path: detail.pattern, end: true }, pathname)) {
      const parent = navById(detail.parent);
      return [{ label: parent.label, path: parent.path }];
    }
  }
  return [];
}

/** Name of the page itself, used by the h1 and the document title. */
export function getAdminPageLabel(pathname: string): string {
  const item = ADMIN_NAV.find((n) => matchPath({ path: n.path, end: true }, pathname));
  if (item) return item.label;
  for (const detail of DETAIL_PAGES) {
    if (matchPath({ path: detail.pattern, end: true }, pathname)) return detail.label;
  }
  return ADMIN_NOT_FOUND_LABEL;
}
