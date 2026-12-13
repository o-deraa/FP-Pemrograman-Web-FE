import { divIcon, type DivIcon } from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { PUBLIC_STATUS_META, type PublicReportStatus } from "../../../constants/publicStatus";
import { Icon } from "../../admin/components/icons";

/**
 * Cache key includes the theme, because the markup embeds token var() references that resolve
 * differently per mode. Without it a marker built in light mode would keep light colours after
 * the visitor switches to dark.
 */
const iconCache = new Map<string, DivIcon>();

const themeKey = () => (typeof document === "undefined" ? "light" : (document.documentElement.dataset.theme ?? "system"));

/** Marker fill per public status, from the semantic tokens rather than literals. */
const STATUS_FILL: Record<PublicReportStatus, string> = {
  TERVERIFIKASI: "var(--verified-icon)",
  DITANGANI: "var(--progress-icon)",
  SELESAI: "var(--done-icon)",
};

/** The glyph on each fill needs its own ink: verified is near-black in light mode. */
const STATUS_INK: Record<PublicReportStatus, string> = {
  TERVERIFIKASI: "var(--on-verified-icon)",
  DITANGANI: "var(--on-status-icon)",
  SELESAI: "var(--on-status-icon)",
};

/**
 * Single report marker: 28 px circle in the status colour, 16 px white status icon,
 * 2 px white border and a soft shadow. No code label, no title, no text on the map.
 */
export function publicStatusIcon(status: PublicReportStatus, dx = 0, dy = 0): DivIcon {
  const key = `status|${status}|${dx}|${dy}|${themeKey()}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const meta = PUBLIC_STATUS_META[status];
  const svg = renderToStaticMarkup(
    <Icon name={meta.icon} size={16} strokeWidth={2} style={{ color: STATUS_INK[status] }} />,
  );
  const html = `<span aria-hidden="true" style="display:flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:999px;background:${STATUS_FILL[status]};border:2px solid var(--bg-surface)">${svg}</span>`;

  const icon = divIcon({
    className: "",
    html,
    iconSize: [28, 28],
    iconAnchor: [14 - dx, 14 - dy],
    popupAnchor: [0, -14],
  });
  iconCache.set(key, icon);
  return icon;
}

/** Stacked marker at identical coordinates: marka circle with the report count. */
export function publicStackIcon(count: number, dx = 0, dy = 0): DivIcon {
  const key = `stack|${count}|${dx}|${dy}|${themeKey()}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const html = `<span aria-hidden="true" style="display:flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:999px;background:var(--accent);border:1px solid var(--bg-surface);color:var(--on-accent);font-size:12px;font-weight:700;line-height:1">${count}</span>`;

  const icon = divIcon({
    className: "",
    html,
    iconSize: [30, 30],
    iconAnchor: [15 - dx, 15 - dy],
    popupAnchor: [0, -15],
  });
  iconCache.set(key, icon);
  return icon;
}
