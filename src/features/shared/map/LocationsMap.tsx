import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, Marker as LeafletMarker } from "leaflet";
import { ROUTES } from "../../../constants/routes";
import type { ParkingLocation } from "../../../types/api";
import { Icon } from "../../admin/components/icons";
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
  /** `focusPopup` is true when the selection came from the keyboard or a card click. */
  onSelect: (id: string, options?: { focusPopup?: boolean }) => void;
  heightClass?: string;
}

function SelectionSync({
  locations,
  selectedId,
  focusPopup,
  selectionNonce,
  refs,
}: {
  locations: readonly ParkingLocation[];
  selectedId: string | null;
  focusPopup: boolean;
  selectionNonce: number;
  refs: React.MutableRefObject<Record<string, LeafletMarker | null>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selectedId) return;
    const location = locations.find((item) => item.id === selectedId);
    if (!location) return;
    map.flyTo([location.latitude, location.longitude], Math.max(map.getZoom(), 15), { duration: 0.6 });
    const marker = refs.current[selectedId];
    marker?.openPopup();
    if (!focusPopup) return;
    // Leaflet mounts popup markup after the fly animation starts; focus it once it is there.
    const timer = window.setTimeout(() => {
      const el = marker?.getPopup()?.getElement()?.querySelector<HTMLElement>("a");
      el?.focus();
    }, 550);
    return () => window.clearTimeout(timer);
  }, [selectedId, focusPopup, selectionNonce, locations, map, refs]);

  return null;
}

/** 30 px rambu parkir square + marka count badge, matching the Leaflet marker exactly. */
function LegendMarkerPreview({ count }: { count: number }) {
  return (
    <span aria-hidden="true" className="relative flex h-6 w-6 items-center justify-center">
      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[3px] bg-road-blue text-[11px] font-bold leading-none text-white">
        P
      </span>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-3 min-w-3 items-center justify-center rounded-full bg-marka px-0.5 text-[8px] font-bold leading-none text-asphalt">
          {count}
        </span>
      )}
    </span>
  );
}

export function LocationsMap({
  locations,
  counts,
  selectedId,
  focusPopup = false,
  selectionNonce = 0,
  onSelect,
  heightClass = "h-[45vh] min-h-[320px] lg:h-full lg:min-h-[520px]",
}: LocationsMapProps) {
  const refs = useRef<Record<string, LeafletMarker | null>>({});
  const [legendOpen, setLegendOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );

  const bounds = useMemo<LatLngBoundsExpression | undefined>(() => {
    if (locations.length === 0) return undefined;
    const points = locations.map((l) => [l.latitude, l.longitude] as [number, number]);
    return points as LatLngBoundsExpression;
  }, [locations]);

  return (
    <div
      className={`public-map relative w-full overflow-hidden rounded-card border border-rule bg-surface ${heightClass}`}
    >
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
        <SelectionSync
          locations={locations}
          selectedId={selectedId}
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
              <div className="space-y-1 text-xs text-ink">
                <p className="text-sm font-semibold text-ink">{location.name}</p>
                <p className="font-mono text-[11px] text-ink-muted">{location.code}</p>
                <p className="inline-flex items-center gap-1.5 font-medium text-mangrove">
                  <Icon name="check" size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span>Aktif</span>
                </p>
                {(counts.get(location.id) ?? 0) > 0 && (
                  <p className="text-ink-muted">{counts.get(location.id)} laporan tayang</p>
                )}
                <Link
                  to={`${ROUTES.publicReports}?locationId=${encodeURIComponent(location.id)}`}
                  className="inline-block font-medium text-asphalt underline underline-offset-2 hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
                >
                  Lihat laporan
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="absolute bottom-3 left-3 z-[400] max-w-[calc(100%-1.5rem)] rounded-card border border-rule bg-surface/95 shadow-card">
        <button
          type="button"
          aria-expanded={legendOpen}
          onClick={() => setLegendOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
        >
          <span>Legenda</span>
          <Icon
            name="chevronDown"
            size={14}
            className={`transition-transform ${legendOpen ? "rotate-180" : ""}`}
          />
        </button>
        {legendOpen && (
          <ul className="space-y-1.5 border-t border-rule px-3 py-2 text-xs text-ink">
            <li className="flex items-center gap-2">
              <LegendMarkerPreview count={0} />
              <span>Lokasi parkir terdaftar (data simulasi)</span>
            </li>
            <li className="flex items-center gap-2">
              <LegendMarkerPreview count={3} />
              <span>Jumlah laporan tayang</span>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
