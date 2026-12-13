import { useEffect } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { MapView, pinIcon, type Point } from "./MapView";

export type { Point };

function Events({ value, onPick }: { value: Point | null; onPick: (p: Point) => void }) {
  const map = useMap();
  useMapEvents({ click: (e) => onPick(e.latlng.wrap()) });
  useEffect(() => { if (value) map.setView(value, Math.max(map.getZoom(), 16)); }, [map, value?.lat, value?.lng]);
  return null;
}

/** Peta dengan pin yang bisa digeser atau diklik untuk memilih titik. */
export function LocationPicker({ value, onPick }: { value: Point | null; onPick: (p: Point) => void }) {
  return (
    <MapView center={value ?? undefined} className="h-72" label="Pilih titik kejadian di peta">
      <Events value={value} onPick={onPick} />
      {value && <Marker position={value} icon={pinIcon} draggable eventHandlers={{ dragend: (e) => onPick(e.target.getLatLng().wrap()) }} />}
    </MapView>
  );
}
