import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Icon } from "./icons";

/**
 * One simulation notice system for the whole product: a pill in the header whose
 * popover holds the full explanation, plus a single footer line. Nothing else.
 */
export const SIMULATION_SHORT_TEXT = "Mode simulasi akademik. Data bukan hasil penegakan parkir resmi.";

export const SIMULATION_DETAIL = [
  "Data di aplikasi ini bersifat simulasi akademik dan tidak merepresentasikan penegakan parkir resmi.",
  "Status laporan menunjukkan tahap penanganan, bukan putusan hukum.",
  "Data yang tidak ditemukan tidak berarti seseorang melakukan pelanggaran.",
];

interface SimulationPillProps {
  /** Header and other asphalt surfaces use the light variant. */
  onDark?: boolean;
}

export function SimulationPill({ onDark = false }: SimulationPillProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && detailsRef.current?.open) {
        detailsRef.current.open = false;
      }
    }
    function onClickOutside(event: MouseEvent) {
      if (detailsRef.current?.open && !detailsRef.current.contains(event.target as Node)) {
        detailsRef.current.open = false;
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const summary = onDark
    ? "flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-road-white/30 px-2.5 py-1 text-xs font-medium text-road-white/90 hover:border-road-white/60 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka [&::-webkit-details-marker]:hidden"
    : "flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-rule bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted hover:border-concrete focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt [&::-webkit-details-marker]:hidden";

  return (
    <details ref={detailsRef} className="group sm:relative">
      <summary className={summary}>
        <Icon name="info" size={13} className="shrink-0" />
        Mode simulasi
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          <Icon name="chevronDown" size={12} className="shrink-0" />
        </span>
      </summary>
      <div
        role="note"
        className="absolute left-4 right-4 sm:left-auto sm:right-0 z-[1000] mt-2 sm:w-80 rounded-card border border-rule bg-surface p-3 text-xs leading-relaxed text-ink shadow-card"
      >
        <p className="font-semibold text-ink">{SIMULATION_DETAIL[0]}</p>
        <ul className="mt-2 space-y-1.5 text-ink-muted">
          {SIMULATION_DETAIL.slice(1).map((line) => <li key={line}>{line}</li>)}
        </ul>
      </div>
    </details>
  );
}

/** One line at the bottom of every page, admin and public. */
export function SimulationFooter({ rightAction }: { rightAction?: ReactNode }) {
  return (
    <footer className="border-t border-rule bg-surface px-4 py-2.5 text-xs text-ink-muted">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <p role="note" className="leading-tight">
          {SIMULATION_SHORT_TEXT}
        </p>
        {rightAction}
      </div>
    </footer>
  );
}

/**
 * Development-only marker. `import.meta.env.DEV` is replaced at build time, so the
 * badge never reaches a production bundle.
 */
export const MOCK_BADGE_VISIBLE = import.meta.env.DEV;

export function MockBadge() {
  if (!MOCK_BADGE_VISIBLE) return null;
  return (
    <span
      title="Data mock lokal, bukan data server"
      className="inline-flex items-center rounded-control border border-marka bg-marka-tint px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-ink uppercase"
    >
      MOCK
    </span>
  );
}
