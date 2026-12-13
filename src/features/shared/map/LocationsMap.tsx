import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { ROUTES } from "../../../constants/routes";
import type { ParkingLocation } from "../../../types/api";
import { Icon } from "../../admin/components/icons";
import { MapLegend } from "./MapLegend";
import { parkingLocationIcon } from "./locationMarkers";

const SURABAYA_BOUNDS: LatLngBoundsExpression = [
  [-7.35, 112.60],
  [-7.18, 112.85],
];

interface LocationsMapProps {
  locations: readonly ParkingLocation[];
  /** Published report count per parking location id. */
  counts: ReadonlyMap<string, number>;
  selectedId: string | null;
  /** True when the selection came from a card (click or Enter) and should move focus into the popup. */
  focusPopup?: boolean;
  /** Bumped on every selection so re-selecting the same card still re-runs the fly-to and focus. */
  selectionNonce?: number;
  onSelect: (id: string, options?: { focusPopup?: boolean }) => void;
  heightClass?: string;
}

/**
 * Keeps Leaflet's internal size correct. Without this a map mounted inside a freshly
 * laid-out split view can read a 0 px container and render nothing but grey.
 */
function MapLifecycle({
  selectedId,
  locations,
  focusPopup,
  selectionNonce,
  refs,
}: {
  selectedId: string | null;
  locations: readonly ParkingLocation[];
  focusPopup: boolean;
  selectionNonce: number;
  refs: React.MutableRefObject<Record<string, LeafletMarker | null>>;
}) {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => map.invalidateSize();
    const frame = window.requestAnimationFrame(invalidate);
    // The split view changes shape at the lg breakpoint, so a resize needs a re-measure.
    window.addEventListener("resize", invalidate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", invalidate);
    };
  }, [map]);

  useEffect(() => {
    if (!selectedId) return;
    const location = locations.find((item) => item.id === selectedId);
    if (!location) return;
    map.invalidateSize();
    map.flyTo([location.latitude, location.longitude], Math.max(map.getZoom(), 15), { duration: 0.6 });
    const marker = refs.current[selectedId];
    marker?.openPopup();
    if (!focusPopup) return;
    // Leaflet mounts popup markup after the fly animation starts; focus it once it is there.
    const timer = window.setTimeout(() => {
      marker?.getPopup()?.getElement()?.querySelector<HTMLElement>("a")?.focus();
    }, 550);
    return () => window.clearTimeout(timer);
  }, [selectedId, focusPopup, selectionNonce, locations, map, refs]);

  return null;
}

/** Parking popup: name, code, Aktif chip, report count, link. No coordinates. */
function ParkingPopup({ location, count }: { location: ParkingLocation; count: number }) {
  return (
    <div className="min-w-[12rem] space-y-1 text-sm text-ink">
      <p className="font-semibold text-ink">{location.name}</p>
      <p className="font-mono text-xs text-ink-muted">{location.code}</p>
      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-mangrove">
        <Icon name="check" size={13} strokeWidth={2} aria-hidden="true" />
        <span>Aktif</span>
      </p>
      {count > 0 && <p className="text-xs text-ink-muted">{count} laporan tayang</p>}
      <Link
        to={`${ROUTES.publicReports}?locationId=${encodeURIComponent(location.id)}`}
        className="inline-block text-xs font-medium text-primary underline underline-offset-2 hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
      >
        Lihat laporan
      </Link>
    </div>
  );
}

/**
 * Lokasi Parkir map: parking P markers only, never report markers. The fixed height
 * comes from the wrapper, so the container always has a measured box.
 */
export function LocationsMap({
  locations,
  counts,
  selectedId,
  focusPopup = false,
  selectionNonce = 0,
  onSelect,
  heightClass = "h-[clamp(420px,60vh,640px)] w-full",
}: LocationsMapProps) {
  const refs = useRef<Record<string, LeafletMarker | null>>({});

  const bounds = useMemo<LatLngBoundsExpression | undefined>(() => {
    if (locations.length === 0) return undefined;
    return locations.map((l) => [l.latitude, l.longitude] as [number, number]) as LatLngBoundsExpression;
  }, [locations]);

  return (
    <div className={`public-map relative w-full overflow-hidden rounded-card border border-rule bg-surface ${heightClass}`}>
      <MapContainer
        bounds={bounds ?? SURABAYA_BOUNDS}
        boundsOptions={{ padding: [32, 32] }}
        className="z-0 h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapLifecycle
          selectedId={selectedId}
          locations={locations}
          focusPopup={focusPopup}
          selectionNonce={selectionNonce}
          refs={refs}
        />

        {locations.map((location) => (
          <Marker
            key={location.id}
            position={[location.latitude, location.longitude]}
            icon={parkingLocationIcon({
              count: counts.get(location.id) ?? 0,
              selected: location.id === selectedId,
            })}
            ref={(instance) => {
              refs.current[location.id] = instance;
            }}
            eventHandlers={{ click: () => onSelect(location.id, { focusPopup: false }) }}
          >
            <Popup>
              <ParkingPopup location={location} count={counts.get(location.id) ?? 0} />
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <MapLegend entries={["location", "stack"]} />
    </div>
  );
}
