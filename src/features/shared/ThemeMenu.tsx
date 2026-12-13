import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../admin/components/icons";
import { getTheme, setTheme, subscribe, type ThemeChoice } from "./theme";

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "Sistem" },
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
];

/**
 * Theme switcher.
 *
 * The current choice comes from the shared store, never from local state, so the menu and the
 * document cannot disagree. The check icon marks the active radio - colour alone would not
 * survive a greyscale or colour-blind check.
 *
 * Keyboard: Enter/Space opens, arrows walk the items and wrap, Escape closes and returns focus
 * to the trigger.
 */
export function ThemeMenu({ onDark = true }: { onDark?: boolean }) {
  const choice = useSyncExternalStore(subscribe, getTheme, () => "system" as ThemeChoice);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    // Opening moves focus into the menu, so the keyboard path continues from the radio list.
    const index = Math.max(0, OPTIONS.findIndex((o) => o.value === choice));
    itemRefs.current[index]?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onClick(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, choice]);

  function move(delta: number, index: number) {
    const next = (index + delta + OPTIONS.length) % OPTIONS.length;
    itemRefs.current[next]?.focus();
  }

  const chromeText = onDark ? "text-on-chrome" : "text-primary";

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Tema"
        title="Tema"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-control transition-colors hover:bg-chrome-hover focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${chromeText}`}
      >
        <Icon name="sun" size={18} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Tema"
          className="absolute right-0 z-[1000] mt-2 w-44 rounded-card border border-border bg-raised p-1.5 text-primary shadow-card"
        >
          {OPTIONS.map((option, index) => {
            const active = option.value === choice;
            return (
              <button
                key={option.value}
                ref={(el) => { itemRefs.current[index] = el; }}
                role="menuitemradio"
                type="button"
                aria-checked={active}
                onClick={() => {
                  setTheme(option.value);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") { event.preventDefault(); move(1, index); }
                  if (event.key === "ArrowUp") { event.preventDefault(); move(-1, index); }
                  if (event.key === "Home") { event.preventDefault(); itemRefs.current[0]?.focus(); }
                  if (event.key === "End") { event.preventDefault(); itemRefs.current[OPTIONS.length - 1]?.focus(); }
                }}
                className="flex w-full items-center justify-between gap-2 rounded-control px-2.5 py-2 text-left text-sm text-primary hover:bg-sunk focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                <span>{option.label}</span>
                {/* The mark, not the colour, says which one is active. */}
                <Icon
                  name="check"
                  size={15}
                  className={active ? "text-accent-ink" : "opacity-0"}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
