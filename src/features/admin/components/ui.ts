/**
 * Admin style tokens (jaga-parkir-admin-uiux-spec.md 5.1). Classes are written in full so
 * Tailwind can see them; token names come from the `@theme` block in src/index.css.
 */
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-laut-600";

const base = `inline-flex items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold transition-colors motion-reduce:transition-none disabled:cursor-not-allowed ${focusRing}`;

export const buttonClass = {
  /** One primary action per view. */
  primary: `${base} h-9 bg-laut-600 text-white hover:bg-laut-700 active:shadow-[inset_0_1px_0_rgba(0,0,0,0.12)] disabled:bg-kapur-100 disabled:text-kapur-500 sm:h-10`,
  secondary: `${base} h-9 border border-kapur-300 bg-kapur-0 text-kapur-700 hover:bg-kapur-100 disabled:text-kapur-500 sm:h-10`,
  /** Low-priority text action. */
  ghost: `${base} h-9 text-laut-600 hover:bg-laut-50 sm:h-10`,
  /** Compact button for a table row. */
  row: `inline-flex items-center justify-center rounded-control border border-kapur-300 bg-kapur-0 px-2.5 py-1 text-xs font-semibold text-kapur-700 transition-colors hover:bg-kapur-100 disabled:cursor-not-allowed disabled:text-kapur-500 motion-reduce:transition-none ${focusRing}`,
  /**
   * Kept under its old name so existing call sites compile. The product has no destructive
   * action (a rejected report is kept), so this is a stone outlined button, not red.
   */
  danger: `${base} h-9 border border-kapur-300 bg-kapur-0 text-kapur-900 hover:bg-kapur-100 disabled:text-kapur-500 sm:h-10`,
} as const;

export const linkClass = `font-medium text-laut-600 underline underline-offset-2 transition-colors hover:text-laut-700 motion-reduce:transition-none ${focusRing}`;

/** Card surface used by panels, tables, and dialogs. */
export const surfaceClass = "rounded-card border border-kapur-200 bg-kapur-0";

/** Quiet helper text. */
export const hintClass = "text-sm text-kapur-500";

export { focusRing };
