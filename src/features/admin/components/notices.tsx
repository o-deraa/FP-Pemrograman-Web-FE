import { Icon } from "./icons";

/**
 * One simulation notice system for the whole product: a pill in the header whose
 * popover holds the full explanation, plus a single footer line. Nothing else.
 */
export const SIMULATION_SHORT_TEXT = "Mode simulasi akademik. Data bukan hasil penegakan parkir resmi.";

export const SIMULATION_DETAIL = [
  "Data pada aplikasi ini adalah simulasi akademik, bukan data penegakan parkir Pemerintah Kota Surabaya.",
  "Status laporan menunjukkan tahap penanganan, bukan putusan hukum.",
  "Data yang tidak ditemukan tidak berarti seseorang melakukan pelanggaran.",
];

interface SimulationPillProps {
  /** Header and other asphalt surfaces use the light variant. */
  onDark?: boolean;
}

export function SimulationPill({ onDark = false }: SimulationPillProps) {
  const summary = onDark
    ? "flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-road-white/30 px-2.5 py-1 text-xs font-medium text-road-white/85 hover:border-road-white/60 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka [&::-webkit-details-marker]:hidden"
    : "flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-rule bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted hover:border-concrete focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt [&::-webkit-details-marker]:hidden";

  return (
    <details className="group relative">
      <summary className={summary}>
        <Icon name="info" size={13} className="shrink-0" />
        Mode simulasi
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          <Icon name="chevronDown" size={12} className="shrink-0" />
        </span>
      </summary>
      <div
        role="note"
        className="absolute right-0 z-50 mt-2 w-80 rounded-card border border-rule bg-surface p-3 text-xs leading-relaxed text-ink shadow-card"
      >
        <p className="font-semibold text-ink">{SIMULATION_SHORT_TEXT}</p>
        <ul className="mt-2 space-y-1.5 text-ink-muted">
          {SIMULATION_DETAIL.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </div>
    </details>
  );
}

/** One line at the bottom of every page, admin and public. */
export function SimulationFooter() {
  return (
    <p
      role="note"
      className="border-t border-rule bg-surface px-4 py-1.5 text-center text-[11px] leading-tight text-ink-muted"
    >
      {SIMULATION_SHORT_TEXT}
    </p>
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
