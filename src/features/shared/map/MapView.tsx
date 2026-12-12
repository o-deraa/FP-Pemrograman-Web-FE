import "leaflet/dist/leaflet.css";
import { divIcon, latLngBounds } from "leaflet";
import { useEffect, type ReactNode } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";

export type Point = { lat: number; lng: number };

export const DEFAULT_CENTER: Point = { lat: -7.2575, lng: 112.7521 }; // Surabaya
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = "&copy; OpenStreetMap contributors";

/** Pin bulat yang tidak bergantung pada file gambar bawaan Leaflet. */
export const pinIcon = divIcon({
  className: "",
  html: '<div style="width:20px;height:20px;border-radius:50%;background:#0f766e;border:3px solid white;box-shadow:0 0 4px #000"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

type MapViewProps = {
  center?: Point;
  zoom?: number;
  className?: string;
  /** Label untuk pembaca layar. */
  label?: string;
  children?: ReactNode;
};

/** Dasar semua peta: kontainer, tile OSM, dan ukuran default. Kontrol lain lewat children. */
export function MapView({ center = DEFAULT_CENTER, zoom = 13, className = "h-72", label = "Peta", children }: MapViewProps) {
  return (
    <div role="group" aria-label={label}>
      <MapContainer center={center} zoom={zoom} className={`z-0 w-full rounded-lg ${className}`}>
        <TileLayer attribution={ATTRIBUTION} url={TILE_URL} />
        {children}
      </MapContainer>
    </div>
  );
}

/** Menyesuaikan tampilan agar semua titik terlihat; tidak berbuat apa pun jika kosong. */
export function FitToPoints({ points }: { points: Point[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 16);
    else map.fitBounds(latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [32, 32], maxZoom: 16 });
  }, [map, key]); // key mewakili points
  return null;
}

/** Satu titik tetap, misalnya lokasi pada halaman detail laporan. */
export function PointMap({ point, className = "h-64", label = "Lokasi kejadian" }: { point: Point; className?: string; label?: string }) {
  return (
    <MapView key={`${point.lat},${point.lng}`} center={point} zoom={16} className={className} label={label}>
      <CircleMarker center={point} radius={9} />
    </MapView>
  );
}

export type MapItem = { id: string; point: Point; popup: ReactNode };

/**
 * Banyak penanda dengan popup bebas. Komponen ini tidak tahu DTO apa pun:
 * peta publik dan peta admin cukup memetakan datanya ke MapItem.
 */
export function ItemsMap({ items, className = "h-[60vh]", label = "Peta laporan" }: { items: MapItem[]; className?: string; label?: string }) {
  return (
    <MapView className={className} label={label}>
      <FitToPoints points={items.map((i) => i.point)} />
      {items.map((item) => (
        <CircleMarker key={item.id} center={item.point} radius={9}>
          <Popup>{item.popup}</Popup>
        </CircleMarker>
      ))}
    </MapView>
  );
}
