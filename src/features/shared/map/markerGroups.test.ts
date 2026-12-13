import { describe, expect, it } from "vitest";
import { groupByPoint, SPREAD_RADIUS_PX, spreadOffsets } from "./markerGroups";

const item = (id: string, lat: number, lng: number) => ({ id, point: { lat, lng } });

describe("groupByPoint", () => {
  it("puts reports with the same coordinate in one group", () => {
    const groups = groupByPoint([
      item("a", -7.2575, 112.7521),
      item("b", -7.2575, 112.7521),
      item("c", -7.26, 112.76),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].markers.map((m) => m.id)).toEqual(["a", "b"]);
    expect(groups[1].markers.map((m) => m.id)).toEqual(["c"]);
  });

  it("treats points that differ only beyond seven decimals as one point", () => {
    const groups = groupByPoint([item("a", -7.2575, 112.7521), item("b", -7.25750001, 112.75210001)]);
    expect(groups).toHaveLength(1);
  });

  it("keeps points that are visibly apart as separate groups", () => {
    const groups = groupByPoint([item("a", -7.2575, 112.7521), item("b", -7.25751, 112.7521)]);
    expect(groups).toHaveLength(2);
  });

  it("keeps the order the server sent", () => {
    const groups = groupByPoint([item("b", -7.3, 112.8), item("a", -7.2, 112.7)]);
    expect(groups.map((g) => g.markers[0].id)).toEqual(["b", "a"]);
  });

  it("returns nothing for an empty list", () => {
    expect(groupByPoint([])).toEqual([]);
  });
});

describe("spreadOffsets", () => {
  it("leaves a single marker on its exact point", () => {
    expect(spreadOffsets(1)).toEqual([{ dx: 0, dy: 0 }]);
  });

  it("gives every marker in a group its own offset", () => {
    const offsets = spreadOffsets(3);
    expect(offsets).toHaveLength(3);
    expect(new Set(offsets.map((o) => `${o.dx},${o.dy}`)).size).toBe(3);
  });

  it("spreads on the ring, not on the stored coordinate", () => {
    const offsets = spreadOffsets(6);
    for (const offset of offsets) {
      expect(Math.round(Math.hypot(offset.dx, offset.dy))).toBe(SPREAD_RADIUS_PX);
    }
  });

  it("widens the ring when a group is crowded", () => {
    const wide = spreadOffsets(12);
    const radius = Math.round(Math.hypot(wide[0].dx, wide[0].dy));
    expect(radius).toBeGreaterThan(SPREAD_RADIUS_PX);
  });
});
