import { Icon } from "./icons";
import { focusRing } from "./ui";

const SIMULATION_TEXT =
  "Data di aplikasi ini bersifat simulasi akademik dan tidak merepresentasikan penegakan parkir resmi.";

/**
 * Outlined neutral chip, not a warning banner (spec 3.1). Clicking it discloses the full
 * sentence; the same sentence also sits in the footer strip, so it is never hidden.
 */
export function SimulationPill() {
  return (
    <details className="group relative">
      <summary
        className={`inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-full border border-kapur-300 px-3 text-xs font-semibold text-kapur-700 transition-colors hover:bg-kapur-100 motion-reduce:transition-none ${focusRing} [&::-webkit-details-marker]:hidden`}
      >
        <Icon name="shield" size={14} />
        <span className="hidden sm:inline">Mode simulasi</span>
        <span className="sr-only sm:hidden">Mode simulasi</span>
      </summary>
      <div
        role="note"
        className="absolute right-0 z-30 mt-2 w-72 rounded-card border border-kapur-200 bg-kapur-0 p-3 text-xs text-kapur-700 shadow-e2"
      >
        {SIMULATION_TEXT}
      </div>
    </details>
  );
}

/** Always visible footer line. Not dismissible. */
export function SimulationStrip() {
  return (
    <p className="border-t border-kapur-200 px-4 py-2 text-xs text-kapur-500 md:px-6">
      Mode simulasi akademik. Data di aplikasi ini bukan hasil penegakan parkir resmi.
    </p>
  );
}

/** Shown when the console runs on local mock data instead of the live API. */
export function MockModeNotice() {
  return (
    <p role="note" className="border-b border-st-ditinjau-fg/30 bg-st-ditinjau-bg px-4 py-2 text-sm text-st-ditinjau-fg md:px-6">
      <strong className="font-semibold">Mode mock.</strong> Sesi dan data di halaman ini adalah contoh lokal, bukan respons API live.
    </p>
  );
}
