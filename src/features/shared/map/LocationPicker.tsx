import "leaflet/dist/leaflet.css";
import { divIcon } from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type Point = { lat: number; lng: number };

const SURABAYA: Point = { lat: -7.2575, lng: 112.7521 };
const pin = divIcon({ className: "", html: '<div style="width:20px;height:20px;border-radius:50%;background:#0f766e;border:3px solid white;box-shadow:0 0 4px #000"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });

function Events({ value, onPick }: { value: Point | null; onPick: (p: Point) => void }) {
  const map = useMap();
  useMapEvents({ click: (e) => onPick(e.latlng.wrap()) });
  useEffect(() => { if (value) map.setView(value, Math.max(map.getZoom(), 16)); }, [map, value?.lat, value?.lng]);
  return null;
}

export function LocationPicker({ value, onPick }: { value: Point | null; onPick: (p: Point) => void }) {
  return (
    <MapContainer center={value ?? SURABAYA} zoom={13} className="z-0 h-72 w-full rounded-lg">
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Events value={value} onPick={onPick} />
      {value && <Marker position={value} icon={pin} draggable eventHandlers={{ dragend: (e) => onPick(e.target.getLatLng().wrap()) }} />}
    </MapContainer>
  );
}
