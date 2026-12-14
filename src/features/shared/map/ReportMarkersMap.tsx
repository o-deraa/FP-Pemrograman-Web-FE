import "leaflet/dist/leaflet.css";
import { latLngBounds, type Marker as LeafletMarker, type PopupEvent } from "leaflet";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Link } from "react-router-dom";
import { groupByPoint, spreadOffsets, type MarkerGroup } from "./markerGroups";
import { stackIcon, statusIcon } from "./markers";
import { PUBLIC_STATUS_LABELS, type PublicMarkerStatus } from "./publicMapQuery";
import { DEFAULT_CENTER, type Point } from "./MapView";

export interface MapReportItem {
  id: string;
  point: Point;
  status: PublicMarkerStatus;
  publicCode: string;
  title: string;
  /** Tujuan tautan detail laporan, misalnya `/laporan/{id}`. */
  href: string;
  /** Waktu kejadian yang sudah diformat, ditampilkan di popup. */
  occurredAt?: string;
}

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * Menyesuaikan tampilan hanya ketika `fitKey` berubah, bukan setiap kali data disegarkan,
 * sehingga zoom dan posisi pengguna tidak direset oleh refresh otomatis.
 */
function FitToReports({ reports, fitKey }: { reports: readonly MapReportItem[]; fitKey: string | null }) {
  const map = useMap();
  const fitted = useRef<string | null>(null);
  useEffect(() => {
    if (fitKey === null || fitted.current === fitKey || reports.length === 0) return;
    fitted.current = fitKey;
    if (reports.length === 1) {
      map.setView([reports[0].point.lat, reports[0].point.lng], 16, { animate: false });
      return;
    }
    const bounds = latLngBounds(reports.map((r) => [r.point.lat, r.point.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16, animate: false });
  }, [map, fitKey, reports]);
  return null;
}

/**
 * Leaflet hanya mendengar Escape saat fokus berada pada kerangka peta, bukan pada marker
 * atau tautan popup, jadi kerangka mendengarkan tombol yang merambat dari keduanya.
 * Klik pada peta menutup apa pun yang terbuka, seperti perilaku popup.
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

function PopupBody({ report }: { report: MapReportItem }) {
  const link = useRef<HTMLAnchorElement>(null);
  // Pengguna keyboard langsung mendarat di tautan, tidak menab melewati titik lain.
  useEffect(() => {
    link.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="space-y-1 text-sm text-slate-800">
      <p className="font-semibold wrap-anywhere">{report.publicCode} · {report.title}</p>
      <p className="!m-0">{PUBLIC_STATUS_LABELS[report.status]}</p>
      {report.occurredAt && <p className="!m-0">Kejadian {report.occurredAt}</p>}
      <p className="!m-0 text-slate-600">Dugaan pelanggaran, masih dalam penanganan.</p>
      <p className="!mb-0">
        <Link ref={link} className="underline !text-teal-800" to={report.href}>Buka detail laporan</Link>
      </p>
    </div>
  );
}

/** Mengembalikan fokus ke marker saat popup-nya ditutup sambil memegang fokus (mis. Escape). */
function returnFocus(event: PopupEvent) {
  const popup = event.popup.getElement();
  if (popup?.contains(document.activeElement)) {
    (event.target as LeafletMarker).getElement()?.focus({ preventScroll: true });
  }
}

function PointMarker({ report, dx = 0, dy = 0 }: { report: MapReportItem; dx?: number; dy?: number }) {
  return (
    <Marker
      position={[report.point.lat, report.point.lng]}
      icon={statusIcon(report.status, dx, dy)}
      title={`${PUBLIC_STATUS_LABELS[report.status]}: ${report.publicCode}`}
      eventHandlers={{ popupclose: returnFocus }}
    >
      <Popup maxWidth={260} minWidth={200}>
        <PopupBody report={report} />
      </Popup>
    </Marker>
  );
}

/**
 * Semua titik laporan pada satu peta. Titik dengan koordinat sama digambar sebagai satu
 * tumpukan berisi jumlah laporan; klik tumpukan memisahkannya menjadi marker individual,
 * dan Escape atau klik peta menutupnya kembali.
 */
export function ReportMarkersMap({
  reports, fitKey, className = "h-[60vh] min-h-72", label = "Peta laporan publik",
}: {
  reports: readonly MapReportItem[];
  /** Berubah bersama filter; `null` selama data belum siap. */
  fitKey: string | null;
  className?: string;
  label?: string;
}) {
  const [tileFailed, setTileFailed] = useState(false);
  const groups = useMemo(() => groupByPoint(reports), [reports]);
  /** Tumpukan yang sedang dipisahkan, ditandai koordinatnya. */
  const [openKey, setOpenKey] = useState<string | null>(null);
  // Tetap terbuka melewati penyegaran: kelompok dicari ulang lewat key.
  const open = groups.find((group) => group.key === openKey) ?? null;

  const close = useMemo(() => () => setOpenKey(null), []);
  const drawer = (group: MarkerGroup<MapReportItem>) => {
    const offsets = spreadOffsets(group.markers.length);
    return group.markers.map((report, index) => (
      <PointMarker key={report.id} report={report} {...offsets[index]} />
    ));
  };

  return (
    <>
      {tileFailed && (
        <p role="alert" className="mb-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          Sebagian peta dasar gagal dimuat. Titik dan daftar di bawah tetap bisa dipakai.
        </p>
      )}
      {/* `isolate` menjaga z-index Leaflet tetap di bawah header dan sidebar. */}
      <div
        role="region"
        aria-label={label}
        className="relative isolate z-0 overflow-hidden rounded-xl border border-slate-200 [&_.leaflet-marker-icon:focus-visible]:rounded-full [&_.leaflet-marker-icon:focus-visible]:outline-3 [&_.leaflet-marker-icon:focus-visible]:outline-offset-2 [&_.leaflet-marker-icon:focus-visible]:outline-teal-700"
      >
        <MapContainer center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]} zoom={12} zoomAnimation={false} className={`w-full ${className}`}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={TILE_URL}
            eventHandlers={{ loading: () => setTileFailed(false), tileerror: () => setTileFailed(true) }}
          />
          <FitToReports reports={reports} fitKey={fitKey} />
          <CloseOnEscapeAndMapClick onClose={close} />
          {groups.map((group) => {
            if (group.markers.length === 1) {
              return <PointMarker key={group.key} report={group.markers[0]} />;
            }
            if (open?.key === group.key) {
              return <Fragment key={group.key}>{drawer(group)}</Fragment>;
            }
            return (
              <Marker
                key={group.key}
                position={[group.point.lat, group.point.lng]}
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
