import { divIcon, type DivIcon } from "leaflet";
import { PUBLIC_MARKER_STATUSES, type PublicMarkerStatus } from "./publicMapQuery";

/**
 * Warna plus dua huruf, jadi status tidak pernah bergantung pada warna saja. Nama kelas
 * ditulis lengkap agar Tailwind tetap menghasilkannya.
 */
export const PUBLIC_STATUS_MARKS: Record<PublicMarkerStatus, { code: string; className: string }> = {
  TERVERIFIKASI: { code: "TV", className: "bg-emerald-700" },
  DITUGASKAN: { code: "TG", className: "bg-indigo-700" },
  DITINDAKLANJUTI: { code: "TL", className: "bg-violet-700" },
  SELESAI: { code: "SL", className: "bg-slate-600" },
};

export const MARK_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold leading-none text-white shadow-md";

/** Marker tumpukan: jumlah laporan, karena statusnya berbeda-beda. */
const STACK_CLASS =
  "flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white bg-teal-800 px-1 text-[11px] font-bold leading-none text-white shadow-md";

const ICON_SIZE: [number, number] = [28, 28];

const statusHtml = (status: PublicMarkerStatus) =>
  `<span aria-hidden="true" class="${MARK_CLASS} ${PUBLIC_STATUS_MARKS[status].className}">${PUBLIC_STATUS_MARKS[status].code}</span>`;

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
