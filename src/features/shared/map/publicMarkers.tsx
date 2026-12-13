import { divIcon, type DivIcon } from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { PUBLIC_STATUS_META, type PublicReportStatus } from "../../../constants/publicStatus";
import { Icon } from "../../admin/components/icons";

const iconCache = new Map<string, DivIcon>();

/** Marker fill per public status: asphalt, bata, mangrove. White icon on top. */
const STATUS_FILL: Record<PublicReportStatus, string> = {
  TERVERIFIKASI: "#1c1e21",
  DITANGANI: "#b8402a",
  SELESAI: "#2e6b55",
};

/**
 * Single report marker: 28 px circle in the status colour, 16 px white status icon,
 * 2 px white border and a soft shadow. No code label, no title, no text on the map.
 */
export function publicStatusIcon(status: PublicReportStatus, dx = 0, dy = 0): DivIcon {
  const key = `status|${status}|${dx}|${dy}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const meta = PUBLIC_STATUS_META[status];
  const svg = renderToStaticMarkup(
    <Icon name={meta.icon} size={16} strokeWidth={2} style={{ color: "#ffffff" }} />,
  );
  const html = `<span aria-hidden="true" style="display:flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:999px;background:${STATUS_FILL[status]};border:2px solid #ffffff;box-shadow:0 1px 2px 0 rgba(28,30,33,0.35)">${svg}</span>`;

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
  const key = `stack|${count}|${dx}|${dy}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const html = `<span aria-hidden="true" style="display:flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:999px;background:#f5c400;border:1px solid #ffffff;box-shadow:0 1px 2px 0 rgba(28,30,33,0.35);color:#1c1e21;font-size:12px;font-weight:700;line-height:1">${count}</span>`;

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
