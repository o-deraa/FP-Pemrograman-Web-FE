import { describe, expect, it } from "vitest";
import type { AdminReportMarker } from "../../api/types";
import { SPREAD_RADIUS_PX, groupMarkers, spreadOffsets } from "./markerGroups";

const marker = (id: string, latitude: number, longitude: number): AdminReportMarker => ({
  id,
  publicCode: `P-${id}`,
  title: `Laporan ${id}`,
  status: "TERVERIFIKASI",
  categoryId: "22222222-2222-2222-2222-222222222222",
  occurredAt: "2026-12-01T00:00:00.000Z",
  createdAt: "2026-12-01T00:00:00.000Z",
  location: { latitude, longitude },
  publishLocation: true,
  locationApproved: true,
  teamId: null,
  locationId: null,
});

describe("groupMarkers", () => {
  it("keeps a single report as its own group", () => {
    const groups = groupMarkers([marker("a", -7.2575, 112.7521)]);
    expect(groups).toHaveLength(1);
    expect(groups[0].markers).toHaveLength(1);
  });

  it("puts reports on the same coordinate into one group", () => {
    const groups = groupMarkers([
      marker("a", -7.2575, 112.7521),
      marker("b", -7.2575, 112.7521),
      marker("c", -7.3, 112.8),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].markers.map((m) => m.id)).toEqual(["a", "b"]);
    expect(groups[1].markers.map((m) => m.id)).toEqual(["c"]);
  });

  it("keeps reports a metre apart in separate groups", () => {
    const groups = groupMarkers([
      marker("a", -7.2575, 112.7521),
      marker("b", -7.257501, 112.7521),
    ]);
    expect(groups).toHaveLength(2);
  });

  it("keeps the order the server sent", () => {
    const groups = groupMarkers([
      marker("a", -7.3, 112.8),
      marker("b", -7.25, 112.75),
      marker("c", -7.3, 112.8),
    ]);
    expect(groups.map((group) => group.markers[0].id)).toEqual(["a", "b"]);
  });

  it("keeps every report of a large stack", () => {
    const markers = Array.from({ length: 7 }, (_, index) => marker(`m${index}`, -7.2575, 112.7521));
    const groups = groupMarkers(markers);
    expect(groups).toHaveLength(1);
    expect(groups[0].markers).toHaveLength(7);
  });
});

describe("spreadOffsets", () => {
  it("leaves a lone point where it is", () => {
    expect(spreadOffsets(1)).toEqual([{ dx: 0, dy: 0 }]);
    expect(spreadOffsets(0)).toEqual([{ dx: 0, dy: 0 }]);
  });

  it("gives every report of a stack its own place", () => {
    for (const count of [2, 3, 4, 5, 6, 7]) {
      const offsets = spreadOffsets(count);
      expect(offsets).toHaveLength(count);
      const keys = new Set(offsets.map((o) => `${o.dx},${o.dy}`));
      expect(keys.size).toBe(count);
      for (const offset of offsets) {
        // Every marker leaves the exact point, and never further than the ring it belongs to.
        expect(Math.hypot(offset.dx, offset.dy)).toBeGreaterThanOrEqual(SPREAD_RADIUS_PX - 1);
        if (count <= 6) expect(Math.hypot(offset.dx, offset.dy)).toBeLessThanOrEqual(SPREAD_RADIUS_PX + 1);
      }
    }
  });

  it("spreads further once a ring of six is crowded", () => {
    const wide = spreadOffsets(12);
    expect(Math.max(...wide.map((o) => Math.hypot(o.dx, o.dy)))).toBeGreaterThan(SPREAD_RADIUS_PX);
  });
});
