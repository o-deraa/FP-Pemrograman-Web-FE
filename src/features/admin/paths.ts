import { ROUTES } from "../../constants/routes";

/**
 * Absolute admin paths. Values already in `ROUTES` are reused; the rest are local
 * until Mas Mamet (owner of the shared files) adds them. The admin feature does
 * not edit shared files. Everything it needs from them is listed here.
 *
 * TODO(Mamet) src/constants/routes.ts:
 *   - adminMap: "/admin/peta"
 *   - adminCategories: "/admin/kategori"
 *   - adminAttendantDetail: (id) => `/admin/jukir/${encodeURIComponent(id)}`
 *
 * TODO(Mamet) src/api/endpoints.ts (present in the backend OpenAPI):
 *   - done here: attendantCard(id, cardId) and attendantPlacementEnd(id, placementId)
 *     were added to the shared file for D2; review before merge.
 *
 * TODO(Mamet) src/types/api.ts (D2): request types for attendant create/update, card
 * create/update, placement create, and placement end; local copies live in api/types.ts.
 *
 * TODO(Mamet) src/constants:
 *   - location status labels (pages/locations/locationText.tsx) belong there.
 *
 * TODO(Mamet) src/types/api.ts (D3):
 *   - ListReportsQuery.status should accept several statuses (comma-separated in the
 *     backend); local ListAdminReportsQuery is used until then.
 *   - request type for POST /reports/{id}/review ({ note? }); local ReviewReportBody.
 * TODO(Mamet) src/constants: labels for RejectionReason.
 *
 * TODO(Mamet) src/types/api.ts (D5, D6):
 *   - request type for POST /reports/{id}/start ({ note? }); local StartReportBody.
 *   - query types for GET /dashboard/stats and /dashboard/repeat-locations;
 *     local DashboardStatsQuery and RepeatLocationsQuery.
 *
 * TODO(Mamet) src/types/api.ts (D8):
 *   - marker and query types for GET /map/reports/admin; local AdminReportMarker and AdminMapQuery.
 * There is no shared base map component; pages/map/ReportMap.tsx wraps react-leaflet itself.
 *
 * Follow-up in this module: src/types/api.ts now has request types for category,
 * team, and parking location, so the local copies in api/types.ts can be replaced.
 * Its `UpdateParkingLocationRequest.addressNote` does not allow `null` yet.
 */
export const ADMIN_PATHS = {
  dashboard: ROUTES.adminDashboard,
  reports: ROUTES.adminReports,
  reportDetail: ROUTES.adminReportDetail,
  map: `${ROUTES.adminDashboard}/peta`,
  categories: `${ROUTES.adminDashboard}/kategori`,
  locations: ROUTES.adminLocations,
  attendants: ROUTES.adminAttendants,
  attendantDetail: (id: string) => `${ROUTES.adminAttendants}/${encodeURIComponent(id)}`,
  teams: ROUTES.adminTeams,
} as const;

/** Route patterns (with params) used for matching detail pages. */
export const ADMIN_PATTERNS = {
  reportDetail: `${ADMIN_PATHS.reports}/:id`,
  attendantDetail: `${ADMIN_PATHS.attendants}/:id`,
} as const;

/**
 * Converts an absolute admin path to a path relative to the admin mount point,
 * for use inside `<AdminRoutes/>`, which is mounted at `${ADMIN_PATHS.dashboard}/*`.
 */
export function toAdminRelative(absolute: string): string {
  const base = ADMIN_PATHS.dashboard.replace(/\/+$/, "");
  if (absolute === base) return "";
  if (!absolute.startsWith(`${base}/`)) {
    throw new Error(`Path ${absolute} berada di luar ${base}`);
  }
  return absolute.slice(base.length + 1);
}
