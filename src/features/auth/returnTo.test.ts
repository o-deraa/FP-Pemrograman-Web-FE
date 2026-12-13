import { describe, expect, it } from "vitest";
import { ROUTES } from "../../constants/routes";
import { resolvePostLoginPath, sanitizeReturnTo, homeFor } from "./returnTo";

/**
 * returnTo safety. Every rejected shape here is an open-redirect vector that must fall back to a
 * same-origin route chosen by the user's role.
 */
describe("sanitizeReturnTo", () => {
  it("keeps a plain internal path", () => {
    expect(sanitizeReturnTo("/laporan/buat")).toBe("/laporan/buat");
    expect(sanitizeReturnTo("/admin/laporan/x")).toBe("/admin/laporan/x");
  });

  it("rejects an absolute URL with a scheme", () => {
    expect(sanitizeReturnTo("https://example.com")).toBeNull();
    expect(sanitizeReturnTo("http://example.com/path")).toBeNull();
  });

  it("rejects a protocol-relative URL", () => {
    expect(sanitizeReturnTo("//example.com")).toBeNull();
  });

  it("rejects a backslash, including the /\\ form browsers normalise to //", () => {
    expect(sanitizeReturnTo("/\\example.com")).toBeNull();
    expect(sanitizeReturnTo("/a\\b")).toBeNull();
  });

  it("rejects an embedded scheme", () => {
    expect(sanitizeReturnTo("/redirect?to=https://example.com")).toBeNull();
    expect(sanitizeReturnTo("javascript:alert(1)")).toBeNull();
  });

  it("rejects control characters and a leading space", () => {
    expect(sanitizeReturnTo("/\ta")).toBeNull();
    expect(sanitizeReturnTo("/\u0000admin")).toBeNull();
    expect(sanitizeReturnTo("/ admin")).toBeNull();
  });

  it("rejects empty and null", () => {
    expect(sanitizeReturnTo("")).toBeNull();
    expect(sanitizeReturnTo(null)).toBeNull();
    expect(sanitizeReturnTo(undefined)).toBeNull();
  });
});

/**
 * Landing route per role. Mirrors spec section 2 and the test table in section 10.
 */
describe("resolvePostLoginPath", () => {
  const cases: Array<{ returnTo: string | null; admin: string; masyarakat: string; note: string }> = [
    {
      returnTo: "https://example.com",
      admin: ROUTES.adminDashboard,
      masyarakat: ROUTES.createReport,
      note: "absolute URL ignored",
    },
    {
      returnTo: "//example.com",
      admin: ROUTES.adminDashboard,
      masyarakat: ROUTES.createReport,
      note: "protocol-relative ignored",
    },
    {
      returnTo: "/\\example.com",
      admin: ROUTES.adminDashboard,
      masyarakat: ROUTES.createReport,
      note: "backslash form ignored",
    },
    {
      returnTo: "/admin/laporan/x",
      admin: "/admin/laporan/x",
      masyarakat: ROUTES.createReport,
      note: "admin path honoured for ADMIN, replaced for MASYARAKAT",
    },
    {
      returnTo: "/laporan/buat",
      admin: ROUTES.adminDashboard,
      masyarakat: "/laporan/buat",
      note: "citizen path honoured for MASYARAKAT, replaced for ADMIN",
    },
    {
      returnTo: null,
      admin: ROUTES.adminDashboard,
      masyarakat: ROUTES.createReport,
      note: "no returnTo",
    },
  ];

  for (const c of cases) {
    it(`ADMIN -> ${c.admin} for ${JSON.stringify(c.returnTo)} (${c.note})`, () => {
      expect(resolvePostLoginPath("ADMIN", c.returnTo)).toBe(c.admin);
    });
    it(`MASYARAKAT -> ${c.masyarakat} for ${JSON.stringify(c.returnTo)} (${c.note})`, () => {
      expect(resolvePostLoginPath("MASYARAKAT", c.returnTo)).toBe(c.masyarakat);
    });
  }

  it("never sends a MASYARAKAT user under /admin", () => {
    for (const raw of ["/admin", "/admin/", "/admin/laporan/x", "/admin/jukir"]) {
      const target = resolvePostLoginPath("MASYARAKAT", raw);
      expect(target.startsWith("/admin")).toBe(false);
    }
  });

  it("homeFor returns the console for ADMIN and the create-report page for MASYARAKAT", () => {
    expect(homeFor("ADMIN")).toBe(ROUTES.adminDashboard);
    expect(homeFor("MASYARAKAT")).toBe(ROUTES.createReport);
  });

  it("homeFor MASYARAKAT is the route the header link promises", () => {
    // The signed-out "+ Buat laporan" link targets /masuk?returnTo=/laporan/buat, so the fallback
    // must be the same page or a user without returnTo lands somewhere unexpected.
    expect(homeFor("MASYARAKAT")).toBe("/laporan/buat");
  });
});
