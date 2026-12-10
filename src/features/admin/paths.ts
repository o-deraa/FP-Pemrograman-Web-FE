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
 * TODO(Mamet) src/api/endpoints.ts (all present in the backend OpenAPI):
 *   - category(id)                      PATCH /report-categories/{id}            (D2 awal)
 *   - team(id)                          PATCH /teams/{id}                        (D2 awal)
 *   - mapReportsAdmin                   GET   /map/reports/admin                 (D8)
 *   - attendantCard(id, cardId)         PATCH /attendants/{id}/cards/{cardId}    (D2 lanjutan)
 *   - endPlacement(id, placementId)     POST  /attendants/{id}/placements/{placementId}/end (D2 lanjutan)
 *
 * TODO(Mamet) src/types/api.ts:
 *   - request bodies for create/update of category, parking location, team  (D2 awal)
 *     Local copies for now: api/types.ts (category, team, and location).
 *   - location status labels (pages/locations/locationText.tsx) belong in src/constants.
 *
 * TODO(Mamet) src/api/client.ts:
 *   - keep `error.details` from ErrorEnvelope on ApiRequestError, so 422 field
 *     errors can be shown next to the right input (D2 awal). Until then the
 *     admin forms show the server message only.
 *
 * TODO(Mamet) src/api/client.ts:
 *   - attach X-CSRF-Token (single-flight GET /auth/csrf) to mutations; needed
 *     before any admin create/update can succeed against the real backend.
 *
 * TODO(Mamet) shared auth context:
 *   - provide a value matching `AdminSession` (guard/AdminGuard.tsx) to <AdminRoutes/>.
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
