/**
 * Theme preference: the single source of truth.
 *
 * Nothing keeps a private copy. The stored value lives in localStorage under `jp-theme`, the
 * applied value lives on <html data-theme>. Components read through `getTheme()` and re-render
 * from `subscribe()`, so a change anywhere is visible everywhere without a reload.
 *
 * This is a display preference, not personal data: it is the only key written here.
 */
export type ThemeChoice = "system" | "light" | "dark";

const KEY = "jp-theme";
const EVENT = "jp-theme-change";

export function getTheme(): ThemeChoice {
  try {
    const stored = localStorage.getItem(KEY);
    return stored === "dark" || stored === "light" ? stored : "system";
  } catch {
    return "system";
  }
}

function systemPrefersDark(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Mirrors the choice onto the document and the browser chrome. */
export function applyTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === "system") delete root.dataset.theme;
  else root.dataset.theme = choice;

  const dark = choice === "dark" || (choice === "system" && systemPrefersDark());
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0E0F11" : "#F4F2EC");
}

export function setTheme(choice: ThemeChoice): void {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* Private mode: apply for this session only rather than failing the interaction. */
  }
  applyTheme(choice);
  window.dispatchEvent(new Event(EVENT));
}

export function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  // Following the system means an OS switch must also be visible without a reload.
  const media = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
  const onMedia = () => {
    if (getTheme() === "system") applyTheme("system");
    onChange();
  };
  media?.addEventListener("change", onMedia);
  return () => {
    window.removeEventListener(EVENT, onChange);
    media?.removeEventListener("change", onMedia);
  };
}
