import { describe, expect, it } from "vitest";

const ROUTES = {
  home: "/",
  publicReports: "/laporan",
  createReport: "/laporan/buat",
  myReports: "/laporan-saya",
  locations: "/lokasi-parkir",
  attendants: "/juru-parkir",
};

/** Mirrors isNavActive in Layout.tsx. */
function isNavActive(to: string, pathname: string): boolean {
  if (to === ROUTES.publicReports) {
    if (pathname === ROUTES.createReport) return false;
    return pathname === ROUTES.publicReports || pathname.startsWith(`${ROUTES.publicReports}/`);
  }
  if (to === ROUTES.myReports) {
    return pathname === ROUTES.myReports || pathname === ROUTES.createReport;
  }
  if (to === ROUTES.home) return pathname === ROUTES.home;
  return pathname === to || pathname.startsWith(`${to}/`);
}

describe("nav active tab", () => {
  it("marks Laporan Saya active on the create form, not Peta Laporan", () => {
    // The reported bug: /laporan/buat is a prefix of /laporan, so NavLink lit up
    // "Peta Laporan" while the user was filling in their own report.
    expect(isNavActive(ROUTES.myReports, ROUTES.createReport)).toBe(true);
    expect(isNavActive(ROUTES.publicReports, ROUTES.createReport)).toBe(false);
  });

  it("marks Laporan Saya active on its own page", () => {
    expect(isNavActive(ROUTES.myReports, ROUTES.myReports)).toBe(true);
    expect(isNavActive(ROUTES.publicReports, ROUTES.myReports)).toBe(false);
  });

  it("keeps Peta Laporan active on the map and on a public report detail", () => {
    expect(isNavActive(ROUTES.publicReports, ROUTES.publicReports)).toBe(true);
    expect(isNavActive(ROUTES.publicReports, "/laporan/abc-123")).toBe(true);
    // ...but a report detail must not activate Laporan Saya.
    expect(isNavActive(ROUTES.myReports, "/laporan/abc-123")).toBe(false);
  });

  it("marks Beranda active only on the exact home path", () => {
    expect(isNavActive(ROUTES.home, "/")).toBe(true);
    expect(isNavActive(ROUTES.home, "/laporan")).toBe(false);
  });

  it("marks a nested path active for its own section", () => {
    expect(isNavActive(ROUTES.attendants, "/juru-parkir/JKS-001")).toBe(true);
    expect(isNavActive(ROUTES.locations, "/lokasi-parkir")).toBe(true);
  });
});
