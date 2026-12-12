import type { AdminReportMarker } from "../../api/types";

/**
 * Reports at one point. Leaflet draws markers of the same coordinate exactly on top of each
 * other, so only the last one can be clicked; a group of more than one is shown as a stack.
 */
export interface MarkerGroup {
  /** The coordinate, also the React key of the group. */
  key: string;
  point: { latitude: number; longitude: number };
  markers: AdminReportMarker[];
}

/** Decimals kept: two reports a few centimetres apart are still one point on screen. */
const DECIMALS = 7;

/** Screen distance from the real point to a spread marker, in pixels. */
export const SPREAD_RADIUS_PX = 22;

/** Extra room per marker once a ring of six starts to crowd. */
const SPREAD_RADIUS_STEP_PX = 6;

function pointKey(marker: AdminReportMarker): string {
  const { latitude, longitude } = marker.location;
  return `${latitude.toFixed(DECIMALS)},${longitude.toFixed(DECIMALS)}`;
}

/** Groups by coordinate, keeping the order the server sent. */
export function groupMarkers(markers: readonly AdminReportMarker[]): MarkerGroup[] {
  const groups = new Map<string, MarkerGroup>();
  for (const marker of markers) {
    const key = pointKey(marker);
    const group = groups.get(key);
    if (group) {
      group.markers.push(marker);
    } else {
      groups.set(key, {
        key,
        point: { latitude: marker.location.latitude, longitude: marker.location.longitude },
        markers: [marker],
      });
    }
  }
  return [...groups.values()];
}

/**
 * One screen offset per marker of a group, evenly on a circle from the top. Screen space, so
 * the spread looks the same at every zoom and the stored coordinates are never changed.
 */
export function spreadOffsets(count: number): { dx: number; dy: number }[] {
  if (count <= 1) return [{ dx: 0, dy: 0 }];
  const radius = SPREAD_RADIUS_PX + Math.max(0, count - 6) * SPREAD_RADIUS_STEP_PX;
  return Array.from({ length: count }, (_, index) => {
    const angle = (2 * Math.PI * index) / count - Math.PI / 2;
    return { dx: Math.round(Math.cos(angle) * radius), dy: Math.round(Math.sin(angle) * radius) };
  });
}
