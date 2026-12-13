import type { Ref } from "react";
import { Link } from "react-router-dom";
import type { AdminReportMarker } from "../../api/types";
import { linkClass } from "../../components/ui";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime } from "../../utils/format";
import { ReportStatusBadge } from "../reports/reportText";
import { categoryText, locationText, teamText, visibilityText, type MarkerNames } from "./markerText";

/** The same points as the map, as text: for keyboards, screen readers, and stacked points. */
export function MarkerList({ markers, names, headingRef }: {
  markers: readonly AdminReportMarker[];
  names: MarkerNames;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <section aria-labelledby="map-list-title" className="rounded-card border border-rule bg-surface shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-6 py-4">
        <h2 id="map-list-title" ref={headingRef} tabIndex={-1} className="text-base font-semibold text-ink">
          Daftar titik
        </h2>
        <span className="text-xs text-ink-muted">{markers.length} laporan</span>
      </div>
      <ul className="divide-y divide-rule">
        {markers.map((marker) => (
          <li key={marker.id} className="flex flex-wrap items-start justify-between gap-3 px-6 py-4">
            <div className="min-w-0 space-y-1">
              <Link className={`${linkClass} font-mono text-xs`} to={ADMIN_PATHS.reportDetail(marker.id)}>
                {marker.publicCode}
              </Link>
              <p className="text-sm font-medium wrap-anywhere text-ink">{marker.title}</p>
              <p className="text-xs wrap-anywhere text-ink-muted">
                {categoryText(marker, names)} · {locationText(marker, names)}
              </p>
              <p className="text-xs wrap-anywhere text-ink-muted">
                Kejadian {formatDateTime(marker.occurredAt)} · {teamText(marker, names)} · {visibilityText(marker)}
              </p>
            </div>
            <ReportStatusBadge status={marker.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
