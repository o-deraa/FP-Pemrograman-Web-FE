import { describe, expect, it } from "vitest";
import { safeAdminReturnTo } from "./AuthPage";
import { ROUTES } from "../../constants/routes";

describe("safeAdminReturnTo", () => {
  it("keeps a valid internal admin path", () => {
    expect(safeAdminReturnTo("/admin/laporan/abc")).toBe("/admin/laporan/abc");
  });

  it("accepts the console root", () => {
    expect(safeAdminReturnTo("/admin")).toBe("/admin");
  });

  it("rejects absolute URLs", () => {
    expect(safeAdminReturnTo("https://example.com")).toBe(ROUTES.adminDashboard);
  });

  it("rejects protocol-relative URLs", () => {
    expect(safeAdminReturnTo("//example.com")).toBe(ROUTES.adminDashboard);
  });

  it("rejects an internal path outside /admin", () => {
    expect(safeAdminReturnTo("/laporan/abc")).toBe(ROUTES.adminDashboard);
  });

  it("rejects a javascript: payload", () => {
    expect(safeAdminReturnTo("javascript:alert(1)")).toBe(ROUTES.adminDashboard);
  });

  it("rejects a path that only looks like /admin", () => {
    expect(safeAdminReturnTo("/administrator")).toBe(ROUTES.adminDashboard);
  });

  it("falls back when nothing is given", () => {
    expect(safeAdminReturnTo(null)).toBe(ROUTES.adminDashboard);
    expect(safeAdminReturnTo("")).toBe(ROUTES.adminDashboard);
  });
});
