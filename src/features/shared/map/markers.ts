import { divIcon, type DivIcon } from "leaflet";
import { PUBLIC_MARKER_STATUSES, type PublicMarkerStatus } from "./publicMapQuery";

/**
 * Fill comes from the status tokens and the two-letter code rides on top, so status never
 * depends on colour alone. The outline is bg-surface, which is what keeps a marker legible
 * against both the light basemap and the inverted dark one.
 */
export const PUBLIC_STATUS_MARKS: Record<PublicMarkerStatus, { code: string; className: string; ink: string }> = {
  // The disc is a surface and the code carries the status colour. Filling with the status colour
  // looked wrong for TERVERIFIKASI, whose token is near-black in light mode: the disc went
  // near-black and the code had to flip to light, an inversion no token pair expresses.
  TERVERIFIKASI: { code: "TV", className: "bg-surface border-status-verified-icon", ink: "text-status-verified-icon" },
  DITUGASKAN: { code: "TG", className: "bg-surface border-status-assigned-icon", ink: "text-status-assigned-icon" },
  DITINDAKLANJUTI: { code: "TL", className: "bg-surface border-status-progress-icon", ink: "text-status-progress-icon" },
  SELESAI: { code: "SL", className: "bg-surface border-status-done-icon", ink: "text-status-done-icon" },
};

export const MARK_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold leading-none";

/** Marker tumpukan: jumlah laporan, memakai pasangan accent/on-accent di kedua mode. */
const STACK_CLASS =
  "flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-surface bg-accent px-1 text-[11px] font-bold leading-none text-on-accent";

const ICON_SIZE: [number, number] = [28, 28];

const statusHtml = (status: PublicMarkerStatus) =>
  `<span aria-hidden="true" class="${MARK_CLASS} ${PUBLIC_STATUS_MARKS[status].className} ${PUBLIC_STATUS_MARKS[status].ink}">${PUBLIC_STATUS_MARKS[status].code}</span>`;

/** Satu `divIcon` per status, dibuat sekali. Tanpa berkas gambar. */
export const PUBLIC_STATUS_ICONS = Object.fromEntries(PUBLIC_MARKER_STATUSES.map((status) => [status, divIcon({
  className: "",
  html: statusHtml(status),
  iconSize: ICON_SIZE,
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
})])) as Record<PublicMarkerStatus, DivIcon>;

const offsetIcons = new Map<string, DivIcon>();

/**
 * Ikon status yang sama digeser `dx` dan `dy` piksel dari titik aslinya, untuk memisahkan
 * tumpukan. Hanya anchor yang bergeser, jadi koordinat yang diberikan ke Leaflet tetap presisi.
 */
export function statusIcon(status: PublicMarkerStatus, dx = 0, dy = 0): DivIcon {
  if (dx === 0 && dy === 0) return PUBLIC_STATUS_ICONS[status];
  const key = `${status}|${dx}|${dy}`;
  const cached = offsetIcons.get(key);
  if (cached) return cached;
  const icon = divIcon({
    className: "",
    html: statusHtml(status),
    iconSize: ICON_SIZE,
    iconAnchor: [14 - dx, 14 - dy],
    popupAnchor: [0, -14],
  });
  offsetIcons.set(key, icon);
  return icon;
}

/** Marker untuk tumpukan; klik untuk memisahkan laporan. */
export const stackIcon = (count: number) => divIcon({
  className: "",
  html: `<span aria-hidden="true" class="${STACK_CLASS}">${count}</span>`,
  iconSize: ICON_SIZE,
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
});
