import { describe, expect, it } from "vitest";
import { REPORT_LABELS, REPORT_STATUSES } from "../../../../constants/domain";
import { STATUS_STYLE } from "./statusStyle";

/**
 * Icons replace dots: legibility in greyscale now rests on every status having its own
 * icon, and on every colour reaching 3:1 on the surfaces it is drawn on.
 */
const luminance = (hex: string) => {
  const [r, g, b] = (hex.slice(1).match(/../g) ?? []).map((pair) => {
    const channel = parseInt(pair, 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("statusStyle", () => {
  it("gives every status its own icon", () => {
    const icons = REPORT_STATUSES.map((status) => STATUS_STYLE[status].icon);
    expect(new Set(icons).size).toBe(REPORT_STATUSES.length);
  });

  it("covers all seven statuses and nothing else", () => {
    expect(Object.keys(STATUS_STYLE).sort()).toEqual([...REPORT_STATUSES].sort());
  });

  it("uses the same labels as the domain constants", () => {
    for (const status of REPORT_STATUSES) {
      expect(STATUS_STYLE[status].label).toBe(REPORT_LABELS[status]);
    }
  });

  it("keeps every icon colour at or above 3:1 on surface and road-white", () => {
    for (const status of REPORT_STATUSES) {
      const { hex } = STATUS_STYLE[status];
      expect(contrast(hex, "#FFFFFF"), status).toBeGreaterThanOrEqual(3);
      expect(contrast(hex, "#F4F2EC"), status).toBeGreaterThanOrEqual(3);
    }
  });

  it("marks only DIAJUKAN with the marka fill", () => {
    const marka = REPORT_STATUSES.filter((status) => STATUS_STYLE[status].markerFill === "marka");
    expect(marka).toEqual(["DIAJUKAN"]);
    expect(STATUS_STYLE.DIAJUKAN.markerInk).toBe("asphalt");
  });

  it("puts DIAJUKAN's asphalt icon above 3:1 on its marka marker", () => {
    expect(contrast("#1C1E21", "#F5C400")).toBeGreaterThanOrEqual(3);
  });
});
