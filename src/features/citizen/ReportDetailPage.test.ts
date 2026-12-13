import { describe, expect, it } from "vitest";
import { publicLocationLine } from "./publicLocationLine";

/**
 * Regression guard for the published-report header.
 *
 * The header used to be a hard-coded "Lokasi tidak tersedia untuk publik" string, so a report
 * that WAS published still told the reader its location was withheld, directly above a map
 * drawing that very location.
 */
const OCCURRED = "2026-12-13T15:23:04.904Z";
const LOC = { latitude: -7.263, longitude: 112.722 };

describe("publicLocationLine", () => {
  it("names the registered location once the point is published", () => {
    const line = publicLocationLine({ location: LOC, parkingLocationName: "Titik Parkir Simulasi 1" }, OCCURRED);
    expect(line).toContain("Titik Parkir Simulasi 1");
    expect(line).not.toContain("tidak tersedia");
  });

  it("falls back to a neutral phrase when the point has no registered location", () => {
    const line = publicLocationLine({ location: LOC, parkingLocationName: null }, OCCURRED);
    expect(line).toContain("Titik kejadian terverifikasi");
    expect(line).not.toContain("tidak tersedia");
  });

  it("still says unavailable when the backend withheld the point", () => {
    const line = publicLocationLine({ parkingLocationName: null }, OCCURRED);
    expect(line).toContain("Lokasi tidak tersedia untuk publik");
  });

  it("always states the incident time", () => {
    expect(publicLocationLine({ location: LOC }, OCCURRED)).toContain("Waktu kejadian");
    expect(publicLocationLine({}, OCCURRED)).toContain("Waktu kejadian");
  });
});
