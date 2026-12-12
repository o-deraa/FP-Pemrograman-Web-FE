import { describe, expect, it } from "vitest";
import { REPORT_STATUSES } from "../../../../constants/domain";
import { ACTIVE_STATUSES, MAP_PAGE_SIZE, buildMapQuery, readStatuses, writeStatuses } from "./filterQuery";

describe("active statuses", () => {
  it("is the five active statuses, without SELESAI and DITOLAK", () => {
    expect(ACTIVE_STATUSES).toEqual(["DIAJUKAN", "DITINJAU", "TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI"]);
  });
});

describe("buildMapQuery", () => {
  it("sends no status and no includeHistory for the default set", () => {
    const query = buildMapQuery(ACTIVE_STATUSES, "", "", 1);
    expect(query.status).toBeUndefined();
    expect(query.includeHistory).toBeUndefined();
    expect(query.page).toBe(1);
    expect(query.limit).toBe(MAP_PAGE_SIZE);
  });

  it("adds includeHistory as soon as a history status is chosen", () => {
    expect(buildMapQuery(["SELESAI"], "", "", 1)).toMatchObject({ status: ["SELESAI"], includeHistory: true });
    expect(buildMapQuery(["TERVERIFIKASI", "DITOLAK"], "", "", 1))
      .toMatchObject({ status: ["TERVERIFIKASI", "DITOLAK"], includeHistory: true });
  });

  it("asks for everything with includeHistory and no status when all seven are chosen", () => {
    const query = buildMapQuery(REPORT_STATUSES, "", "", 1);
    expect(query.includeHistory).toBe(true);
    expect(query.status).toBeUndefined();
  });

  it("left out of includeHistory for active statuses only", () => {
    const query = buildMapQuery(["DIAJUKAN", "DITUGASKAN"], "", "", 2);
    expect(query).toMatchObject({ status: ["DIAJUKAN", "DITUGASKAN"], page: 2 });
    expect(query.includeHistory).toBeUndefined();
  });

  it("keeps category and location only when they are set", () => {
    const id = "11111111-1111-1111-1111-111111111111";
    expect(buildMapQuery(ACTIVE_STATUSES, id, id, 1)).toMatchObject({ categoryId: id, locationId: id });
    const empty = buildMapQuery(ACTIVE_STATUSES, "", "", 1);
    expect(empty.categoryId).toBeUndefined();
    expect(empty.locationId).toBeUndefined();
  });
});

describe("status values in the URL", () => {
  it("keeps the plain URL for the default set", () => {
    expect(writeStatuses(ACTIVE_STATUSES)).toBe("");
    expect(readStatuses("")).toEqual([...ACTIVE_STATUSES]);
  });

  it("round trips a history selection", () => {
    expect(writeStatuses(["SELESAI"])).toBe("SELESAI");
    expect(readStatuses("SELESAI")).toEqual(["SELESAI"]);
  });

  it("drops unknown names and falls back to the default when nothing is left", () => {
    expect(readStatuses("DITOLAK,NGAWUR")).toEqual(["DITOLAK"]);
    expect(readStatuses("NGAWUR")).toEqual([...ACTIVE_STATUSES]);
  });
});
