import { useState } from "react";
import { REPORT_LABELS, REPORT_STATUSES } from "../../../../constants/domain";
import { Icon } from "../../components/icons";
import { StatusMarkerPreview } from "../reports/statusStyle";

/**
 * Bottom-left, collapsible, and closed on phones by default so it never covers the map.
 * Each entry shows the same 28 px disc the map draws, plus the status label.
 */
export function MapLegend() {
  const [open, setOpen] = useState(false);

  return (
    <div className="pointer-events-auto rounded-control border border-rule bg-surface/95 shadow-card backdrop-blur">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-semibold text-ink"
      >
        <Icon name="info" size={13} className="text-ink-muted" />
        Legenda
        <Icon name="chevronDown" size={13} className={`ml-auto text-ink-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul aria-label="Legenda status" className="grid gap-1 border-t border-rule px-3 py-2 text-[11px] text-ink-muted sm:grid-cols-2">
          {REPORT_STATUSES.map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <StatusMarkerPreview status={status} size={28} iconSize={18} />
              {REPORT_LABELS[status]}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="grid h-4 min-w-4 place-items-center rounded-full border border-border-strong bg-marka px-0.5 text-[8px] font-bold text-on-accent">2</span>
            Titik bertumpuk
          </li>
        </ul>
      )}
    </div>
  );
}
