import { useState } from "react";
import { PUBLIC_STATUS_META, type PublicReportStatus } from "../../../constants/publicStatus";
import { Icon } from "../../admin/components/icons";

/** Everything a public map legend can contain. Entries are identical on every page. */
export type LegendEntry = "location" | PublicReportStatus | "stack";

const SQUARE = "rounded-[4px] bg-status-assigned-icon text-on-status-icon";
const STATUS_FILL: Record<PublicReportStatus, string> = {
  TERVERIFIKASI: "bg-status-verified-icon",
  DITANGANI: "bg-status-progress-icon",
  SELESAI: "bg-status-done-icon",
};
const STATUS_INK: Record<PublicReportStatus, string> = {
  TERVERIFIKASI: "text-on-verified-icon",
  DITANGANI: "text-on-status-icon",
  SELESAI: "text-on-status-icon",
};

/** 28 px square with a white P: the parking sign, same as the Leaflet location marker. */
function LocationSwatch({ size = 28 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-bold leading-none ${SQUARE}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.54) }}
    >
      P
    </span>
  );
}

/** 28 px circle filled with the status colour and a white status icon: same as the marker. */
function StatusSwatch({ status, size = 28 }: { status: PublicReportStatus; size?: number }) {
  const meta = PUBLIC_STATUS_META[status];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-surface ${STATUS_FILL[status]} ${STATUS_INK[status]}`}
      style={{ width: size, height: size }}
    >
      <Icon name={meta.icon} size={Math.round(size * 0.57)} strokeWidth={2}  />
    </span>
  );
}

/** Marka count badge, matching the stacked leaflet marker. */
function StackSwatch({ count = 3, size = 30 }: { count?: number; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-marka font-bold leading-none text-on-accent"
      style={{ width: size, height: size, fontSize: 12 }}
    >
      {count}
    </span>
  );
}

function labelFor(entry: LegendEntry): string {
  if (entry === "location") return "Lokasi parkir terdaftar";
  if (entry === "stack") return "Beberapa laporan di satu titik";
  return PUBLIC_STATUS_META[entry].label;
}

function Swatch({ entry }: { entry: LegendEntry }) {
  if (entry === "location") return <LocationSwatch />;
  if (entry === "stack") return <StackSwatch />;
  return <StatusSwatch status={entry} />;
}

interface MapLegendProps {
  /** Only pass the entries that actually exist on this map. Order is preserved. */
  entries: readonly LegendEntry[];
  defaultOpen?: boolean;
}

/**
 * The one legend for every public map. Collapsed by default below 768 px, where the map
 * is small. Text is 14 px `--ink` and every swatch carries an icon or a letter, so no
 * entry relies on colour alone.
 */
export function MapLegend({ entries, defaultOpen }: MapLegendProps) {
  const [open, setOpen] = useState(
    () => defaultOpen ?? (typeof window === "undefined" ? true : window.innerWidth >= 768),
  );

  if (entries.length === 0) return null;

  return (
    <div className="absolute bottom-3 left-3 z-[400] max-w-[calc(100%-1.5rem)] rounded-card border border-rule bg-surface/95 shadow-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
      >
        <span>Legenda</span>
        <Icon name="chevronDown" size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="space-y-1.5 border-t border-rule px-3 py-2 text-sm text-ink">
          {entries.map((entry) => (
            <li key={entry} className="flex items-center gap-2">
              <Swatch entry={entry} />
              <span>{labelFor(entry)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
