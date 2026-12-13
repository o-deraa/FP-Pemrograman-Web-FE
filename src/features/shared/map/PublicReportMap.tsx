import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, Map as LeafletMap } from "leaflet";
import {
  PUBLIC_STATUS_LIST,
  toPublicStatus,
  type PublicReportStatus,
} from "../../../constants/publicStatus";
import { publicStackIcon, publicStatusIcon } from "./publicMarkers";
import { ReportPopupBody } from "./ReportPopup";
import { MapLegend, type LegendEntry } from "./MapLegend";
import type { ReportStatus } from "../../../constants/domain";
import type { ParkingLocation } from "../../../types/api";

export interface PublicMapMarkerItem {
  id: string;
  publicCode: string;
  title: string;
  status: ReportStatus;
  categoryId: string;
  occurredAt: string;
  /** Lokasi kanonis laporan; dipakai Beranda untuk menghitung laporan per lokasi. */
  parkingLocationId?: string | null;
  parkingLocationName?: string | null;
  location: { latitude: number; longitude: number };
}

const SURABAYA_BOUNDS: LatLngBoundsExpression = [
  [-7.35, 112.60],
  [-7.18, 112.85],
];

/** Expanded stack members sit on a small ring around the stack point. */
const SPREAD_RADIUS_PX = 26;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * Keeps Leaflet's internal size in sync after mount and on resize, and collapses an
 * expanded stack when the map background is clicked. Marker clicks stop propagation,
 * so only empty map area reaches this handler.
 */
function MapBehaviour({ onCollapse }: { onCollapse: () => void }) {
  const map = useMap();
  useEffect(() => {
    const invalidate = () => map.invalidateSize();
    // One frame after mount the container has its final size, so the first read is real.
    const frame = window.requestAnimationFrame(invalidate);
    window.addEventListener("resize", invalidate);
    map.on("click", onCollapse);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", invalidate);
      map.off("click", onCollapse);
    };
  }, [map, onCollapse]);
  return null;
}

interface PublicReportMapProps {
  markers: readonly PublicMapMarkerItem[];
  /** Retained for callers that also load locations; report maps never draw P markers. */
  locations?: readonly ParkingLocation[];
  /** Retained so existing callers keep working; fallback P markers are gone by design. */
  showEmptyLocations?: boolean;
  heightClass?: string;
}

/**
 * Public report map. Only report markers are drawn here: parking P markers belong to
 * the Lokasi Parkir map, so the two never sit on top of each other. Markers carry no
 * text; identity comes from the icon, and the popup carries the code and WIB date.
 */
export function PublicReportMap({
  markers,
  heightClass = "h-[clamp(420px,60vh,640px)] w-full",
}: PublicReportMapProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [expanded, setExpanded] = useState<string | null>(null);

  // Filter defensively so private/rejected statuses never render on the map.
  const validMarkers = useMemo(() => {
    const out: Array<PublicMapMarkerItem & { publicStatus: PublicReportStatus }> = [];
    for (const m of markers) {
      const publicStatus = toPublicStatus(m.status);
      if (publicStatus) out.push({ ...m, publicStatus });
    }
    return out;
  }, [markers]);

  const groups = useMemo(() => {
    const map = new Map<string, Array<PublicMapMarkerItem & { publicStatus: PublicReportStatus }>>();
    for (const m of validMarkers) {
      const key = `${m.location.latitude.toFixed(6)},${m.location.longitude.toFixed(6)}`;
      const bucket = map.get(key);
      if (bucket) bucket.push(m);
      else map.set(key, [m]);
    }
    return Array.from(map.entries());
  }, [validMarkers]);

  // Only the entries that exist on this map, in a stable order.
  const legendEntries = useMemo<LegendEntry[]>(() => {
    const present = new Set(validMarkers.map((m) => m.publicStatus));
    const entries: LegendEntry[] = PUBLIC_STATUS_LIST.filter((meta) => present.has(meta.key)).map(
      (meta) => meta.key,
    );
    if (groups.some(([, items]) => items.length > 1)) entries.push("stack");
    return entries;
  }, [validMarkers, groups]);

  // Escape collapses an expanded stack.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <div className={`public-map relative w-full overflow-hidden rounded-card border border-rule bg-surface ${heightClass}`}>
      <MapContainer
        bounds={SURABAYA_BOUNDS}
        className="z-0 h-full w-full"
        zoomAnimation={!reducedMotion}
        fadeAnimation={!reducedMotion}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBehaviour onCollapse={() => setExpanded(null)} />

        {groups.map(([key, items]) => {
          const first = items[0];

          if (items.length === 1) {
            return (
              <Marker
                key={first.id}
                position={[first.location.latitude, first.location.longitude]}
                icon={publicStatusIcon(first.publicStatus)}
              >
                <Popup>
                  <ReportPopupBody items={[first]} locationId={first.parkingLocationId} />
                </Popup>
              </Marker>
            );
          }

          if (expanded !== key) {
            return (
              <Marker
                key={key}
                position={[first.location.latitude, first.location.longitude]}
                icon={publicStackIcon(items.length)}
                eventHandlers={{
                  click: (event) => {
                    event.originalEvent.stopPropagation();
                    setExpanded(key);
                  },
                }}
              />
            );
          }

          // Expanded: one marker per report, spread on a ring around the stack point.
          return items.map((item, index) => {
            const angle = (2 * Math.PI * index) / items.length;
            const dx = Math.cos(angle) * SPREAD_RADIUS_PX;
            const dy = Math.sin(angle) * SPREAD_RADIUS_PX;
            return (
              <Marker
                key={item.id}
                position={[item.location.latitude, item.location.longitude]}
                icon={publicStatusIcon(item.publicStatus, dx, dy)}
                eventHandlers={{
                  click: (event) => event.originalEvent.stopPropagation(),
                }}
              >
                <Popup>
                  <ReportPopupBody items={items} locationId={item.parkingLocationId} />
                </Popup>
              </Marker>
            );
          });
        })}
      </MapContainer>

      <MapLegend entries={legendEntries} />
    </div>
  );
}
