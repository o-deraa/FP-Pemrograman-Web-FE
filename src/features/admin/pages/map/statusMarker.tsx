import { divIcon, type DivIcon } from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { REPORT_LABELS, type ReportStatus } from "../../../../constants/domain";
import { Icon } from "../../components/icons";
import { STATUS_STYLE } from "../reports/statusStyle";

/**
 * A 28 px disc with the status icon at its centre, and the report code as a small label
 * beside it. DIAJUKAN is the only status painted with the road-paint yellow, carrying an
 * asphalt icon; every other status is a road-white disc with its coloured icon on a 2 px
 * asphalt border. The icons already differ in shape, so the map reads in greyscale too.
 *
 * Leaflet needs markup as a string, so the same React icon used elsewhere is rendered to a
 * static SVG here: one icon definition, no copy to drift.
 */
const DISC_CLASS =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-asphalt shadow-card";

const discClass = (status: ReportStatus) =>
  `${DISC_CLASS} ${STATUS_STYLE[status].markerFill === "marka" ? "bg-marka" : "bg-road-white"}`;

const iconMarkup = (status: ReportStatus, size: number) => {
  const { icon, markerInk, token } = STATUS_STYLE[status];
  return renderToStaticMarkup(
    <Icon name={icon} size={size} strokeWidth={1.5} style={{ color: markerInk === "asphalt" ? "var(--asphalt)" : token }} />,
  );
};

/** The code is server data, so it is escaped rather than interpolated raw into the markup. */
const escape = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * 44 px hit area, 28 px disc. The label sits outside the disc and outside the anchor, so
 * the coordinate stays exactly at the disc's centre.
 */
const statusHtml = (status: ReportStatus, code: string) =>
  `<span class="relative flex h-11 w-11 items-center justify-center"><span aria-hidden="true" class="${discClass(status)}">${iconMarkup(status, 16)}</span><span class="absolute left-[36px] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-surface/90 px-1 font-mono text-[9px] leading-tight text-ink">${escape(code)}</span></span>`;

const icons = new Map<string, DivIcon>();

/**
 * Marker for one report. `dx` and `dy` draw it away from its real point to spread a stack;
 * only the anchor moves, so the coordinate handed to Leaflet stays exact.
 */
export function statusIcon(status: ReportStatus, code: string, dx = 0, dy = 0): DivIcon {
  const key = `${status}|${code}|${dx}|${dy}`;
  const cached = icons.get(key);
  if (cached) return cached;
  const icon = divIcon({
    className: "",
    html: statusHtml(status, code),
    iconSize: [44, 44],
    iconAnchor: [22 - dx, 22 - dy],
    popupAnchor: [0, -22],
  });
  icons.set(key, icon);
  return icon;
}

/** Spoken and hovered name of a marker, never a colour. */
export const STATUS_LABEL: Record<ReportStatus, string> = REPORT_LABELS;

/** Marker for a stack; stays a marka circle with an asphalt number. */
export const stackIcon = (count: number) => divIcon({
  className: "",
  html: `<span class="flex h-11 w-11 items-center justify-center"><span aria-hidden="true" class="flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-asphalt bg-marka px-1 text-[11px] font-bold leading-none text-asphalt shadow-card">${count}</span></span>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  popupAnchor: [0, -22],
});
