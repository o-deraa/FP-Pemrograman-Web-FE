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
    <section aria-labelledby="map-list-title" className="mt-6">
      <h2 id="map-list-title" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-kapur-900">
        Daftar titik
      </h2>
      <ul className="mt-2 divide-y divide-kapur-200 rounded-card border border-kapur-200 bg-kapur-0">
        {markers.map((marker) => (
          <li key={marker.id} className="space-y-1 p-3 text-sm text-kapur-700">
            <p className="flex flex-wrap items-center gap-2">
              <ReportStatusBadge status={marker.status} />
              <Link className={`${linkClass} min-w-0 wrap-anywhere`} to={ADMIN_PATHS.reportDetail(marker.id)}>
                {marker.publicCode} · {marker.title}
              </Link>
            </p>
            <p className="wrap-anywhere">
              {categoryText(marker, names)} · {locationText(marker, names)} · Kejadian {formatDateTime(marker.occurredAt)}
            </p>
            <p className="wrap-anywhere text-kapur-500">{teamText(marker, names)} · {visibilityText(marker)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
