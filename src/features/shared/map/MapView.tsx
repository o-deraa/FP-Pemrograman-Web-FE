import "leaflet/dist/leaflet.css";
import { divIcon, latLngBounds } from "leaflet";
import { useEffect, type ReactNode } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet";

export type Point = { lat: number; lng: number };

/** Titik awal semua peta: Surabaya. */
export const DEFAULT_CENTER: Point = { lat: -7.2575, lng: 112.7521 };

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Pin bulat yang tidak bergantung pada berkas gambar bawaan Leaflet. */
export const pinIcon = divIcon({
  className: "",
  // Token vars so the pin follows the theme; the surface ring is what keeps it legible on both basemaps.
  html: '<div style="width:20px;height:20px;border-radius:50%;background:var(--accent);border:3px solid var(--bg-surface)"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

type MapViewProps = {
  center?: Point;
  zoom?: number;
  className?: string;
  /** Label untuk pembaca layar. */
  label?: string;
  /** Dipanggil saat satu tile gagal dimuat, supaya halaman bisa menampilkan peringatan. */
  onTileError?: () => void;
  children?: ReactNode;
};

/**
 * Dasar semua peta: kontainer, tile OSM, dan ukuran default. Kontrol lain lewat children.
 * `zoomAnimation` dimatikan karena Leaflet melempar galat bila halaman ditinggalkan
 * ketika animasi zoom masih berjalan.
 */
export function MapView({
  center = DEFAULT_CENTER, zoom = 13, className = "h-72", label = "Peta", onTileError, children,
}: MapViewProps) {
  return (
    <div role="group" aria-label={label}>
      <MapContainer center={center} zoom={zoom} zoomAnimation={false} className={`z-0 w-full rounded-lg ${className}`}>
        <TileLayer
          attribution={ATTRIBUTION}
          url={TILE_URL}
          eventHandlers={onTileError ? { tileerror: onTileError } : undefined}
        />
        {children}
      </MapContainer>
    </div>
  );
}

/**
 * Menyesuaikan tampilan agar semua titik terlihat, tetapi hanya ketika `fitKey` berubah.
 * Tanpa `fitKey` yang stabil, setiap penyegaran data akan mereset zoom pengguna.
 */
export function FitToPoints({ points, fitKey }: { points: Point[]; fitKey: string | null }) {
  const map = useMap();
  useEffect(() => {
    if (fitKey === null || points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 16, { animate: false });
      return;
    }
    const bounds = latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16, animate: false });
    // `fitKey` sengaja menjadi satu-satunya pemicu; `points` ikut dibaca saat itu terjadi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}

/** Satu titik tetap, misalnya lokasi pada halaman detail laporan. */
export function PointMap({
  point, className = "h-64", label = "Lokasi kejadian",
}: { point: Point; className?: string; label?: string }) {
  return (
    <MapView key={`${point.lat},${point.lng}`} center={point} zoom={16} className={className} label={label}>
      <CircleMarker center={[point.lat, point.lng]} radius={9} />
    </MapView>
  );
}
