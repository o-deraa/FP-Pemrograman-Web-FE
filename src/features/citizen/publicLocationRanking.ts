import type { PublicMapMarkerItem } from "../shared/map/PublicReportMap";

export type LocationRank = { id: string; name: string; count: number };

/**
 * Ranks parking locations by how many published reports point at them.
 *
 * The count comes from each marker's canonical `parkingLocationId`, because the public API
 * publishes coordinates for the parking location rather than the reporter's own fix. Markers
 * without a canonical location are ignored: they cannot be attributed to an official point.
 */
export function rankLocations(
  markers: readonly PublicMapMarkerItem[],
  limit = 5,
): LocationRank[] {
  const counts = new Map<string, LocationRank>();
  for (const marker of markers) {
    if (!marker.parkingLocationId) continue;
    const current = counts.get(marker.parkingLocationId);
    if (current) current.count += 1;
    else {
      counts.set(marker.parkingLocationId, {
        id: marker.parkingLocationId,
        name: marker.parkingLocationName ?? "",
        count: 1,
      });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}
