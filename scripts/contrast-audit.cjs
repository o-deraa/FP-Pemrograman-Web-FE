/**
 * Contrast audit for every pair the theme actually uses.
 *
 * Reads the values out of src/styles/theme.css so the numbers cannot drift from the tokens.
 * Icons need 3:1 (WCAG 1.4.11 non-text), text needs 4.5:1 (1.4.3). Reports the lowest ratio per
 * category, which is what the theme report quotes.
 */
const { readFileSync } = require("node:fs");

const CSS = readFileSync(require("node:path").join(__dirname, "..", "src", "styles", "theme.css"), "utf8");

function block(re, end) {
  const start = CSS.search(re);
  const rest = CSS.slice(start);
  const stop = rest.slice(1).search(end);
  return stop === -1 ? rest : rest.slice(0, stop + 1);
}

const lightBlock = block(/^:root\s*\{/m, /^\}/m);
const mediaBlock = block(/@media \(prefers-color-scheme: dark\) \{/, /^\[data-theme="dark"\] \{/m);
const darkBlock = block(/^\[data-theme="dark"\]\s*\{/m, /^\/\* Explicit light choice/m);

function valuesIn(text) {
  const out = {};
  for (const m of text.matchAll(/^\s*(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/gim)) out[m[1]] = m[2];
  return out;
}

const LIGHT = valuesIn(lightBlock);
const DARK = valuesIn(darkBlock);
const MEDIA = valuesIn(mediaBlock);

function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function relLum(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [l1, l2] = [relLum(a), relLum(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

/** Compose a translucent overlay onto an opaque base, the way the browser would. */
function blend(fg, bg, alpha) {
  const f = hexToRgb(fg);
  const b = hexToRgb(bg);
  const mix = f.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)));
  return "#" + mix.map((v) => v.toString(16).padStart(2, "0")).join("");
}

function build(T) {
  const t = (k) => T[`--${k}`];
  return [
    // Text on surfaces
    { label: "text-primary on bg-page", fg: t("text-primary"), bg: t("bg-page"), category: "text", kind: "text" },
    { label: "text-primary on bg-surface", fg: t("text-primary"), bg: t("bg-surface"), category: "text", kind: "text" },
    { label: "text-primary on bg-raised", fg: t("text-primary"), bg: t("bg-raised"), category: "text", kind: "text" },
    { label: "text-primary on bg-sunk", fg: t("text-primary"), bg: t("bg-sunk"), category: "text", kind: "text" },
    { label: "text-muted on bg-page", fg: t("text-muted"), bg: t("bg-page"), category: "text", kind: "text" },
    { label: "text-muted on bg-surface", fg: t("text-muted"), bg: t("bg-surface"), category: "text", kind: "text" },
    { label: "text-muted on bg-raised", fg: t("text-muted"), bg: t("bg-raised"), category: "text", kind: "text" },
    { label: "text-muted on bg-sunk", fg: t("text-muted"), bg: t("bg-sunk"), category: "text", kind: "text" },
    { label: "text-on-chrome on bg-chrome", fg: t("text-on-chrome"), bg: t("bg-chrome"), category: "text", kind: "text" },
    // What the sidebar actually renders on chrome, rather than the muted token.
    { label: "text-on-chrome at 70% on bg-chrome", fg: blend(t("text-on-chrome"), t("bg-chrome"), 0.7), bg: t("bg-chrome"), category: "text", kind: "text" },

    // Accent button
    { label: "on-accent on accent (primary button)", fg: t("on-accent"), bg: t("accent"), category: "accent", kind: "text" },
    { label: "accent-ink-text on accent-tint (chip)", fg: t("accent-ink-text"), bg: t("accent-tint"), category: "accent", kind: "text" },
    { label: "accent-ink on accent-tint (icon)", fg: t("accent-ink"), bg: t("accent-tint"), category: "accent", kind: "icon" },
    { label: "accent-ink on bg-surface (icon)", fg: t("accent-ink"), bg: t("bg-surface"), category: "accent", kind: "icon" },
    // Focus ring on a filled accent button: measured, but the button also has a border and the
    // label, so it is not the only cue.
    { label: "focus-ring on accent", fg: t("focus-ring"), bg: t("accent"), category: "separator", kind: "decor" },
    { label: "accent on bg-chrome (active nav underline)", fg: t("accent"), bg: t("bg-chrome"), category: "accent", kind: "icon" },

    // Status icons on every surface they can sit on
    ...["bg-page", "bg-surface", "bg-raised", "bg-sunk"].flatMap((bg) =>
      ["review-icon", "verified-icon", "assigned-icon", "progress-icon", "done-icon", "rejected-icon"].map((icon) => ({
        label: `${icon} on ${bg}`,
        fg: t(icon),
        bg: t(bg),
        category: "status-icon",
        kind: "icon" ,
      })),
    ),

    // Status chips and invalid data
    { label: "accent-ink-text on accent-tint (DIAJUKAN chip)", fg: t("accent-ink-text"), bg: t("accent-tint"), category: "status-chip", kind: "text" },
    { label: "done-icon on done-tint (SELESAI chip icon)", fg: t("done-icon"), bg: t("done-tint"), category: "status-chip", kind: "icon" },
    { label: "text-primary on done-tint (SELESAI chip text)", fg: t("text-primary"), bg: t("done-tint"), category: "status-chip", kind: "text" },
    { label: "invalid-text on invalid-tint", fg: t("invalid-text"), bg: t("invalid-tint"), category: "status-chip", kind: "text" },
    { label: "invalid-text on bg-surface", fg: t("invalid-text"), bg: t("bg-surface"), category: "status-chip", kind: "text" },

    // Map markers: code text on the status fill, and the on-status ink
    { label: "on-status-icon on verified-icon (marker code)", fg: t("on-status-icon"), bg: t("verified-icon"), category: "map-marker", kind: "text" },
    { label: "on-status-icon on assigned-icon (marker code)", fg: t("on-status-icon"), bg: t("assigned-icon"), category: "map-marker", kind: "text" },
    { label: "on-status-icon on progress-icon (marker code)", fg: t("on-status-icon"), bg: t("progress-icon"), category: "map-marker", kind: "text" },
    { label: "on-status-icon on done-icon (marker code)", fg: t("on-status-icon"), bg: t("done-icon"), category: "map-marker", kind: "text" },
    { label: "on-accent on accent (stack badge)", fg: t("on-accent"), bg: t("accent"), category: "map-marker", kind: "text" },
    { label: "p-marker-ink on p-marker-fill", fg: t("p-marker-ink"), bg: t("p-marker-fill"), category: "map-marker", kind: "text" },
    { label: "p-marker-fill vs bg-surface (P marker edge)", fg: t("p-marker-fill"), bg: t("bg-surface"), category: "map-marker", kind: "icon" },

    // Borders and focus
    // Decorative separators: WCAG 1.4.11 does not require 3:1 for a hairline that is not the only
    // cue for a control. Reported as information, not as a failure.
    { label: "border vs bg-surface (decorative divider)", fg: t("border"), bg: t("bg-surface"), category: "separator", kind: "decor" },
    // Meaningful: the input edge IS the control boundary, so 3:1 applies.
    { label: "border-strong vs bg-surface (input edge)", fg: t("border-strong"), bg: t("bg-surface"), category: "border", kind: "icon" },
    { label: "border-strong vs bg-page (input edge)", fg: t("border-strong"), bg: t("bg-page"), category: "border", kind: "icon" },
    // Header/sidebar separation: the chrome fill is a large area, and the theme also differs in
    // luminance. Treated as decorative because no control depends on it.
    { label: "bg-chrome vs bg-page (chrome separation)", fg: t("bg-chrome"), bg: t("bg-page"), category: "separator", kind: "decor" },
    { label: "focus-ring vs bg-surface", fg: t("focus-ring"), bg: t("bg-surface"), category: "border", kind: "icon" },
    { label: "focus-ring vs bg-page", fg: t("focus-ring"), bg: t("bg-page"), category: "border", kind: "icon" },

  ];
}

function run(T) {
  const rows = build(T).map((p) => {
    const need = p.kind === "decor" ? 0 : p.kind === "icon" ? 3 : 4.5;
    const r = ratio(p.fg, p.bg);
    return { ...p, ratio: r, need, pass: r >= need };
  });
  return { rows };
}

const light = run(LIGHT);
const dark = run(DARK);
const media = run({ ...LIGHT, ...MEDIA });

const byCategory = (rows) => {
  const groups = new Map();
  for (const r of rows) groups.set(r.category, [...(groups.get(r.category) ?? []), r]);
  return [...groups.entries()].map(([category, list]) => {
    const sorted = [...list].sort((a, b) => a.ratio / a.need - b.ratio / b.need);
    return {
      category,
      lowest: sorted[0],
      failures: list.filter((r) => !r.pass).map((r) => `${r.label}: ${r.ratio}:1 (need ${r.need})`),
    };
  });
};

function print(name, rows) {
  console.log(`\n===== ${name} =====`);
  for (const g of byCategory(rows)) {
    const l = g.lowest;
    console.log(`${g.category.padEnd(13)} lowest ${String(l.ratio).padStart(6)}:1  (${l.label})  need ${l.need}`);
    for (const f of g.failures) console.log(`   FAIL ${f}`);
  }
  const fails = rows.filter((r) => !r.pass);
  console.log(`total pairs ${rows.length}, failures ${fails.length}`);
  return fails;
}

const lf = print("LIGHT", light.rows);
const df = print("DARK", dark.rows);
const mf = print("OS-FOLLOWING (prefers-color-scheme: dark)", media.rows);

console.log("\n===== adjustments to consider =====");
for (const [mode, fails] of [["LIGHT", lf], ["DARK", df], ["MEDIA", mf]] ) {
  for (const f of fails) console.log(`${mode}  ${f.label} = ${f.ratio}:1 (need ${f.need})`);
}

process.exitCode = lf.length + df.length + mf.length === 0 ? 0 : 1;
