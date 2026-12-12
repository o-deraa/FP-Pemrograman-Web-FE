import { divIcon, type DivIcon } from "leaflet";
import { REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";

/**
 * Colour plus two letters, so a status never depends on colour alone. Class names are
 * written in full for Tailwind.
 */
export const STATUS_MARKS: Record<ReportStatus, { code: string; className: string }> = {
  DIAJUKAN: { code: "DA", className: "bg-sky-700" },
  DITINJAU: { code: "DT", className: "bg-amber-700" },
  TERVERIFIKASI: { code: "TV", className: "bg-emerald-700" },
  DITUGASKAN: { code: "TG", className: "bg-indigo-700" },
  DITINDAKLANJUTI: { code: "TL", className: "bg-violet-700" },
  SELESAI: { code: "SL", className: "bg-slate-600" },
  DITOLAK: { code: "TK", className: "bg-rose-700" },
};

export const MARK_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold leading-none text-white shadow-md";

/** Marker of a stack of reports at one point: a count, because their statuses differ. */
const STACK_CLASS =
  "flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white bg-teal-800 px-1 text-[11px] font-bold leading-none text-white shadow-md";

const ICON_SIZE: [number, number] = [28, 28];

/** The HTML holds constants only, never data from the server. */
const statusHtml = (status: ReportStatus) =>
  `<span aria-hidden="true" class="${MARK_CLASS} ${STATUS_MARKS[status].className}">${STATUS_MARKS[status].code}</span>`;

/**
 * One `divIcon` per status, built once. No image files, so there is nothing for Vite to
 * resolve.
 */
export const STATUS_ICONS = Object.fromEntries(REPORT_STATUSES.map((status) => [status, divIcon({
  className: "",
  html: statusHtml(status),
  iconSize: ICON_SIZE,
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
})])) as Record<ReportStatus, DivIcon>;

const offsetIcons = new Map<string, DivIcon>();

/**
 * The same status icon drawn `dx` and `dy` pixels away from its real point, used to spread a
 * stack. Only the anchor moves, so the coordinate handed to Leaflet stays exact.
 */
export function statusIcon(status: ReportStatus, dx = 0, dy = 0): DivIcon {
  if (dx === 0 && dy === 0) return STATUS_ICONS[status];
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

/** Marker for a stack; clicking it spreads its reports. */
export const stackIcon = (count: number) => divIcon({
  className: "",
  html: `<span aria-hidden="true" class="${STACK_CLASS}">${count}</span>`,
  iconSize: ICON_SIZE,
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
});
