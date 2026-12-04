/** React Router path patterns. Keep URL params and navigation centralized. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  attendants: "/jukir",
  attendantDetail: (id: string) => `/jukir/${encodeURIComponent(id)}`,
  locations: "/lokasi-parkir",
  publicReports: "/laporan",
  reportDetail: (id: string) => `/laporan/${encodeURIComponent(id)}`,
  createReport: "/laporan/buat",
  myReports: "/laporan-saya",
  adminDashboard: "/admin",
  adminReports: "/admin/laporan",
  adminReportDetail: (id: string) => `/admin/laporan/${encodeURIComponent(id)}`,
  adminAttendants: "/admin/jukir",
  adminLocations: "/admin/lokasi",
  adminTeams: "/admin/tim",
} as const;
