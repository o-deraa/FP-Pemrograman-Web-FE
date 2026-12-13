/**
 * Admin style tokens. Every colour comes from the "Marka Jalan" variables in
 * src/index.css; components import these class lists instead of raw palette values.
 */
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-asphalt";

/** Same ring, drawn in road-paint yellow for the asphalt surfaces. */
const focusRingOnDark =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-marka";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const buttonClass = {
  /** One primary action per view: road-paint yellow, asphalt text. */
  primary: `${base} border border-marka bg-marka px-4 py-2 text-asphalt hover:brightness-[0.94] ${focusRing}`,
  secondary: `${base} border border-concrete bg-surface px-3.5 py-2 text-ink hover:bg-road-white ${focusRing}`,
  /** Low-priority text action. */
  ghost: `${base} px-3 py-2 text-ink-muted hover:bg-road-white hover:text-ink ${focusRing}`,
  /** Compact button for a table row. */
  row: `${base} border border-rule bg-surface px-3 py-1.5 text-xs text-ink hover:border-concrete hover:bg-road-white ${focusRing}`,
  /**
   * Deactivate / end. Kept as a key so callers do not change, but styled neutral:
   * red is reserved for invalid data, never for a button.
   */
  danger: `${base} border border-rule bg-surface px-3 py-1.5 text-xs text-ink hover:border-concrete hover:bg-road-white ${focusRing}`,
} as const;

/** Body links on light surfaces: ink text, road-paint underline. */
export const linkClass = `font-medium text-ink underline decoration-marka decoration-2 underline-offset-4 hover:decoration-asphalt ${focusRing}`;

/** Links on the asphalt header and sidebar. */
export const linkOnDarkClass = `font-medium text-marka underline decoration-marka/60 decoration-2 underline-offset-4 hover:decoration-marka ${focusRingOnDark}`;

/** Card surface used by panels, tables, and dialogs. */
export const surfaceClass = "rounded-card border border-rule bg-surface shadow-card";

/** Card header row inside a surface. */
export const cardHeaderClass = "flex items-center justify-between gap-4 border-b border-rule px-5 py-3.5";

/** Card body. */
export const cardBodyClass = "p-5";

/** Quiet helper text; keep it to one line and under ten words. */
export const hintClass = "text-xs text-ink-muted";

/** Table head cell. */
export const thClass =
  "border-b border-rule bg-road-white/60 px-4 py-2.5 text-left text-xs font-semibold tracking-wide text-ink-muted uppercase";

/** Table body cell. */
export const tdClass = "px-4 py-3 align-middle text-sm text-ink";

/** Monospace code or identifier. */
export const codeClass =
  "rounded-control border border-rule bg-road-white px-1.5 py-0.5 font-mono text-xs text-ink-muted";

/** Section label above a group of controls or fields. */
export const labelClass = "text-xs font-semibold tracking-wide text-ink-muted uppercase";

/** Muted value used in place of an empty cell. */
export const EMPTY_VALUE = "—";

export { focusRing, focusRingOnDark };
