import { formatDateTime } from "../admin/utils/format";

/**
 * Header line for a public report detail.
 *
 * The backend omits `location` until publication is approved, so its presence is the only
 * signal that the point may be shown publicly. This used to be a hard-coded "location
 * unavailable" string, which contradicted the map drawn directly below it.
 *
 * Kept out of the page module so it can be tested without pulling in Leaflet.
 */
export function publicLocationLine(
  report: { location?: { latitude: number; longitude: number }; parkingLocationName?: string | null },
  occurredAt: string,
): string {
  const when = `Waktu kejadian: ${formatDateTime(occurredAt)}`;
  if (!report.location) return `Lokasi tidak tersedia untuk publik · ${when}`;
  return `${report.parkingLocationName ?? "Titik kejadian terverifikasi"} · ${when}`;
}
