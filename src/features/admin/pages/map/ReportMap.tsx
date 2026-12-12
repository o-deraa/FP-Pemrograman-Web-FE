import "leaflet/dist/leaflet.css";
import { latLngBounds, type Marker as LeafletMarker, type PopupEvent } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { AdminReportMarker } from "../../api/types";
import { linkClass } from "../../components/ui";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime } from "../../utils/format";
import { ReportStatusBadge } from "../reports/reportText";
import { categoryText, teamText, visibilityText, type MarkerNames } from "./markerText";
import { STATUS_ICONS } from "./statusMarker";

/** Surabaya, the same start as the shared maps. */
const CENTER: [number, number] = [-7.2575, 112.7521];

/**
 * Shows all points once per filter or page (`fitKey`), not after a plain reload, so the
 * admin's own zoom is kept. No animation: it must not be running when the map is removed.
 */
function FitToMarkers({ markers, fitKey }: { markers: readonly AdminReportMarker[]; fitKey: string | null }) {
  const map = useMap();
  const fitted = useRef<string | null>(null);
  useEffect(() => {
    if (fitKey === null || fitted.current === fitKey || markers.length === 0) return;
    fitted.current = fitKey;
    const bounds = latLngBounds(markers.map((m) => [m.location.latitude, m.location.longitude]));
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16, animate: false });
  }, [map, fitKey, markers]);
  return null;
}

/**
 * Leaflet only listens for Escape while the map frame itself is focused, not a point or
 * the popup link, so the frame listens for keys bubbling up from them.
 */
function EscapeClosesPopup() {
  const map = useMap();
  useEffect(() => {
    const frame = map.getContainer();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") map.closePopup();
    };
    frame.addEventListener("keydown", onKeyDown);
    return () => frame.removeEventListener("keydown", onKeyDown);
  }, [map]);
  return null;
}

function PopupBody({ marker, names }: { marker: AdminReportMarker; names: MarkerNames }) {
  const link = useRef<HTMLAnchorElement>(null);
  // Keyboard users land on the link instead of tabbing past every other point.
  useEffect(() => {
    link.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="space-y-1 text-sm text-slate-800">
      <p className="font-semibold wrap-anywhere">{marker.publicCode} · {marker.title}</p>
      <p><ReportStatusBadge status={marker.status} /></p>
      <p className="!m-0 wrap-anywhere">{categoryText(marker, names)}</p>
      <p className="!m-0">Kejadian {formatDateTime(marker.occurredAt)}</p>
      <p className="!m-0 wrap-anywhere">{teamText(marker, names)}</p>
      <p className="!m-0">{visibilityText(marker)}</p>
      <p className="!mb-0">
        <Link ref={link} className={`${linkClass} !text-teal-800`} to={ADMIN_PATHS.reportDetail(marker.id)}>
          Buka detail laporan
        </Link>
      </p>
    </div>
  );
}

/** Returns focus to the point when its popup closes while holding the focus (e.g. Escape). */
function returnFocus(event: PopupEvent) {
  const popup = event.popup.getElement();
  if (popup?.contains(document.activeElement)) {
    (event.target as LeafletMarker).getElement()?.focus({ preventScroll: true });
  }
}

export function ReportMap({ markers, names, fitKey }: {
  markers: readonly AdminReportMarker[];
  names: MarkerNames;
  /** Changes with the filter or page; `null` while the points are loading. */
  fitKey: string | null;
}) {
  const [tileFailed, setTileFailed] = useState(false);
  return (
    <>
      {tileFailed && (
        <p role="alert" className="mb-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          Sebagian peta dasar gagal dimuat. Titik dan daftar di bawah tetap bisa dipakai.
        </p>
      )}
      {/* `isolate` keeps Leaflet's high z-index values under the header and sidebar. */}
      <div
        role="region" aria-label="Peta titik laporan"
        className="relative isolate z-0 overflow-hidden rounded-xl border border-slate-200 [&_.leaflet-marker-icon:focus-visible]:rounded-full [&_.leaflet-marker-icon:focus-visible]:outline-3 [&_.leaflet-marker-icon:focus-visible]:outline-offset-2 [&_.leaflet-marker-icon:focus-visible]:outline-teal-700"
      >
        {/* No zoom animation: Leaflet throws if the page is left while one is still running. */}
        <MapContainer center={CENTER} zoom={12} zoomAnimation={false} className="h-[60vh] min-h-72 w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{ loading: () => setTileFailed(false), tileerror: () => setTileFailed(true) }}
          />
          <FitToMarkers markers={markers} fitKey={fitKey} />
          <EscapeClosesPopup />
          {markers.map((marker) => (
            <Marker
              key={marker.id}
              position={[marker.location.latitude, marker.location.longitude]}
              icon={STATUS_ICONS[marker.status]}
              title={`${REPORT_LABELS[marker.status]}: ${marker.publicCode}`}
              eventHandlers={{ popupclose: returnFocus }}
            >
              <Popup maxWidth={260} minWidth={200}>
                <PopupBody marker={marker} names={names} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </>
  );
}
