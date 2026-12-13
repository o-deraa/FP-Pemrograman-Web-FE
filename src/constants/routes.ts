/** React Router path patterns. Keep URL params and navigation centralized. */
export const ROUTES = {
  home: "/",
  login: "/login",
  /** Alias so `/masuk` also opens the sign-in page. */
  masuk: "/masuk",
  register: "/register",
  attendants: "/juru-parkir",
  /** Detail publik diresolusikan lewat kode jukir, bukan UUID internal. */
  attendantDetail: (code: string) => `/juru-parkir/${encodeURIComponent(code)}`,
  locations: "/lokasi-parkir",
  publicReports: "/laporan",
  reportDetail: (id: string) => `/laporan/${encodeURIComponent(id)}`,
  createReport: "/laporan/buat",
  myReports: "/laporan-saya",
  devNeonCheck: "/dev/neon-check",
  adminDashboard: "/admin",
  adminReports: "/admin/laporan",
  adminReportDetail: (id: string) => `/admin/laporan/${encodeURIComponent(id)}`,
  adminAttendants: "/admin/jukir",
  adminLocations: "/admin/lokasi",
  adminTeams: "/admin/tim",
} as const;
