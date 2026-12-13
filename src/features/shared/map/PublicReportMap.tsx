import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";
import {
  PUBLIC_STATUS_LIST,
  PublicMarkerPreview,
  PublicStatusChip,
  toPublicStatus,
  type PublicReportStatus,
} from "../../../constants/publicStatus";
import { publicLocationIcon, publicStackIcon, publicStatusIcon } from "./publicMarkers";
import type { ReportStatus } from "../../../constants/domain";
import { ROUTES } from "../../../constants/routes";
import type { ParkingLocation } from "../../../types/api";
import { Icon } from "../../admin/components/icons";
import { formatDateTime } from "../../admin/utils/format";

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

interface PublicReportMapProps {
  markers: readonly PublicMapMarkerItem[];
  locations?: readonly ParkingLocation[];
  showEmptyLocations?: boolean;
  heightClass?: string;
}

export function PublicReportMap({
  markers,
  locations = [],
  showEmptyLocations = false,
  heightClass = "h-[55vh] min-h-[360px] md:h-[60vh] md:min-h-[420px]",
}: PublicReportMapProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [legendOpen, setLegendOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );

  // Filter defensively so private/rejected statuses never render on the map.
  const validMarkers = useMemo(() => {
    const out: Array<PublicMapMarkerItem & { publicStatus: PublicReportStatus }> = [];
    for (const m of markers) {
      const publicStatus = toPublicStatus(m.status);
      if (publicStatus) out.push({ ...m, publicStatus });
    }
    return out;
  }, [markers]);

  const activeLocations = useMemo(
    () => locations.filter((l) => l.status === "RESMI_AKTIF"),
    [locations],
  );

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

  const showingFallbackLocations = showEmptyLocations && validMarkers.length === 0 && activeLocations.length > 0;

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

        {groups.map(([key, items]) => {
          const first = items[0];
          if (items.length === 1) {
            return (
              <Marker
                key={first.id}
                position={[first.location.latitude, first.location.longitude]}
                icon={publicStatusIcon(first.publicStatus, first.publicCode)}
              >
                <Popup>
                  <div className="space-y-1 text-xs text-ink">
                    <p className="font-mono text-[11px] text-ink-muted">{first.publicCode}</p>
                    <Link
                      to={ROUTES.reportDetail(first.id)}
                      className="block text-sm font-semibold text-asphalt underline underline-offset-2 hover:text-road-blue"
                    >
                      {first.title}
                    </Link>
                    <PublicStatusChip status={first.publicStatus} size={13} />
                    <p className="text-ink-muted">{formatDateTime(first.occurredAt)}</p>
                  </div>
                </Popup>
              </Marker>
            );
          }

          return (
            <Marker
              key={key}
              position={[first.location.latitude, first.location.longitude]}
              icon={publicStackIcon(items.length)}
            >
              <Popup>
                <div className="max-h-48 space-y-2 overflow-y-auto text-xs text-ink">
                  <p className="font-semibold text-ink">{items.length} laporan di titik ini</p>
                  <ul className="space-y-1.5 border-t border-rule pt-1.5">
                    {items.map((item) => (
                      <li key={item.id}>
                        <Link
                          to={ROUTES.reportDetail(item.id)}
                          className="font-medium text-asphalt underline underline-offset-2 hover:text-road-blue"
                        >
                          <span className="font-mono">{item.publicCode}</span> {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {showingFallbackLocations &&
          activeLocations.map((loc) => (
            <Marker
              key={loc.id}
              position={[loc.latitude, loc.longitude]}
              icon={publicLocationIcon(loc.code)}
            >
              <Popup>
                <div className="space-y-1 text-xs text-ink">
                  <p className="font-mono text-[11px] text-ink-muted">{loc.code}</p>
                  <p className="text-sm font-semibold text-ink">{loc.name}</p>
                  <p className="text-mangrove font-medium">Aktif</p>
                  <Link
                    to={`${ROUTES.attendants}?locationId=${encodeURIComponent(loc.id)}`}
                    className="inline-block text-asphalt underline underline-offset-2 hover:text-road-blue"
                  >
                    Lihat juru parkir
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
            {PUBLIC_STATUS_LIST.map((item) => (
              <li key={item.key} className="flex items-center gap-2">
                <PublicMarkerPreview status={item.key} size={24} />
                <span>{item.label}</span>
              </li>
            ))}
            {showingFallbackLocations && (
              <li className="flex items-center gap-2 border-t border-rule pt-1.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-asphalt bg-road-white"
                >
                  <Icon name="pin" size={14} style={{ color: "var(--asphalt)" }} />
                </span>
                <span>Lokasi parkir aktif</span>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
