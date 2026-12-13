import { describe, expect, it } from "vitest";
import {
  buildPublicMapQuery, mapFilterKey, PUBLIC_MAP_PAGE_SIZE, readStatuses, writeStatuses,
} from "./publicMapQuery";

describe("buildPublicMapQuery", () => {
  it("omits status for the default set, so the server default applies", () => {
    const query = buildPublicMapQuery(["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI"], "", "", 1);
    expect(query).toEqual({ page: 1, limit: PUBLIC_MAP_PAGE_SIZE });
    expect("status" in query).toBe(false);
  });

  it("sends one status as a single CSV value", () => {
    expect(buildPublicMapQuery(["SELESAI"], "", "", 2).status).toBe("SELESAI");
  });

  it("keeps the contract order for several statuses", () => {
    expect(buildPublicMapQuery(["SELESAI", "TERVERIFIKASI"], "", "", 1).status).toBe("TERVERIFIKASI,SELESAI");
  });

  it("falls back to the default when the selection is empty", () => {
    const query = buildPublicMapQuery([], "", "", 1);
    expect("status" in query).toBe(false);
  });

  it("only adds filters that are set", () => {
    const query = buildPublicMapQuery(["TERVERIFIKASI"], "cat-1", "loc-1", 3);
    expect(query).toEqual({ status: "TERVERIFIKASI", categoryId: "cat-1", locationId: "loc-1", page: 3, limit: PUBLIC_MAP_PAGE_SIZE });
  });

  it("never asks for a page below one", () => {
    expect(buildPublicMapQuery(["TERVERIFIKASI"], "", "", 0).page).toBe(1);
  });
});

describe("status URL round trip", () => {
  it("drops unknown names and keeps the default when nothing valid is left", () => {
    expect(readStatuses("DIAJUKAN,DITINJAU")).toEqual(["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI"]);
    expect(readStatuses("TERVERIFIKASI,NGAWUR")).toEqual(["TERVERIFIKASI"]);
    expect(readStatuses(null)).toEqual(["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI"]);
  });

  it("writes an empty value for the default set", () => {
    expect(writeStatuses(["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI"])).toBe("");
    expect(writeStatuses(["DITINDAKLANJUTI"])).toBe("DITINDAKLANJUTI");
  });
});

describe("mapFilterKey", () => {
  it("does not change when only the data is refreshed", () => {
    const first = mapFilterKey(["TERVERIFIKASI"], "", "");
    const again = mapFilterKey(["TERVERIFIKASI"], "", "");
    expect(again).toBe(first);
  });

  it("changes when a filter changes", () => {
    expect(mapFilterKey(["TERVERIFIKASI", "SELESAI"], "", "")).not.toBe(mapFilterKey(["TERVERIFIKASI"], "", ""));
    expect(mapFilterKey(["TERVERIFIKASI"], "cat-1", "")).not.toBe(mapFilterKey(["TERVERIFIKASI"], "", ""));
    expect(mapFilterKey(["TERVERIFIKASI"], "", "loc-1")).not.toBe(mapFilterKey(["TERVERIFIKASI"], "", ""));
  });
});
