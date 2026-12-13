import { describe, expect, it } from "vitest";
import { REPORT_STATUSES } from "../../../../constants/domain";
import { dotMarkup, STATUS_STYLE } from "./statusStyle";

/**
 * The seven statuses must never share a shape: that is what keeps them readable in
 * greyscale. Colour is checked for uniqueness separately, since two statuses may share
 * a hue family as long as the shape differs.
 */
describe("statusStyle", () => {
  it("gives every status its own shape", () => {
    const shapes = REPORT_STATUSES.map((status) => STATUS_STYLE[status].shape);
    expect(new Set(shapes).size).toBe(REPORT_STATUSES.length);
  });

  it("gives every status its own colour", () => {
    const colours = REPORT_STATUSES.map((status) => STATUS_STYLE[status].hex);
    expect(new Set(colours).size).toBe(REPORT_STATUSES.length);
  });

  it("covers all seven statuses and nothing else", () => {
    expect(Object.keys(STATUS_STYLE).sort()).toEqual([...REPORT_STATUSES].sort());
  });

  it("renders the colour and size it is asked for", () => {
    const markup = dotMarkup("DITUGASKAN", 14);
    expect(markup).toContain('width="14"');
    expect(markup).toContain("--road-blue");
    expect(markup).toContain('aria-hidden="true"');
  });

  it("keeps DIAJUKAN and DITINJAU apart in both shape and colour", () => {
    const first = STATUS_STYLE.DIAJUKAN;
    const second = STATUS_STYLE.DITINJAU;
    expect(first.shape).not.toBe(second.shape);
    expect(first.hex).not.toBe(second.hex);
  });
});
