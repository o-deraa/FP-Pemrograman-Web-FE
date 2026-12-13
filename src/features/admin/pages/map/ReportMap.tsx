import "leaflet/dist/leaflet.css";
import { latLngBounds, type Marker as LeafletMarker, type PopupEvent } from "leaflet";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Link } from "react-router-dom";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { AdminReportMarker } from "../../api/types";
import { buttonClass, linkClass } from "../../components/ui";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime } from "../../utils/format";
import { ReportStatusBadge } from "../reports/reportText";
import { groupMarkers, spreadOffsets, type MarkerGroup } from "./markerGroups";
import { categoryText, locationText, teamText, visibilityText, type MarkerNames } from "./markerText";
import { stackIcon, statusIcon } from "./statusMarker";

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
 * the popup link, so the frame listens for keys bubbling up from them. A click on the map
 * closes whatever was opened, like a popup.
 */
function CloseOnEscapeAndMapClick({ onClose }: { onClose: () => void }) {
  const map = useMap();
  useMapEvents({ click: onClose });
  useEffect(() => {
    const frame = map.getContainer();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      map.closePopup();
      onClose();
    };
    frame.addEventListener("keydown", onKeyDown);
    return () => frame.removeEventListener("keydown", onKeyDown);
  }, [map, onClose]);
  return null;
}

function PopupBody({ marker, names }: { marker: AdminReportMarker; names: MarkerNames }) {
  const link = useRef<HTMLAnchorElement>(null);
  // Keyboard users land on the link instead of tabbing past every other point.
  useEffect(() => {
    link.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="space-y-1 text-sm text-ink">
      <p className="font-semibold wrap-anywhere">{marker.publicCode} · {marker.title}</p>
      <p><ReportStatusBadge status={marker.status} /></p>
      <p className="!m-0 wrap-anywhere">{categoryText(marker, names)}</p>
      <p className="!m-0">Kejadian {formatDateTime(marker.occurredAt)}</p>
      <p className="!m-0 wrap-anywhere">{locationText(marker, names)}</p>
      <p className="!m-0 wrap-anywhere">{teamText(marker, names)}</p>
      <p className="!m-0">{visibilityText(marker)}</p>
      <p className="!mb-0">
        <Link ref={link} className={`${linkClass} !text-ink`} to={ADMIN_PATHS.reportDetail(marker.id)}>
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

/** One report: a status marker with its popup, optionally drawn away from its point. */
function PointMarker({ marker, names, dx = 0, dy = 0 }: {
  marker: AdminReportMarker;
  names: MarkerNames;
  dx?: number;
  dy?: number;
}) {
  return (
    <Marker
      position={[marker.location.latitude, marker.location.longitude]}
      icon={statusIcon(marker.status, marker.publicCode, dx, dy)}
      title={`${REPORT_LABELS[marker.status]}: ${marker.publicCode}`}
      eventHandlers={{ popupclose: returnFocus }}
    >
      <Popup maxWidth={260} minWidth={200}>
        <PopupBody marker={marker} names={names} />
      </Popup>
    </Marker>
  );
}

export function ReportMap({ markers, names, fitKey }: {
  markers: readonly AdminReportMarker[];
  names: MarkerNames;
  /** Changes with the filter or page; `null` while the points are loading. */
  fitKey: string | null;
}) {
  const [tileFailed, setTileFailed] = useState(false);
  // Re-mounting the tile layer is the only way to ask Leaflet to fetch a failed tile again.
  const [tileAttempt, setTileAttempt] = useState(0);
  const groups = useMemo(() => groupMarkers(markers), [markers]);
  /** The stack that is currently spread, identified by its coordinate. */
  const [openKey, setOpenKey] = useState<string | null>(null);
  // Also stays open across a refresh: the group is looked up again by key.
  const open = groups.find((group) => group.key === openKey) ?? null;

  const close = useMemo(() => () => setOpenKey(null), []);
  const drawer = (group: MarkerGroup) => {
    const offsets = spreadOffsets(group.markers.length);
    return group.markers.map((marker, index) => (
      <PointMarker key={marker.id} marker={marker} names={names} {...offsets[index]} />
    ));
  };

  return (
    <>
      {tileFailed && (
        <div role="alert" className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-control border border-marka bg-marka-tint p-3 text-sm text-accent-ink-text">
          <p>Peta dasar tidak dapat dimuat. Data laporan tetap tersedia di mode daftar.</p>
          <button
            type="button"
            onClick={() => { setTileFailed(false); setTileAttempt((attempt) => attempt + 1); }}
            className={`${buttonClass.secondary} h-8`}
          >
            Coba lagi
          </button>
        </div>
      )}
      {/* `isolate` keeps Leaflet's high z-index values under the header and sidebar. */}
      <div
        role="region" aria-label="Peta titik laporan"
        className="admin-map relative isolate z-0 overflow-hidden rounded-card border border-rule [&_.leaflet-marker-icon:focus-visible]:rounded-full [&_.leaflet-marker-icon:focus-visible]:outline-3 [&_.leaflet-marker-icon:focus-visible]:outline-offset-2 [&_.leaflet-marker-icon:focus-visible]:outline-asphalt"
      >
        {/* No zoom animation: Leaflet throws if the page is left while one is still running. */}
        <MapContainer center={CENTER} zoom={12} zoomAnimation={false} className="h-[calc(100dvh-24rem)] min-h-[360px] w-full">
          <TileLayer
            key={tileAttempt}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{ loading: () => setTileFailed(false), tileerror: () => setTileFailed(true) }}
          />
          <FitToMarkers markers={markers} fitKey={fitKey} />
          <CloseOnEscapeAndMapClick onClose={close} />
          {groups.map((group) => {
            if (group.markers.length === 1) {
              return <PointMarker key={group.key} marker={group.markers[0]} names={names} />;
            }
            if (open?.key === group.key) {
              return <Fragment key={group.key}>{drawer(group)}</Fragment>;
            }
            // Reports at one point are on top of each other, so a stack stands for them and
            // is spread on click. Every report stays reachable from the list below as well.
            return (
              <Marker
                key={group.key}
                position={[group.point.latitude, group.point.longitude]}
                icon={stackIcon(group.markers.length)}
                title={`${group.markers.length} laporan pada titik yang sama. Klik untuk memisahkan.`}
                eventHandlers={{ click: () => setOpenKey(group.key) }}
              />
            );
          })}
        </MapContainer>
      </div>
    </>
  );
}
