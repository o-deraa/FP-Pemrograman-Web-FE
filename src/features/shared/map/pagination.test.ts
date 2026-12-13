import { describe, expect, it } from "vitest";
import { isComplete, loadMoreCount, remainingCount } from "./pagination";
import { PUBLIC_MAP_PAGE_SIZE } from "./publicMapQuery";

describe("pagination", () => {
  it("reports what is still hidden", () => {
    expect(remainingCount(1200, 500)).toBe(700);
    expect(remainingCount(300, 500)).toBe(0);
  });

  it("loads at most one server page per click", () => {
    expect(loadMoreCount(2000, 0)).toBe(PUBLIC_MAP_PAGE_SIZE);
    expect(loadMoreCount(1200, 1000)).toBe(200);
    expect(loadMoreCount(300, 500)).toBe(0);
  });

  it("knows when everything is visible", () => {
    expect(isComplete(240, 240)).toBe(true);
    expect(isComplete(241, 240)).toBe(false);
  });
});
