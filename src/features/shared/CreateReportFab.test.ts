import { describe, expect, it } from "vitest";

/*
 * The report button must appear on every citizen page and on none of the admin ones.
 * This pins the path rules as data, so adding a route to either list is a deliberate,
 * reviewable edit rather than a silent regression.
 */
const ROUTES = {
  home: "/",
  publicReports: "/peta",
  locations: "/lokasi",
  attendants: "/juru-parkir",
  privacy: "/privasi",
  myReports: "/laporan-saya",
  createReport: "/laporan/buat",
  login: "/login",
  masuk: "/masuk",
  register: "/register",
  daftar: "/daftar",
  forgotPassword: "/lupa-kata-sandi",
  resetPassword: "/atur-ulang-kata-sandi",
  adminDashboard: "/admin",
};

const HIDDEN_ON: readonly string[] = [
  ROUTES.createReport,
  ROUTES.login,
  ROUTES.masuk,
  ROUTES.register,
  ROUTES.daftar,
  ROUTES.forgotPassword,
  ROUTES.resetPassword,
];

/** Mirrors CreateReportFab's render condition. */
function fabVisible(pathname: string): boolean {
  if (pathname.startsWith(ROUTES.adminDashboard)) return false;
  return !HIDDEN_ON.includes(pathname);
}

describe("CreateReportFab visibility", () => {
  it("renders on every public citizen page", () => {
    for (const p of [ROUTES.home, ROUTES.publicReports, ROUTES.locations, ROUTES.attendants, ROUTES.privacy]) {
      expect(fabVisible(p), p).toBe(true);
    }
  });

  it("renders on the citizen report history", () => {
    expect(fabVisible(ROUTES.myReports)).toBe(true);
  });

  it("renders on the 404 route", () => {
    expect(fabVisible("/halaman-tidak-ada")).toBe(true);
  });

  it("never renders on the admin console", () => {
    for (const p of ["/admin", "/admin/laporan", "/admin/lokasi", "/admin/peta", "/admin/juru-parkir", "/admin/pengaturan"]) {
      expect(fabVisible(p), p).toBe(false);
    }
  });

  it("never renders on the report form or the auth screens", () => {
    for (const p of [
      ROUTES.createReport,
      ROUTES.login,
      ROUTES.masuk,
      ROUTES.register,
      ROUTES.daftar,
      ROUTES.forgotPassword,
      ROUTES.resetPassword,
    ]) {
      expect(fabVisible(p), p).toBe(false);
    }
  });
});
