/** Endpoint paths relative to ENV.apiBaseUrl = .../api/v1. */
const encoded = (v: string) => encodeURIComponent(v);
export const API_ENDPOINTS = {
  health: "/health",
  login: "/auth/login",
  register: "/auth/register",
  csrf: "/auth/csrf",
  logout: "/auth/logout",
  me: "/auth/me",
  /**
   * TODO(backend contract pending): implemented on FP-Pemrograman-Web-BE branch `dewan`, migration
   * not applied, not yet on origin/main. Until it merges, these paths 404 against the dev server.
   * See AUTH_CONTRACT.md and src/api/passwordReset.ts.
   */
  passwordForgot: "/auth/password/forgot",
  passwordReset: "/auth/password/reset",
  categories: "/report-categories",
  category: (id: string) => `/report-categories/${encoded(id)}`,
  publicMap: "/map/reports",
  mapReportsAdmin: "/map/reports/admin",
  teams: "/teams",
  team: (id: string) => `/teams/${encoded(id)}`,
  locations: "/parking-locations",
  location: (id: string) => `/parking-locations/${encoded(id)}`,
  attendants: "/attendants",
  attendant: (id: string) => `/attendants/${encoded(id)}`,
  /** Lookup publik jabaran kode, dipakai rute `/juru-parkir/:code`. */
  attendantByCode: (code: string) => `/attendants/code/${encoded(code)}`,
  attendantVerify: (id: string) => `/attendants/${encoded(id)}/verification`,
  attendantCards: (id: string) => `/attendants/${encoded(id)}/cards`,
  attendantCard: (id: string, cardId: string) => `/attendants/${encoded(id)}/cards/${encoded(cardId)}`,
  attendantPlacements: (id: string) => `/attendants/${encoded(id)}/placements`,
  attendantPlacementEnd: (id: string, placementId: string) =>
    `/attendants/${encoded(id)}/placements/${encoded(placementId)}/end`,
  reports: "/reports",
  report: (id: string) => `/reports/${encoded(id)}`,
  duplicateCandidates: "/reports/duplicate-candidates",
  review: (id: string) => `/reports/${encoded(id)}/review`,
  decision: (id: string) => `/reports/${encoded(id)}/decision`,
  publication: (id: string) => `/reports/${encoded(id)}/publication`,
  assign: (id: string) => `/reports/${encoded(id)}/assign`,
  start: (id: string) => `/reports/${encoded(id)}/start`,
  resolve: (id: string) => `/reports/${encoded(id)}/resolve`,
  logs: (id: string) => `/reports/${encoded(id)}/logs`,
  dashboardStats: "/dashboard/stats",
  repeatLocations: "/dashboard/repeat-locations",
} as const;
