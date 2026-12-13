import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Token parity guard.
 *
 * theme.css defines the same token set three times: :root (light), the prefers-color-scheme
 * block (OS default), and [data-theme="dark"]. A token added to one but not the others produces
 * a theme where that value silently falls back, which is invisible in review and obvious only to
 * a user who happens to be in the wrong mode. This fails on any drift.
 *
 * `--legacy-*`-style aliases are included on purpose: they must also exist in all three blocks.
 */
const CSS = readFileSync(new URL("./theme.css", import.meta.url), "utf8");

/** Tokens declared directly (not through @theme inline, which only maps them). */
function tokensIn(block: string): Set<string> {
  const names = new Set<string>();
  for (const match of block.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gim)) names.add(match[1]);
  return names;
}

function blockBetween(startPattern: RegExp, endPattern: RegExp): string {
  const start = CSS.search(startPattern);
  if (start === -1) throw new Error(`block not found: ${startPattern}`);
  const rest = CSS.slice(start);
  const end = rest.slice(1).search(endPattern);
  return end === -1 ? rest : rest.slice(0, end + 1);
}

// :root { ... } - the first plain :root block
const lightBlock = blockBetween(/^:root\s*\{/m, /^\}/m);
// @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ... } }
const mediaBlock = blockBetween(
  /@media \(prefers-color-scheme: dark\) \{/,
  /^\[data-theme="dark"\] \{/m,
);
// [data-theme="dark"] { ... }
const darkBlock = blockBetween(/^\[data-theme="dark"\]\s*\{/m, /^\/\* Explicit light choice/m);

const light = tokensIn(lightBlock);
const media = tokensIn(mediaBlock);
const dark = tokensIn(darkBlock);

/** Tokens that only make sense in one mode, if any are ever added deliberately. */
const MODE_SPECIFIC = new Set<string>(["--shadow-card"]);

describe("theme token parity", () => {
  it("parses a plausible number of tokens from each block", () => {
    // Guards against the regex silently matching an empty block and passing trivially.
    expect(light.size).toBeGreaterThan(25);
    expect(media.size).toBeGreaterThan(10);
    expect(dark.size).toBeGreaterThan(10);
  });

  it("has every :root token in the dark block", () => {
    const missing = [...light].filter((t) => !MODE_SPECIFIC.has(t) && !dark.has(t));
    expect(missing, `missing from [data-theme="dark"]: ${missing.join(", ")}`).toEqual([]);
  });

  it("has every dark token in :root", () => {
    const missing = [...dark].filter((t) => !MODE_SPECIFIC.has(t) && !light.has(t));
    expect(missing, `missing from :root: ${missing.join(", ")}`).toEqual([]);
  });

  it("keeps the OS-following block in step with both", () => {
    const expected = [...light].filter((t) => !MODE_SPECIFIC.has(t)).sort();
    expect([...media].filter((t) => !MODE_SPECIFIC.has(t)).sort()).toEqual(expected);
  });

  it("declares color-scheme in the light and dark blocks", () => {
    expect(lightBlock).toMatch(/color-scheme:\s*light/);
    expect(darkBlock).toMatch(/color-scheme:\s*dark/);
    expect(mediaBlock).toMatch(/color-scheme:\s*dark/);
  });

  it("maps each theme token into Tailwind via @theme inline", () => {
    const themeBlock = blockBetween(/@theme inline\s*\{/, /^\}/m);
    const colours = [...themeBlock.matchAll(/--color-([a-z0-9-]+)\s*:/g)].map((m) => m[1]);
    // The utilities the components rely on.
    for (const required of [
      "page", "surface", "raised", "sunk", "chrome", "chrome-hover",
      "primary", "muted", "on-chrome", "border", "border-strong", "focus-ring",
      "accent", "on-accent", "accent-tint", "accent-ink",
      "status-review-icon", "status-verified-icon", "status-assigned-icon",
      "status-progress-icon", "status-done-icon", "status-done-tint",
      "status-rejected-icon", "status-invalid-text", "status-invalid-tint",
      "p-marker-fill", "p-marker-ink",
    ]) {
      expect(colours, `--color-${required} missing from @theme inline`).toContain(required);
    }
  });
});
