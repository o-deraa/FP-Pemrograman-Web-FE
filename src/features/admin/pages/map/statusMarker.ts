import { divIcon, type DivIcon } from "leaflet";
import { REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";

/**
 * Colour plus shape plus two letters, so a status never depends on colour alone: the
 * family also changes the marker silhouette, which survives greyscale. Class names are
 * written in full for Tailwind.
 */
const SHAPE = {
  tindakan: "rounded-full border-marka bg-marka text-asphalt",
  proses: "rounded-[4px] border-asphalt bg-asphalt text-road-white",
  selesai: "rounded-full border-mangrove bg-mangrove-tint text-mangrove",
  ditolak: "rounded-full border-concrete bg-surface text-ink",
} as const;

export const STATUS_MARKS: Record<ReportStatus, { code: string; className: string }> = {
  DIAJUKAN: { code: "DA", className: SHAPE.tindakan },
  DITINJAU: { code: "DT", className: SHAPE.tindakan },
  TERVERIFIKASI: { code: "TV", className: SHAPE.proses },
  DITUGASKAN: { code: "TG", className: SHAPE.proses },
  DITINDAKLANJUTI: { code: "TL", className: SHAPE.proses },
  SELESAI: { code: "SL", className: SHAPE.selesai },
  DITOLAK: { code: "TK", className: SHAPE.ditolak },
};

export const MARK_CLASS =
  "flex h-7 w-7 items-center justify-center border-2 text-[11px] font-bold leading-none shadow-card";

/** Marker of a stack of reports at one point: a count, because their statuses differ. */
const STACK_CLASS =
  "flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-asphalt bg-marka px-1 text-[11px] font-bold leading-none text-asphalt shadow-card";


/**
 * 44 px transparent hit area around the 28 px dot, so a finger can tap a marker at the
 * minimum touch size (spec 4.4) without enlarging the dot itself.
 */
const HIT_CLASS = "flex h-11 w-11 items-center justify-center";
const TAP_SIZE: [number, number] = [44, 44];

/** The HTML holds constants only, never data from the server. */
const statusHtml = (status: ReportStatus) =>
  `<span aria-hidden="true" class="${HIT_CLASS}"><span class="${MARK_CLASS} ${STATUS_MARKS[status].className}">${STATUS_MARKS[status].code}</span></span>`;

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
  html: `<span aria-hidden="true" class="${HIT_CLASS}"><span class="${STACK_CLASS}">${count}</span></span>`,
  iconSize: TAP_SIZE,
  iconAnchor: [22, 22],
  popupAnchor: [0, -22],
});
