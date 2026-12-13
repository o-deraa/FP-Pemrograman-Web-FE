import { divIcon, type DivIcon } from "leaflet";
import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import { dotMarkup } from "../reports/statusStyle";

/**
 * Markers read by shape first: each status wears its own dot shape from `statusStyle`, at
 * 14 px inside a neutral disc. The disc keeps the marker tappable and the shape visible
 * whether the map is in colour or greyscale.
 */
const MARK_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-full border-2 border-asphalt bg-surface shadow-card";

/**
 * 44 px transparent hit area around the 28 px disc, so a finger can tap a marker at the
 * minimum touch size without enlarging the disc itself.
 */
const HIT_CLASS = "flex h-11 w-11 items-center justify-center";
const TAP_SIZE: [number, number] = [44, 44];

/** The HTML holds constants only, never data from the server. */
const statusHtml = (status: ReportStatus) =>
  `<span aria-hidden="true" class="${HIT_CLASS}"><span class="${MARK_CLASS}">${dotMarkup(status, 14)}</span></span>`;

/**
 * One `divIcon` per status, built once. No image files, so there is nothing for Vite to
 * resolve.
 */
export const STATUS_ICONS = Object.fromEntries(REPORT_STATUSES.map((status) => [status, divIcon({
  className: "",
  html: statusHtml(status),
  iconSize: TAP_SIZE,
  iconAnchor: [22, 22],
  popupAnchor: [0, -22],
})])) as Record<ReportStatus, DivIcon>;

/** Spoken and hovered name of a marker, never a colour. */
export const STATUS_LABEL: Record<ReportStatus, string> = REPORT_LABELS;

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
    iconSize: TAP_SIZE,
    iconAnchor: [22 - dx, 22 - dy],
    popupAnchor: [0, -22],
  });
  offsetIcons.set(key, icon);
  return icon;
}

/** Marker for a stack; clicking it spreads its reports. */
export const stackIcon = (count: number) => divIcon({
  className: "",
  html: `<span aria-hidden="true" class="${HIT_CLASS}"><span class="flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-asphalt bg-marka px-1 text-[11px] font-bold leading-none text-asphalt shadow-card">${count}</span></span>`,
  iconSize: TAP_SIZE,
  iconAnchor: [22, 22],
  popupAnchor: [0, -22],
});
