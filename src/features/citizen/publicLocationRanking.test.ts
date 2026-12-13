import { describe, expect, it } from "vitest";
import type { PublicMapMarkerItem } from "../shared/map/PublicReportMap";
import { rankLocations } from "./publicLocationRanking";

const marker = (
  id: string,
  parkingLocationId: string | null,
  parkingLocationName: string | null = "Lokasi",
): PublicMapMarkerItem => ({
  id,
  publicCode: `PW-${id}`,
  title: `Laporan ${id}`,
  status: "TERVERIFIKASI",
  categoryId: "cat",
  occurredAt: "2026-12-10T00:00:00.000Z",
  parkingLocationId,
  parkingLocationName,
  location: { latitude: -7.2, longitude: 112.7 },
});

describe("rankLocations", () => {
  it("counts markers per canonical location and sorts by count", () => {
    const ranked = rankLocations([
      marker("a", "loc-1", "Pasar Baru"),
      marker("b", "loc-2", "Stasiun Kota"),
      marker("c", "loc-1", "Pasar Baru"),
    ]);

    expect(ranked).toEqual([
      { id: "loc-1", name: "Pasar Baru", count: 2 },
      { id: "loc-2", name: "Stasiun Kota", count: 1 },
    ]);
  });

  it("ignores markers without a canonical parking location", () => {
    const ranked = rankLocations([marker("a", null), marker("b", "loc-1", "Pasar Baru")]);

    expect(ranked).toEqual([{ id: "loc-1", name: "Pasar Baru", count: 1 }]);
  });

  it("breaks ties by name and caps the list", () => {
    const ranked = rankLocations(
      [
        marker("m1", "loc-1", "Charlie"),
        marker("m2", "loc-2", "Alpha"),
        marker("m3", "loc-3", "Beta"),
      ],
      2,
    );

    expect(ranked).toHaveLength(2);
    expect(ranked.map((row) => row.name)).toEqual(["Alpha", "Beta"]);
    expect(ranked.every((row) => row.count === 1)).toBe(true);
  });
});
